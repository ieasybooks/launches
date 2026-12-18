// Batch reference stills. A cue name takes an optional signed offset, in seconds.
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderFrames, selectComposition } from "@remotion/renderer";
import { executable } from "./browser.mjs";
const browserExecutable = await executable();
const [ids, ...times] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const browser = await openBrowser("chrome", { browserExecutable, chromiumOptions: { gl: "angle" } });
try {
  for (const id of ids.split(",")) {
    const lang = id.split("-")[1];
    const { cue, fps, frames: count } = JSON.parse(fs.readFileSync("src/data/" + lang + ".json"));
    const composition = await selectComposition({ serveUrl, id, puppeteerInstance: browser });
    const frames = times.map((value) => {
      const [, s, offset] = value.match(/^([a-z]+|[0-9.]+)([+-][0-9.]+)?$/);
      return Math.min(count - 1, Math.round(fps * ((cue[s] ?? Number(s)) + Number(offset ?? 0))));
    });
    const dir = "out/stills/" + id;
    fs.mkdirSync(dir, { recursive: true });
    await renderFrames({
      composition,
      serveUrl,
      puppeteerInstance: browser,
      frames,
      outputDir: null,
      inputProps: {},
      onFrameUpdate: () => {},
      onStart: () => {},
      concurrency: 3,
      muted: true,
      imageFormat: "jpeg",
      jpegQuality: 97,
      timeoutInMilliseconds: 90000,
      onFrameBuffer: (buffer, frame) => fs.writeFileSync(dir + "/" + String(frame).padStart(4, "0") + ".jpg", buffer),
    });
    console.log("stills", id, frames);
  }
} finally {
  await browser.close({ silent: true });
  fs.rmSync(serveUrl, { recursive: true, force: true });
}
