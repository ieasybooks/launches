// Feature film 7's demo state, through the live UI (safe to rerun): lessons of لبيب نجيب's «شرح بداية الهداية»
// (playlist 408) marked watched or unmarked with the lesson page's own «تمييز كمُشاهَد» toggle.
//
//   node capture/setup_f7.mjs mark 44479 44483 …     (each lesson marked watched)
//   node capture/setup_f7.mjs unmark 44479 44483 …   (each lesson back to not watched)
//   node capture/setup_f7.mjs check 44479 44483 …    (prints each lesson's state)
//   node capture/setup_f7.mjs resume 44566 64        (where the lesson was left, as its player saves it; 0 = off the
//                                                     «تابع التعلم» list, which keeps seconds ≥ 1)
//   node capture/setup_f7.mjs unfav 6                (the speaker's page «إزالة من المفضلة», if he is a favourite)
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AUTH = path.join(HERE, ".auth", "state.json");
const BASE = process.env.FAQIEH_BASE_URL ?? "https://faqieh.com";
const [mode, ...ids] = process.argv.slice(2);
if (!["mark", "unmark", "check", "resume", "unfav"].includes(mode) || !ids.length) throw new Error("usage: setup_f7.mjs mark|unmark|check <media id>… | resume <media id> <seconds>");

const MARK = "تمييز كمُشاهَد";
const UNMARK = "إلغاء التمييز كمُشاهَد";
const browser = await chromium.launch();
const context = await browser.newContext({ storageState: AUTH, locale: "ar", viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const page = await context.newPage();

const state = async () => {
  if (await page.locator(`button[aria-label="${UNMARK}"]:visible`).count()) return "watched";
  if (await page.locator(`button[aria-label="${MARK}"]:visible`).count()) return "not watched";
  return "unknown";
};

if (mode === "resume") {
  const [id, seconds] = ids;
  await page.goto(`${BASE}/ar/media/${id}`);
  await page.waitForLoadState("networkidle").catch(() => {});
  // what the player itself saves while it plays (a second earlier first: an unchanged position is not saved again)
  const status = await page.evaluate(async (s) => {
    const url = document.querySelector("[data-media-player-progress-url-value]").dataset.mediaPlayerProgressUrlValue;
    const token = document.querySelector('meta[name="csrf-token"]').content;
    const save = (v) => fetch(url, { method: "PATCH", headers: { "Content-Type": "application/json", "X-CSRF-Token": token }, body: JSON.stringify({ seconds: v }) });
    await save(s - 1);
    return (await save(s)).status;
  }, Number(seconds));
  console.log(`${id}: left at ${seconds} s (${status})`);
  await browser.close();
  process.exit(0);
}

if (mode === "unfav") {
  const REMOVE = "إزالة من المفضلة";
  const ADD = "إضافة إلى المفضلة";
  for (const id of ids) {
    await page.goto(`${BASE}/ar/speakers/${id}`);
    await page.waitForLoadState("networkidle").catch(() => {});
    const on = page.locator(`[aria-label="${REMOVE}"]:visible`);
    if (await on.count()) {
      await on.first().click();
      await page.waitForLoadState("networkidle").catch(() => {});
      await page.waitForTimeout(2500);
      await page.goto(`${BASE}/ar/speakers/${id}`);
      await page.waitForLoadState("networkidle").catch(() => {});
    }
    const add = await page.locator(`[aria-label="${ADD}"]:visible`).count();
    const rem = await page.locator(`[aria-label="${REMOVE}"]:visible`).count();
    console.log(`speaker ${id}: ${rem ? "still a favourite" : add ? "not a favourite" : "toggle not found"}`);
  }
  await browser.close();
  process.exit(0);
}

for (const id of ids) {
  await page.goto(`${BASE}/ar/media/${id}?panel=transcript`);
  await page.waitForLoadState("networkidle").catch(() => {});
  let now = await state();
  const want = mode === "mark" ? "watched" : "not watched";
  if (mode !== "check" && now !== want) {
    await page.locator(`button[aria-label="${mode === "mark" ? MARK : UNMARK}"]:visible`).first().click();
    for (let i = 0; i < 20 && (now = await state()) !== want; i++) await page.waitForTimeout(500);
    // the toggle flips before the server has it: let the request finish before reading it back
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(2500);
    // read back from a fresh load
    await page.goto(`${BASE}/ar/media/${id}?panel=transcript`);
    await page.waitForLoadState("networkidle").catch(() => {});
    now = await state();
    if (now !== want) throw new Error(`${id}: still ${now}`);
  }
  console.log(`${id}: ${now}`);
}
await browser.close();
