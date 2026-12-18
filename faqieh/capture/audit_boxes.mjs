// Re-measures every tagged element in the saved pages (public/dom/<id>/index.html), as the film renders them, and
// reports where they differ from src/data/dom.json (measured on the live page before saving).
//   node capture/audit_boxes.mjs [id ...]          # report
//   node capture/audit_boxes.mjs --write [id ...]  # replace dom.json's boxes with the saved pages' own
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const index = path.join(ROOT, "src", "data", "dom.json");
const all = JSON.parse(fs.readFileSync(index, "utf8"));
const args = process.argv.slice(2);
const write = args.includes("--write");
const ids = args.filter((a) => a !== "--write");
const browser = await chromium.launch();
for (const id of ids.length ? ids : Object.keys(all)) {
  const entry = all[id];
  const file = path.join(ROOT, "public", "dom", id, "index.html");
  if (!fs.existsSync(file)) continue;
  const page = await browser.newPage({ viewport: entry.viewport, colorScheme: entry.theme ?? "light", reducedMotion: "reduce" });
  await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
  // as the film draws it (parts/LivePage.tsx): no transitions or animations, no scrollbar, saved dialogs reopened
  await page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent = "*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}html{scrollbar-width:none}";
    document.head.appendChild(style);
    document.querySelectorAll("dialog[open]").forEach((d) => { d.close(); d.showModal(); });
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  // the film restores the saved scroll positions (parts/LivePage.tsx); so does this
  const boxes = await page.evaluate(() => {
    document.querySelectorAll("[data-film-scroll-top]").forEach((el) => (el.scrollTop = Number(el.getAttribute("data-film-scroll-top"))));
    document.querySelectorAll("[data-film-scroll-left]").forEach((el) => (el.scrollLeft = Number(el.getAttribute("data-film-scroll-left"))));
    window.scrollTo(0, Number(document.documentElement.getAttribute("data-film-window-scroll") ?? 0));
    const out = {};
    document.querySelectorAll("[data-film]").forEach((el) => {
      const r = el.getBoundingClientRect();
      out[el.getAttribute("data-film")] = { x: r.x, y: r.y, w: r.width, h: r.height };
    });
    return out;
  });
  const off = Object.entries(entry.boxes)
    .filter(([name]) => boxes[name])
    .map(([name, b]) => [name, boxes[name].y - b.y, boxes[name].x - b.x, boxes[name].h - b.h])
    .filter(([, dy, dx, dh]) => Math.abs(dy) > 1 || Math.abs(dx) > 1 || Math.abs(dh) > 1);
  const shown = off.filter(([n]) => !/-\d+$/.test(n) || n.startsWith("row-") || n.startsWith("result-"));
  console.log(`${id}: ${off.length ? `${off.length} differ` : "ok"}${shown.length ? " — " + shown.slice(0, 6).map(([n, dy, dx, dh]) => `${n} dy ${dy.toFixed(1)} dx ${dx.toFixed(1)} dh ${dh.toFixed(1)}`).join("; ") : ""}`);
  if (write && off.length) entry.boxes = { ...entry.boxes, ...boxes };
  await page.close();
}
await browser.close();
if (write) fs.writeFileSync(index, JSON.stringify(all, null, 1));
