// Optional segmented render. Each part addresses an exact contiguous set of Remotion frames.
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderFrames, selectComposition } from "@remotion/renderer";
import { executable } from "./browser.mjs";
const browserExecutable = await executable();
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const browser = await openBrowser("chrome", { browserExecutable, chromiumOptions: { gl: "angle" } });
const [part = "all", ...args] = process.argv.slice(2);
const names = args.length ? args : ["ar-16x9", "en-9x16", "en-16x9", "ar-9x16"];
try {
  for (const name of names) {
    const id = "Waraqa-" + name;
    const composition = await selectComposition({ serveUrl, id, puppeteerInstance: browser });
    const { cue: c, fps, frames: n } = JSON.parse(fs.readFileSync("src/data/" + name.slice(0, 2) + ".json"));
    const b = Math.floor((c.network - .5) * fps), d = Math.floor((c.size - .5) * fps);
    const [first, end] = { book: [0, b], reader: [b, d], release: [d, n], all: [0, n] }[part];
    const dir = "out/frames/" + name;
    fs.mkdirSync(dir, { recursive: true });
    const start = Date.now();
    // A steady camera between cues. Reuse only truly static frames.
    const holds = [
      [c.size + 1.34, c.small - .6],
      [c.small + .26, c.line - .52],
      [c.ms + .35, c.page - .54],
      [c.pdf + .05, c.docx - .68],
      [c.docx + .09, c.epub - .69],
      [c.epub + .12, c.code - .4],
      [c.hf + .45, c.web - .41],
      [c.free + 1.12, n / fps],
      [c.find + .8, c.vowels - .6],
      [c.vowels + .19, c.glyph - .55],
      [c.glyph + .16, c.local - .55],
      [c.local + .18, c.loops - .61],
      [c.loops + .15, c.test - .41],
      [c.test + 1.61, c.four - .41],
      [c.four + .79, c.score - .4],
      [c.score + 1.36, c.half - .61],
      [c.half + .28, c.one - .61],
      [c.one + .26, c.size - .62],
    ];
    const frames = [], duplicates = [];
    for (let frame = first; frame < end; ++frame) {
      const hold = holds.find(([s, e]) => frame > Math.ceil(s * fps) && frame < e * fps);
      if (hold && Math.ceil(hold[0] * fps) >= first) duplicates.push([Math.ceil(hold[0] * fps), frame]);
      else frames.push(frame);
    }
    const filename = (f) => dir + "/" + String(f).padStart(5, "0") + ".jpg";
    console.log(new Date().toISOString(), id, first, end);
    await renderFrames({
      composition,
      serveUrl,
      puppeteerInstance: browser,
      frames,
      outputDir: null,
      inputProps: {},
      onStart: () => {},
      concurrency: Number(process.env.CONCURRENCY ?? 4),
      muted: true,
      imageFormat: "jpeg",
      jpegQuality: 94,
      timeoutInMilliseconds: 120000,
      onFrameUpdate: (r) => {
        if (r % 120 === 0 || r === frames.length) {
          console.log(name, r, "of", frames.length, ((Date.now() - start) / 1000).toFixed(1) + "s");
        }
      },
      onFrameBuffer: (bytes, frame) => fs.writeFileSync(filename(frame), bytes),
    });
    for (const [src, dest] of duplicates) fs.copyFileSync(filename(src), filename(dest));
  }
} finally {
  await browser.close({ silent: true });
  fs.rmSync(serveUrl, { recursive: true, force: true });
}
