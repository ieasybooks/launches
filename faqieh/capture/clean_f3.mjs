// Feature film 3's lesson as the demo account had it before the film's take, through the live UI (safe to rerun):
// سامي الصقير's «اللقاء الشهري… منهج السالكين (17)» (media 272560) with no notes, no bookmarks and an empty الكُنَّاشة,
// so the take (capture/ios test13F3Take) adds them fresh: a note on the 48:17 line, its bookmark, a short summary.
//
//   node capture/clean_f3.mjs
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AUTH = path.join(HERE, ".auth", "state.json");
const BASE = process.env.FAQIEH_BASE_URL ?? "https://faqieh.com";
const MEDIUM = Number(process.argv[2] ?? 272560);

const browser = await chromium.launch();
const context = await browser.newContext({ storageState: AUTH, locale: "ar", viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const page = await context.newPage();

// every card of a list (the lesson's notes or bookmarks) deleted with its own trash button and the sheet's confirm
const emptyList = async (what, cards) => {
  for (let n = 0; n < 20; n++) {
    await page.goto(`${BASE}/ar/media/${MEDIUM}/${what}`);
    await page.waitForLoadState("networkidle").catch(() => {});
    const trash = page.locator(`#${cards} button[data-action="annotation-delete#open"]`).first();
    if (!(await trash.count())) {
      console.log(`${what}: none left (${n} deleted)`);
      return;
    }
    await trash.click();
    const confirm = page.locator('dialog[open] form button[type="submit"], dialog[open] form [type="submit"]').first();
    await confirm.waitFor({ state: "visible", timeout: 10_000 });
    await confirm.click();
    await page.waitForTimeout(1500);
  }
  throw new Error(`${what}: still not empty`);
};

await emptyList("segment_notes", "segment-notes-cards");
await emptyList("bookmarks", "segment-bookmarks-cards");

// الكُنَّاشة: what it holds is the form's hidden input; when it holds anything, its editor (live only on the lesson's
// page, studying) is emptied and left until the page says it is saved
const held = async () => {
  await page.goto(`${BASE}/ar/media/${MEDIUM}/notebook`);
  await page.waitForLoadState("networkidle").catch(() => {});
  return (await page.locator('input[name="notebook[body]"]').first().inputValue().catch(() => "")).trim();
};
const before = await held();
if (before) {
  await page.goto(`${BASE}/ar/media/${MEDIUM}?panel=notebook`);
  const editor = page.locator('lexxy-editor [contenteditable="true"]').first();
  await editor.waitFor({ state: "visible", timeout: 30_000 });
  await editor.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Backspace");
  await page.waitForTimeout(5000);
  const after = await held();
  if (after.replace(/<[^>]+>/g, "").trim()) throw new Error(`notebook: still holds ${after.slice(0, 80)}`);
  console.log(`notebook: emptied (it held ${before.slice(0, 60)})`);
} else {
  console.log("notebook: already empty");
}
await browser.close();
