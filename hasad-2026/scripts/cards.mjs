// The last card as images to share, twice the size of the film: node scripts/cards.mjs <out-dir>
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

const dir = process.argv[2] ?? "out/cards";
const browserExecutable = process.env.CHROME_PATH ?? undefined;
fs.mkdirSync(dir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), onProgress: () => {} });
let browser;
try {
  browser = await openBrowser("chrome", { browserExecutable, chromiumOptions: { gl: "angle" } });
  for (const lang of ["ar", "en"])
    for (const shape of ["4x5", "9x16", "16x9"]) {
      const composition = await selectComposition({ browserExecutable, serveUrl, id: `Card-${lang}-${shape}`, puppeteerInstance: browser });
      const output = path.join(dir, `hasad-2026-card-${lang}-${shape}.png`);
      await renderStill({ serveUrl, composition, output, scale: 2, imageFormat: "png", puppeteerInstance: browser });
      console.log(output);
    }
} finally {
  await browser?.close({ silent: true });
  fs.rmSync(serveUrl, { recursive: true, force: true });
}
