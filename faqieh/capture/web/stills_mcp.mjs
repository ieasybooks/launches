// Stills of faqieh.com for the MCP film, as a visitor sees it (signed out), at 1440 × 900 CSS px and 2×.
// The pages hold still in these shots, so the film moves between states (idle → hover → copied) instead of replaying a
// real-time recording, and draws its own pointer. Every still comes with the boxes (CSS px) of what the film points at.
//
//   node capture/web/stills_mcp.mjs ar|en
//
// Writes capture/raw/mcp-stills/<lang>/{mcp-idle,mcp-hover,mcp-copied,lesson}.png and boxes.json.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.FAQIEH_BASE_URL ?? "https://faqieh.com";
const lang = process.argv[2] ?? "ar";
// the lesson each film's answer links to (both films: الفوزان, no zakat on worn jewellery; owner 2026-12-09: the
// two answers must agree)
const LESSON = { ar: "/ar/media/573379?t=4.35", en: "/en/media/573438?t=26.85" }[lang];
const OUT = path.join(HERE, "..", "raw", "mcp-stills", lang);
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--hide-scrollbars", `--lang=${lang}`] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: lang, colorScheme: "light" });
await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
await context.addInitScript(() => {
  // the site's «ثبّت تطبيق فقيه» offer, snoozed as its «ليس الآن» does
  try { localStorage.setItem("pwa-install-snoozed-until", String(Date.now() + 30 * 864e5)); } catch {}
  const s = document.createElement("style");
  s.textContent = "::-webkit-scrollbar{display:none} *{scrollbar-width:none} [data-media-comments]{display:none !important}";
  document.addEventListener("DOMContentLoaded", () => document.head.append(s));
});
const page = await context.newPage();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const box = async (loc) => {
  const b = await loc.boundingBox();
  return b && { x: b.x, y: b.y, w: b.width, h: b.height };
};
const boxes = { lang, dpr: 2, viewport: { w: 1440, h: 900 } };
const shot = (name) => page.screenshot({ path: path.join(OUT, `${name}.png`) });

// /mcp: idle, the copy button hovered, then copied (the site's toast up)
await page.goto(`${BASE}/${lang}/mcp`);
await page.waitForLoadState("networkidle").catch(() => {});
await page.mouse.move(lang === "ar" ? 1100 : 340, 700);
await wait(1500);
const aside = page.locator("aside").filter({ has: page.locator('[data-controller="copy-to-clipboard"]') }).first();
const copy = aside.locator('button[data-controller="copy-to-clipboard"]');
boxes.mcp = { endpoint: await box(aside), copy: await box(copy), code: await box(aside.locator("pre")), heading: await box(page.locator("h1").first()) };
await shot("mcp-idle");
const c = boxes.mcp.copy;
await page.mouse.move(c.x + c.w / 2, c.y + c.h / 2, { steps: 8 });
await wait(500);
await shot("mcp-hover");
await copy.click();
// the toast: the newest element showing the copied message
const message = await page.evaluate(() => document.body.dataset.clipboardCopiedMessage);
await wait(900);
// the toast card: the largest box among the message's ancestors that still sits inside the top of the page
boxes.mcp.toast = await page.evaluate((msg) => {
  const m = [...document.querySelectorAll(".toast-message")].find((e) => e.textContent.trim() === msg);
  let best = null;
  for (let e = m; e && e !== document.body; e = e.parentElement) {
    const r = e.getBoundingClientRect();
    if (r.width > 900 || r.height > 200) break;
    best = { x: r.x, y: r.y, w: r.width, h: r.height };
  }
  return best;
}, message);
boxes.mcp.toastMessage = message;
await shot("mcp-copied");
boxes.mcp.clipboard = await page.evaluate(() => navigator.clipboard.readText()).catch(() => null);

// /mcp's setup section: each assistant's card, its requirements first (the film's «if the option is missing» line)
// (a fresh load, so the copy's toast is gone; scrolled so the last card's requirements are whole on the screen too)
await page.goto(`${BASE}/${lang}/mcp`);
await page.waitForLoadState("networkidle").catch(() => {});
await wait(800);
await page.evaluate(() => {
  const h = document.querySelector("#setup h2");
  window.scrollTo({ top: h.getBoundingClientRect().top + window.scrollY - 40, behavior: "instant" });
  const last = document.querySelector("#setup-gemini p").getBoundingClientRect();
  window.scrollBy({ top: Math.min(30, Math.max(0, last.bottom - 893)), behavior: "instant" });
});
await page.mouse.move(lang === "ar" ? 1100 : 340, 860);
await wait(800);
boxes.setup = {
  heading: await box(page.locator("#setup h2")),
  cards: await Promise.all(["chatgpt", "claude_web", "gemini"].map(async (id) => ({ id, card: await box(page.locator(`#setup-${id}`)), needs: await box(page.locator(`#setup-${id} p`).first()) }))),
};
await shot("mcp-setup");

// the lesson the answer links to, opened as a visitor (the player is YouTube's thumbnail; the film plays the lesson's
// own video in its box)
await page.goto(`${BASE}${LESSON}`);
await page.waitForLoadState("networkidle").catch(() => {});
await page.mouse.move(lang === "ar" ? 1150 : 300, 700);
await wait(3500);
boxes.lesson = { url: LESSON, player: await box(page.locator("#player-video")), title: await box(page.locator("h1").first()) };
await shot("lesson");

fs.writeFileSync(path.join(OUT, "boxes.json"), JSON.stringify(boxes, null, 1));
console.log(JSON.stringify(boxes, null, 1));
await browser.close();
