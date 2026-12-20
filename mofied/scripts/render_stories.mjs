// The Studio preview and every export use the same mastered audio.
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const resume = args.includes("--resume");
const output = path.resolve("out/stories");
const temp = path.resolve("out/stories-render");
const titles = {
  morning: { ar: "ماذا بقي معك؟", en: "What stays with you?" },
  father: { ar: "مَن خطر ببالك؟", en: "Who came to mind?" },
};
const films = Object.keys(titles);
const langs = ["ar", "en"];
const shapes = ["9x16", "4x5", "16x9"];
for (const arg of args) {
  if (![...films, ...langs, ...shapes, "--resume"].includes(arg)) throw Error("Unknown filter " + arg);
}

function filter(group) {
  const list = group.filter((x) => args.includes(x));
  return list.length ? list : group;
}

async function render(shared, film, lang, shape) {
  const id = `Mofied-${film}-${lang}-${shape}`;
  const name = id.toLowerCase();
  const dir = path.join(temp, name);
  fs.mkdirSync(dir, { recursive: true });
  const composition = await selectComposition({ ...shared, id });
  const frames = composition.durationInFrames;
  const step = resume ? 5 * composition.fps : frames;
  const parts = [];
  const started = Date.now();
  const seconds = () => ((Date.now() - started) / 1000).toFixed(1);
  let last = 0;
  console.log("Rendering", id, frames, "frames");
  for (let start = 0; start < frames; start += step) {
    const end = Math.min(frames, start + step) - 1;
    const part = `${start}-${end}.mp4`;
    parts.push(part);
    const raw = path.join(dir, part);
    if (resume && fs.existsSync(raw)) continue;
    // Only promote complete segments. An interrupted encode is never reused.
    const pending = path.join(dir, "pending.mp4");
    await renderMedia({
      ...shared, composition, frameRange: [start, end], outputLocation: pending,
      muted: true, codec: "h264", crf: 16, pixelFormat: "yuv420p", colorSpace: "bt709",
      x264Preset: "veryfast", imageFormat: "jpeg", jpegQuality: 97,
      concurrency: Number(process.env.CONCURRENCY ?? 4),
      onProgress: ({ renderedFrames }) => {
        if (Date.now() - last > 30000) {
          last = Date.now();
          console.log(id, start + renderedFrames, "frames in", seconds(), "s");
        }
      },
    });
    fs.renameSync(pending, raw);
  }

  const list = path.join(dir, "segments.txt");
  fs.writeFileSync(list, parts.map((part) => "file " + part + "\n").join(""));
  const video = parts.length === 1 ? ["-i", path.join(dir, parts[0])] : ["-f", "concat", "-i", list];
  const audio = path.resolve(`public/stories/${film}-${lang}.m4a`);
  const title = (lang === "ar" ? "مفيد · " : "Mofied · ") + titles[film][lang];
  const pending = path.join(dir, "delivery.mp4");
  execFileSync("ffmpeg", [
    "-v", "error", "-y", ...video, "-i", audio, "-map", "0:v", "-map", "1:a", "-c", "copy",
    "-metadata", "title=" + title, "-metadata:s:a:0", "language=" + (lang === "ar" ? "ara" : "eng"),
    "-movflags", "+faststart", pending,
  ]);
  const filename = path.join(output, name + ".mp4");
  fs.renameSync(pending, filename);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log("Finished", filename, seconds(), "s");
}

fs.mkdirSync(output, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const browserExecutable = process.env.CHROME_PATH;
let browser;
try {
  browser = await openBrowser("chrome", { browserExecutable });
  const shared = { serveUrl, browserExecutable, puppeteerInstance: browser };
  for (const film of filter(films)) {
    for (const lang of filter(langs)) {
      for (const shape of filter(shapes)) await render(shared, film, lang, shape);
    }
  }
} finally {
  await browser?.close({ silent: true });
  fs.rmSync(serveUrl, { recursive: true, force: true });
}
