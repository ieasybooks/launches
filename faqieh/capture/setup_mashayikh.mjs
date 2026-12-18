// Gives the demo account the study content the مشايخ film shows, through the live UI (safe to rerun): on سعد الخثلان's
// «(147) التعليق على كتاب لطائف الفوائد» (media 352762), a note and a bookmark on the 2:27 line (the hadith «من يرد الله
// به خيرًا يفقهه في الدين»), its listening position at 2:51 so مساحتي offers to resume it, and not marked watched.
// Run it after any phone capture that plays the lesson: playing it moves the position, and on Android leaving it after
// «صوتيات» marks it watched.
//
// The note is the sheikh's own reading of the hadith (2:27–2:56): «أي أن من أمارة وعلامة إرادة الله عز وجل بالعبد الخير
// أن يوفقه للفقه في دينه».
//
//   node capture/setup_mashayikh.mjs            the generic film's lesson
//   node capture/setup_mashayikh.mjs <id>       a personal film's (src/data/personal/<id>.json): the same on his lesson,
//                                               its note, the line found by the panel's search, left 24 s after it
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AUTH = path.join(HERE, ".auth", "state.json");
const BASE = process.env.FAQIEH_BASE_URL ?? "https://faqieh.com";
const who = process.argv[2];
const personal = who ? JSON.parse(fs.readFileSync(path.join(HERE, "..", "src", "data", "personal", `${who}.json`), "utf8")) : null;
const MEDIUM = personal ? personal.lesson.id : 352762;
const START = personal ? personal.lesson.noteLine : 147.15;
const RESUME_AT = personal ? Math.round(personal.lesson.noteLine + 24) : 171;
const DURATION = personal ? personal.lesson.duration : 1401;
export const M_NOTE = personal ? personal.note : "من علامات إرادة الله بالعبد الخير: أن يوفّقه للفقه في الدين.";

