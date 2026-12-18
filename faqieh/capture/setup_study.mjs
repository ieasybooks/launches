// Gives the demo account the study content the film's study section shows, through the live UI (safe to rerun):
// on مصطفى العدوي's Friday sermon «وقل رب زدني علما» (media 199044, 7 10 2022), a note and a bookmark on the 6:31 line,
// the lesson's notebook (الكُنَّاشة), and its listening position at 6:44 so مساحتي offers to resume it.
//
// Every word is what the sheikh says: «إن الله أمر بالاستزادة من العلم فقال: وقل ربي زدني علما، ولم يقل: وقل رب زدني
// مالا» (6:31), «لا يستوي الذين يعلمون والذين لا يعلمون» (1:41), «وإنما ورثوا العلم» (4:32), «بالعلم يصحح المعتقد…
// تعرف الحلال والحرام» (7:30–9:21). (Until 2026-11-14 the section showed عبدالسلام الشويعر's 132528; the owner asked
// for scholars from more than one country: البدر, العدوي and الكملي.)
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AUTH = path.join(HERE, ".auth", "state.json");
const BASE = process.env.FAQIEH_BASE_URL ?? "https://faqieh.com";
const MEDIUM = 199044;
const START = "391.5";
const RESUME_AT = 404;
export const STUDY_NOTE = "«وقل رب زدني علمًا»، ولم يقل: زدني مالًا.";
export const STUDY_NOTEBOOK = {
  title: "وقل رب زدني علمًا",
  points: ["لا يستوي الذين يعلمون والذين لا يعلمون.", "العلماء ورثة الأنبياء؛ ورثوا العلم.", "بالعلم يُصحَّح المعتقد، ويُعرف الحلال والحرام."],
};

const main = async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ storageState: AUTH, locale: "ar", viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const open = async () => {
    // studying, on the transcript: the tools show only while studying (2026-12: watching and studying modes)
    await page.goto(`${BASE}/ar/media/${MEDIUM}?panel=transcript`);
    await page.locator(`[data-transcript-target="segment"][data-start-time="${START}"]`).waitFor({ state: "attached", timeout: 30_000 });
    await page.waitForLoadState("networkidle").catch(() => {});
  };
  await open();
  const segmentId = (await page.locator(`[data-transcript-target="segment"][data-start-time="${START}"]`).getAttribute("id")).replace("segment-", "");
  const menu = page.locator("#transcript-segment-actions-menu");
  // The menu closes when its row scrolls, and Playwright's click scrolls the trigger into view, so the panel is
  // scrolled first, allowed to settle, and the trigger is clicked in place.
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

  // the note (skipped when the lesson's notes already hold it)
  await page.goto(`${BASE}/ar/media/${MEDIUM}/segment_notes`).catch(() => {});
  const notes = await page.content();
  await open();
  if (notes.includes(STUDY_NOTE.slice(0, 12))) {
    console.log("note: already there");
  } else {
    await openMenu();
    await menu.locator('[data-action*="addNote"]').click();
    const editor = page.locator("#segment-note-modal textarea").first();
    await editor.waitFor({ state: "visible", timeout: 15_000 });
    await editor.click();
    await page.keyboard.type(STUDY_NOTE, { delay: 15 });
    await page.locator('#segment-note-modal [type="submit"]').first().click();
    await page.waitForTimeout(2000);
    console.log("note: saved");
  }

  // the bookmark (the menu item's label says whether it is already set)
  await open();
  await openMenu();
  // the toolbar's bookmark button is checked when the passage is already kept
  const mark = menu.locator('[data-transcript-segment-menu-action="bookmark"]');
  if ((await mark.getAttribute("aria-checked")) === "true") {
    console.log("bookmark: already there");
    await page.keyboard.press("Escape");
  } else {
    await mark.click();
    await page.waitForTimeout(1500);
    console.log("bookmark: added");
  }

  // the notebook: a bold title, then the points as a bulleted list (Lexxy's "- " shortcut)
  await open();
  await page.click("#media-tool-tab-notebook");
  const body = page.locator('#panel-notebook [contenteditable="true"]').first();
  await body.waitFor({ state: "visible", timeout: 20_000 });
  await page.waitForTimeout(800);
  if ((await body.innerText()).includes(STUDY_NOTEBOOK.title)) {
    console.log("notebook: already there");
  } else {
    await body.click();
    await page.keyboard.press("Control+b");
    await page.keyboard.type(STUDY_NOTEBOOK.title, { delay: 15 });
    await page.keyboard.press("Control+b");
    await page.keyboard.press("Enter");
    await page.keyboard.type("- ", { delay: 30 });
    for (const [i, point] of STUDY_NOTEBOOK.points.entries()) {
      if (i) await page.keyboard.press("Enter");
      await page.keyboard.type(point, { delay: 15 });
    }
    await page.locator("#notebook-save-message", { hasText: "حُفظت" }).waitFor({ timeout: 20_000 });
    console.log("notebook: saved");
  }
  console.log(await body.innerHTML());

  // where the lesson was left: what the player itself saves while it plays
  const status = await page.evaluate(async (seconds) => {
    const url = document.querySelector("[data-media-player-progress-url-value]").dataset.mediaPlayerProgressUrlValue;
    const token = document.querySelector('meta[name="csrf-token"]').content;
    // a second earlier first: an unchanged position is not saved again, and مساحتي resumes the latest saved
    const save = (s) => fetch(url, { method: "PATCH", headers: { "Content-Type": "application/json", "X-CSRF-Token": token }, body: JSON.stringify({ seconds: s }) });
    await save(seconds - 1);
    return (await save(seconds)).status;
  }, RESUME_AT);
  console.log(`progress: ${RESUME_AT}s (${status})`);
  await browser.close();
};

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
