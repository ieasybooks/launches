import { bundle } from "@remotion/bundler";
import { getCompositions, openBrowser, renderStill } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";

const out = path.resolve("out/thumbnails");
const browserExecutable = process.env.CHROME_PATH;
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
let browser;
try {
  browser = await openBrowser("chrome", { browserExecutable });
  const shared = { serveUrl, browserExecutable, puppeteerInstance: browser };
  const compositions = await getCompositions(shared);
  fs.mkdirSync(out, { recursive: true });
  for (const composition of compositions.filter((c) => c.id.startsWith("Thumb-Mofied-"))) {
    const name = composition.id.slice("Thumb-".length).toLowerCase();
    const output = path.join(out, name + ".png");
    await renderStill({ ...shared, composition, output, imageFormat: "png" });
    console.log(output);
  }
} finally {
  await browser?.close({ silent: true });
  fs.rmSync(serveUrl, { recursive: true, force: true });
}
