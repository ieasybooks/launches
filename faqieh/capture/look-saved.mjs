// Screenshots saved pages (public/dom/<id>) as the film draws them, without any drive: node capture/look-saved.mjs <out dir> <id> ...
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const all = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "data", "dom.json"), "utf8"));
const [out, ...ids] = process.argv.slice(2);
const browser = await chromium.launch();
for (const id of ids) {
  const entry = all[id];
  const page = await browser.newPage({ viewport: entry.viewport, colorScheme: entry.theme ?? "light", reducedMotion: "reduce" });
  await page.goto(pathToFileURL(path.join(ROOT, "public", "dom", id, "index.html")).href, { waitUntil: "load" });
  await page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent = "*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}html{scrollbar-width:none}";
    document.head.appendChild(style);
    document.querySelectorAll("dialog[open]").forEach((d) => { d.close(); d.showModal(); });
    document.querySelectorAll("[data-film-scroll-top]").forEach((el) => (el.scrollTop = Number(el.getAttribute("data-film-scroll-top"))));
    window.scrollTo(0, Number(document.documentElement.getAttribute("data-film-window-scroll") ?? 0));
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(out, `${id}.png`) });
  await page.close();
}
await browser.close();
