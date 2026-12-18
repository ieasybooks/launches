// The lifted search result for a portrait frame: the hit row laid out narrower, as the site lays a result out on a
// narrower screen (its snippet wraps), measured in the saved page as the film draws it, saved as the box "hit-lift".
//   node capture/measure_lift.mjs <page id> <width>       e.g. m-search 640
// Room (src/v2/scenes/Room.tsx, RoomSpec.liftWidth) applies the same width to the row and clips this box.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [id, width] = process.argv.slice(2);
const index = path.join(ROOT, "src", "data", "dom.json");
const all = JSON.parse(fs.readFileSync(index, "utf8"));
const entry = all[id];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: entry.viewport, colorScheme: entry.theme ?? "light", reducedMotion: "reduce" });
await page.goto(pathToFileURL(path.join(ROOT, "public", "dom", id, "index.html")).href, { waitUntil: "load" });
const box = await page.evaluate(async (w) => {
  const style = document.createElement("style");
  style.textContent = "*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}html{scrollbar-width:none}";
  document.head.appendChild(style);
  await document.fonts.ready;
  const hit = document.querySelector('[data-film="hit"]');
  hit.style.width = `${w}px`;
  const r = hit.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
}, Number(width));
entry.boxes["hit-lift"] = box;
fs.writeFileSync(index, JSON.stringify(all, null, 1));
console.log(id, "hit-lift", box);
await browser.close();