const main = async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ storageState: AUTH, locale: "ar", viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const line = '[data-film-mark="note"]';
  // the line that starts nearest START (data-start-time holds the stored float: 237.199 or 237.2)
  const open = async () => {
    // studying, on the transcript: the tools show only while studying (2026-12: watching and studying modes)
    await page.goto(`${BASE}/ar/media/${MEDIUM}?panel=transcript`);
    await page.locator('[data-transcript-target="segment"]').first().waitFor({ state: "attached", timeout: 30_000 });
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.evaluate((s) => {
      const all = [...document.querySelectorAll('[data-transcript-target="segment"]')];
      const best = all.reduce((a, el) => (Math.abs(Number(el.dataset.startTime) - s) < Math.abs(Number(a.dataset.startTime) - s) ? el : a), all[0]);
      if (Math.abs(Number(best.dataset.startTime) - s) > 0.6) throw new Error(`no transcript line at ${s}`);
      best.setAttribute("data-film-mark", "note");
    }, START);
  };
  await open();
  if (!(await page.evaluate(() => document.body.getAttribute("data-bridge--app-authenticated-value") === "true" || !!document.querySelector('nav a[href$="/study"]')))) {
    throw new Error("not signed in: run capture/capture.mjs first to refresh capture/.auth/state.json");
  }
  const segmentId = (await page.locator(line).getAttribute("id")).replace("segment-", "");
  const menu = page.locator("#transcript-segment-actions-menu");
  // The menu closes when its row scrolls, and Playwright's click scrolls the trigger into view, so the panel is
  // scrolled first, allowed to settle, and the trigger is clicked in place.
  const openMenu = async () => {
    await page.evaluate((sel) => {
      const row = document.querySelector(sel);
      const box = document.querySelector('[data-transcript-target="segmentsContainer"]');
      box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top - 12;
    }, line);
    await page.waitForTimeout(1200);
    await page.evaluate((id) => document.getElementById(`segment-actions-trigger-${id}`).click(), segmentId);
    await menu.waitFor({ state: "visible", timeout: 10_000 });
  };

  // the note (skipped when the lesson's notes already hold it)
  await page.goto(`${BASE}/ar/media/${MEDIUM}/segment_notes`).catch(() => {});
  const notes = await page.content();
  await open();
  if (notes.includes(M_NOTE.slice(0, 14))) {
    console.log("note: already there");
  } else {
    await openMenu();
    await menu.locator('[data-action*="addNote"]').click();
    const editor = page.locator("#segment-note-modal textarea").first();
    await editor.waitFor({ state: "visible", timeout: 15_000 });
    await editor.click();
    await page.keyboard.type(M_NOTE, { delay: 15 });
    await page.locator('#segment-note-modal [type="submit"]').first().click();
    await page.waitForTimeout(2000);
    console.log("note: saved");
  }

  // مساحتي's «المحفوظات الأخيرة» lists what was saved or edited last first: the note is edited (and put back) and the
  // bookmark added again, so this lesson's two are the newest (its bookmark, then its note), as on the day it was set up
  const editNote = async (text) => {
    await open();
    await page.click("#media-tool-tab-notes");
    const card = page.locator('#panel-notes [data-controller~="note-card"]', { hasText: M_NOTE.slice(0, 14) }).first();
    await card.waitFor({ timeout: 20_000 });
    await card.locator('button[data-action*="note-card#edit"]').click();
    const editor = page.locator("#note-modal textarea").first();
    await editor.waitFor({ state: "visible", timeout: 15_000 });
    await editor.fill(text);
    await page.locator('#note-modal [type="submit"]').first().click();
    await page.waitForTimeout(2000);
  };
  await editNote(`${M_NOTE} …`);
  await editNote(M_NOTE);
  await page.goto(`${BASE}/ar/media/${MEDIUM}/segment_notes`).catch(() => {});
  if (!(await page.locator("body").innerText()).includes(M_NOTE)) throw new Error("the note was not put back");
  console.log("note: edited, now the newest");

  // the bookmark (the toolbar's bookmark button is checked when the passage is already kept): added again if it is
  await open();
  await openMenu();
  const mark = menu.locator('[data-transcript-segment-menu-action="bookmark"]');
  if ((await mark.getAttribute("aria-checked")) === "true") {
    await mark.click();
    await page.waitForTimeout(1500);
    await open();
    await openMenu();
    if ((await mark.getAttribute("aria-checked")) === "true") throw new Error("the bookmark was not removed");
  }
  await mark.click();
  await page.waitForTimeout(1500);
  await open();
  await openMenu();
  if ((await mark.getAttribute("aria-checked")) !== "true") throw new Error("the bookmark was not added");
  await page.keyboard.press("Escape");
  console.log("bookmark: added, now the newest");

  // where the lesson was left: what the player itself saves while it plays
  await open();
  const status = await page.evaluate(async (seconds) => {
    const url = document.querySelector("[data-media-player-progress-url-value]").dataset.mediaPlayerProgressUrlValue;
    const token = document.querySelector('meta[name="csrf-token"]').content;
    // a second earlier first: an unchanged position is not saved again, and مساحتي resumes the latest saved
    const save = (s) => fetch(url, { method: "PATCH", headers: { "Content-Type": "application/json", "X-CSRF-Token": token }, body: JSON.stringify({ seconds: s }) });
    await save(seconds - 1);
    return (await save(seconds)).status;
  }, RESUME_AT);
  console.log(`progress: ${RESUME_AT}s (${status})`);

  // not marked watched (the film shows «تمييز كمُشاهَد»): unmarked with the page's own button when it is
  await open();
  const toggle = page.locator('[data-action="click->watched-progress#manualToggle"]').first();
  if ((await toggle.getAttribute("aria-pressed")) === "true") {
    await toggle.click();
    await page.waitForTimeout(2000);
    await open();
  }
  const watched = await page.locator('[data-action="click->watched-progress#manualToggle"]').first().getAttribute("aria-pressed");
  const value = await page.locator("[data-media-watched-action]").first().getAttribute("data-watched-progress-watched-value");
  console.log(`watched: ${watched} (${value}); lesson ${DURATION}s`);
  if (value !== "false") throw new Error("the lesson is still marked watched");
  if (watched !== "false") throw new Error("the lesson is still marked watched");
  await browser.close();
};

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
