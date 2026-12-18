// Render stills from one bundle and one browser:
//   node scripts/stills.mjs <composition> <out-prefix> <spec...>
// spec = seconds (film compositions) or JSON props (UITest), e.g. 12.5 or '{"screen":"reader"}'
// STILL_FORMAT=jpeg renders as a video render captures its frames (JPEG, quality 80); CHROME_PATH picks the browser.
// Drawn on the GPU like the film (Chrome for Testing through EGL, --gl angle-egl); RENDER_CPU=1 draws in software
// (the headless shell, --gl angle) for a machine without one.
// A still that takes longer than STILL_TIMEOUT gets a fresh browser and is tried again (once, the GPU browser hung on
// its first screenshot right after a long render; the same stills rendered fine a minute later).
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

const [id, prefix, ...specs] = process.argv.slice(2);
const browserExecutable = process.env.CHROME_PATH ?? undefined;
const cpu = process.env.RENDER_CPU === "1";
const STILL_TIMEOUT = 60_000;
const TRIES = 3;
// (STILLS_PUBLIC: a slim public folder for stills that need only a few files: the bundle copies the whole folder)
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), onProgress: () => {}, ...(process.env.STILLS_PUBLIC ? { publicDir: process.env.STILLS_PUBLIC } : {}) });
const open = () =>
  openBrowser("chrome", { browserExecutable, chromeMode: cpu ? "headless-shell" : "chrome-for-testing", chromiumOptions: { gl: cpu ? "angle" : "angle-egl" } });
const withTimeout = (promise, what) => {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} took over ${STILL_TIMEOUT / 1000} s`)), STILL_TIMEOUT);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
};
let browser;
try {
  browser = await open();
  for (const spec of specs) {
    const isProps = spec.startsWith("{");
    const inputProps = isProps ? JSON.parse(spec) : {};
    const name = isProps ? Object.values(inputProps).join("-") : Number(spec).toFixed(2).padStart(6, "0");
    const jpeg = process.env.STILL_FORMAT === "jpeg";
    const output = `${prefix}-${name}.${jpeg ? "jpg" : "png"}`;
    for (let attempt = 1; ; attempt++) {
      try {
        await withTimeout(
          (async () => {
            const composition = await selectComposition({ browserExecutable, serveUrl, id, inputProps, puppeteerInstance: browser });
            const frame = isProps ? 0 : Math.min(composition.durationInFrames - 1, Math.round(Number(spec) * composition.fps));
            await renderStill({ serveUrl, composition, frame, output, inputProps, imageFormat: jpeg ? "jpeg" : "png", ...(jpeg ? { jpegQuality: 80 } : {}), puppeteerInstance: browser });
          })(),
          `still ${spec}`,
        );
        break;
      } catch (error) {
        if (attempt >= TRIES) throw error;
        console.error(`${error.message}; retrying in a fresh browser (${attempt}/${TRIES - 1})`);
        await browser.close({ silent: true }).catch(() => {});
        browser = await open();
      }
    }
    console.log(output);
  }
} finally {
  await browser?.close({ silent: true });
  fs.rmSync(serveUrl, { recursive: true, force: true });
}
