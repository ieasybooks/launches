// Feature films 8–11's demo state, through the live UI (safe to rerun), signed in as the demo account:
//
//   node capture/setup_f811.mjs unmark <media id> <line start>   the line's bookmark removed, if it is set (film 11)
//   node capture/setup_f811.mjs check <media id> <line start>    prints whether the line is bookmarked
//   node capture/setup_f811.mjs unnote <media id> <words>        the lesson's notes containing <words> deleted (film 9)
//
// A line is named by its data-start-time (the transcript API's start_time, e.g. 5225.1).
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AUTH = path.join(HERE, ".auth", "state.json");
const BASE = process.env.FAQIEH_BASE_URL ?? "https://faqieh.com";
const [mode, medium, arg] = process.argv.slice(2);
if (!["unmark", "check", "unnote"].includes(mode) || !medium || !arg) throw new Error("usage: setup_f811.mjs unmark|check <media id> <line start> | unnote <media id> <words>");

const browser = await chromium.launch();
const context = await browser.newContext({ storageState: AUTH, locale: "ar", viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const page = await context.newPage();

if (mode === "unnote") {
  // the lesson's notes panel: each note's delete, confirmed
  page.on("dialog", (d) => d.accept());
  await page.goto(`${BASE}/ar/media/${medium}?panel=notes`);
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(2000);
  let removed = 0;
  for (let i = 0; i < 5; i++) {
    const card = page.locator('#panel-notes [data-controller~="note-card"]', { hasText: arg }).first();
    if (!(await card.count())) break;
    await card.hover();
    const del = card.locator('button[aria-label*="حذف"], [data-action*="delete"], button:has-text("حذف")').first();
    await del.click();
    const confirm = page.locator('dialog[open] button:has-text("حذف"), [role="dialog"] button:has-text("حذف")').last();
    if (await confirm.count()) await confirm.click().catch(() => {});
    await page.waitForTimeout(2500);
    removed++;
  }
  console.log(`${medium}: ${removed} note(s) removed`);
  await browser.close();
  process.exit(0);
}

const row = `[data-transcript-target="segment"][data-start-time="${arg}"]`;
await page.goto(`${BASE}/ar/media/${medium}?t=${Math.floor(Number(arg))}&panel=transcript`);
await page.locator(row).waitFor({ state: "attached", timeout: 30_000 });
await page.waitForLoadState("networkidle").catch(() => {});
const segmentId = (await page.locator(row).getAttribute("id")).replace("segment-", "");
const menu = page.locator("#transcript-segment-actions-menu");
await page.evaluate((sel) => {
  const r = document.querySelector(sel);
  const box = document.querySelector('[data-transcript-target="segmentsContainer"]');
  box.scrollTop += r.getBoundingClientRect().top - box.getBoundingClientRect().top - 12;
}, row);
await page.waitForTimeout(1200);
await page.evaluate((id) => document.getElementById(`segment-actions-trigger-${id}`).click(), segmentId);
await menu.waitFor({ state: "visible", timeout: 10_000 });
const mark = menu.locator('[data-transcript-segment-menu-action="bookmark"]');
const on = (await mark.getAttribute("aria-checked")) === "true";
if (mode === "check" || !on) {
  console.log(`${medium} ${arg}: ${on ? "bookmarked" : "not bookmarked"}`);
} else {
  await mark.click();
  await page.waitForTimeout(2000);
  console.log(`${medium} ${arg}: bookmark removed`);
}
await browser.close();
