// Gives the demo account real study content through the live UI (run once; safe to rerun):
// a note and a bookmark on the 47:48 line of «006 - شرح الأدب المفرد» (media 149745).
//
// The note restates what the sheikh draws from the athar of Abu Hurayrah later in the lesson (53:00–53:55);
// it deliberately does not quote the hadith of Abu Usayd, which he says is weak.
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AUTH = path.join(HERE, ".auth", "state.json");
const BASE = process.env.FAQIEH_BASE_URL ?? "https://faqieh.com";
const MEDIUM = 149745;
const START = "2868.1";
const NOTE = "برّ الوالدين لا ينقطع بموتهما؛ ومن أعظمه الدعاء والاستغفار لهما.";

const browser = await chromium.launch();
const context = await browser.newContext({ storageState: AUTH, locale: "ar", viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const page = await context.newPage();
await page.goto(`${BASE}/ar/media/${MEDIUM}`);
const segment = page.locator(`[data-transcript-target="segment"][data-start-time="${START}"]`);
await segment.waitFor({ state: "attached", timeout: 30_000 });
await page.waitForLoadState("networkidle").catch(() => {});
const segmentId = (await segment.getAttribute("id")).replace("segment-", "");
const menu = page.locator("#transcript-segment-actions-menu");
// The menu closes when its row scrolls, and Playwright's click scrolls the trigger into view, so the
// panel is scrolled first, allowed to settle, and the trigger is clicked in place.
const openMenu = async () => {
  await page.evaluate((start) => {
    const row = document.querySelector(`[data-transcript-target="segment"][data-start-time="${start}"]`);
    const box = document.querySelector('[data-transcript-target="segmentsContainer"]');
    box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top - 12;
  }, START);
  await page.waitForTimeout(1200);
  await page.evaluate((id) => document.getElementById(`segment-actions-trigger-${id}`).click(), segmentId);
  await menu.waitFor({ state: "visible", timeout: 10_000 });
};

// Note (skipped when the notes panel already lists it).
await page.goto(`${BASE}/ar/media/${MEDIUM}/segment_notes`).catch(() => {});
const existingNotes = await page.content();
await page.goto(`${BASE}/ar/media/${MEDIUM}`);
await segment.waitFor({ state: "attached", timeout: 30_000 });
await page.waitForLoadState("networkidle").catch(() => {});
if (existingNotes.includes(NOTE.slice(0, 20))) {
  console.log("note: already there");
} else {
  await openMenu();
  await menu.locator('[data-action*="addNote"]').click();
  const editor = page.locator('#segment-note-modal textarea, #segment-note-modal [contenteditable="true"]').first();
  await editor.waitFor({ state: "visible", timeout: 15_000 });
  await editor.click();
  await page.keyboard.type(NOTE, { delay: 15 });
  await page.locator('#segment-note-modal [type="submit"]').first().click();
  await page.locator("#segment-note-modal [open], #segment-note-modal dialog[open]").waitFor({ state: "detached", timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(1500);
  console.log("note: saved");
}

// Bookmark (the menu item's label says whether it is already set).
await openMenu();
const label = (await menu.locator('[data-transcript-segment-menu-target="bookmarkLabel"]').innerText()).trim();
if (label.includes("إزالة")) {
  console.log("bookmark: already there");
  await page.keyboard.press("Escape");
} else {
  await menu.locator('[data-transcript-segment-menu-target="bookmarkLabel"]').click();
  await page.waitForTimeout(1500);
  console.log("bookmark: added");
}
await browser.close();
