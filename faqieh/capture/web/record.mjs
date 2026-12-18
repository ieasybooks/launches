// Records a take of faqieh.com in a real browser on a laptop-sized screen, for the feature films' computer shots.
// Run by capture/web/record.sh, which starts Xvfb (its screen memory-mapped) and the 60 fps grabber (grab.py) first.
//
//   DISPLAY=:97 node capture/web/record.mjs <take> <marks.json>
//
// Chromium runs in kiosk mode at 1440 × 900 CSS px with a device scale factor of FAQIEH_DPR (default 1.5), signed in
// as the demo account (capture/.auth/state.json). Every step is written to marks.json with the wall-clock time it
// happened and the box (CSS px) of what it is about, so the film draws the pointer where it went and frames each step.
// Writes to the demo account through the site's own UI only (a take's note, the lesson's position as it plays).
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AUTH = path.join(HERE, "..", ".auth", "state.json");
const BASE = process.env.FAQIEH_BASE_URL ?? "https://faqieh.com";
const DPR = Number(process.env.FAQIEH_DPR ?? 1.5);
// the MCP film shows the site as a visitor sees it (no account is needed) in its own language
const LANG = process.env.FAQIEH_LANG ?? "ar";
const SIGNED_IN = process.env.FAQIEH_SIGNED_OUT !== "1";
const [take, marksPath] = process.argv.slice(2);
if (!take || !marksPath) throw new Error("usage: record.mjs <take> <marks.json>");

const marks = [];
const save = () => fs.writeFileSync(marksPath, JSON.stringify({ take, dpr: DPR, marks }, null, 1));
const box = async (loc) => {
  const b = await loc.boundingBox().catch(() => null);
  return b && { x: b.x, y: b.y, w: b.width, h: b.height };
};
const mark = async (name, loc = null, extra = {}) => {
  marks.push({ name, t: Date.now() / 1000, box: loc ? await box(loc) : null, ...extra });
  save();
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// a fresh profile whose preferences turn Chrome's translate offer off (its bubble otherwise sits over the page's
// corner on an Arabic page); the demo account's session comes from the saved storage state
const profile = fs.mkdtempSync("/tmp/faqieh-chrome-");
fs.mkdirSync(path.join(profile, "Default"), { recursive: true });
// (no intl.accept_languages: with it beside the translate keys YouTube's embed streamed nothing, 2026-12-09; the page's
// language comes from the context's locale and --lang)
fs.writeFileSync(path.join(profile, "Default", "Preferences"), JSON.stringify({ translate: { enabled: false }, translate_blocked_languages: ["ar", "en"] }));
const context = await chromium.launchPersistentContext(profile, {
  headless: false,
  locale: LANG,
  viewport: null,
  colorScheme: "light",
  args: ["--window-position=0,0", "--window-size=1440,900", `--force-device-scale-factor=${DPR}`, "--autoplay-policy=no-user-gesture-required", "--hide-scrollbars", "--disable-infobars", "--no-first-run", `--lang=${LANG}`, "--disable-blink-features=AutomationControlled"],
  // since 2026-12-09 YouTube's embed streams nothing to a browser that says it is automated (its SABR answers are
  // ~105-byte stubs, the player stays unstarted): drop the automation flag and navigator.webdriver
  ignoreDefaultArgs: ["--enable-automation"],
});
const state = SIGNED_IN ? JSON.parse(fs.readFileSync(AUTH, "utf8")) : { cookies: [], origins: [] };
if (SIGNED_IN) await context.addCookies(state.cookies);
await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
await context.addInitScript((origins) => {
  const o = origins.find((x) => x.origin === location.origin);
  if (o) for (const { name, value } of o.localStorage) localStorage.setItem(name, value);
  // the site's «ثبّت تطبيق فقيه» offer, snoozed as its «ليس الآن» does
  window.addEventListener("media-player:time-update", (e) => { window.__faqiehTime = e.detail?.currentTime ?? window.__faqiehTime; });
  try { localStorage.setItem("pwa-install-snoozed-until", String(Date.now() + 30 * 864e5)); } catch {}
}, state.origins ?? []);
const browser = { close: () => context.close() };
const page = context.pages()[0] ?? (await context.newPage());
// the whole screen is the page: no tabs, no address bar (kiosk mode alone keeps Chrome's bars here)
{
  const cdp = await context.newCDPSession(page);
  const { windowId } = await cdp.send("Browser.getWindowForTarget");
  await cdp.send("Browser.setWindowBounds", { windowId, bounds: { windowState: "fullscreen" } });
  await new Promise((r) => setTimeout(r, 1500));
}

/** A mouse move to the middle of `loc` over `ms`, written as a step, then a click (the film draws the pointer). */
const click = async (name, loc, { hold = 1500, move = 700, away = null } = {}) => {
  await loc.waitFor({ state: "visible", timeout: 20_000 });
  const b = await loc.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: Math.max(2, Math.round(move / 16)) });
  await mark(name, loc);
  await loc.click();
  if (away) await page.mouse.move(away.x, away.y, { steps: 20 });
  await wait(hold);
};

/** Types `text` a letter at a time (each written as "<name>-k<i>", so the film puts a key sound on its frame). */
const typeSlowly = async (name, loc, text, gap = 140) => {
  await mark(name, loc);
  let i = 0;
  for (const ch of text) {
    await mark(`${name}-k${i++}`, loc);
    await page.keyboard.type(ch);
    await wait(gap);
  }
  await mark(`${name}-done`, loc);
};

const takes = {
  // a check of the recording itself (frame rate, sharpness): the lesson page, its video played for a few seconds, study
  // mode (writes only the lesson's position, as any play does)
  async probe() {
    const id = process.env.F9_MEDIA ?? "316495", t0 = Number(process.env.F9_T0 ?? 100);
    await page.goto(`${BASE}/ar/media/${id}?t=${t0}&panel=transcript`);
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.addStyleTag({ content: "::-webkit-scrollbar{display:none} *{scrollbar-width:none}" });
    await wait(3000);
    await page.screenshot({ path: marksPath.replace(/-marks\.json$/, "-open.png") });
    await mark("open", page.locator("#player-video"));
    await click("play", page.locator("#player-video"), { hold: 6000, away: { x: 300, y: 560 } });
    await page.screenshot({ path: marksPath.replace(/-marks\.json$/, "-playing.png") });
    await click("study", page.locator("[data-media-study-entry]:visible").first(), { hold: 6000 });
    await page.screenshot({ path: marksPath.replace(/-marks\.json$/, "-study.png") });
    await click("pause", page.locator("#player-video"), { hold: 1500 });
    await mark("end");
  },
  // feature film 9 (computer → phone): the lesson watched, «ابدأ الدراسة», a note written on a line, played on a
  // little, paused (the position the phone resumes from)
  async f9() {
    const id = process.env.F9_MEDIA, t0 = Number(process.env.F9_T0), line = process.env.F9_LINE, note = process.env.F9_NOTE;
    const leave = Number(process.env.F9_LEAVE ?? 0);
    const player = page.locator("#player-video");
    // playing: the site's own clock moves (a slow start is waited out, up to 12 s: a second click on a video that is
    // about to play pauses it)
    const moving = async () => {
      const a = await page.evaluate(() => window.__faqiehTime ?? 0);
      for (let k = 0; k < 24; k++) {
        await wait(500);
        if ((await page.evaluate(() => window.__faqiehTime ?? 0)) > a + 0.5) return true;
      }
      return false;
    };
    // YouTube decides per player load whether to stream (2026-12-09: about half the loads of an automated browser got
    // only ~105-byte stubs and never started; clicking again did not help): the lesson is loaded afresh until it plays,
    // and only the attempt that played keeps its marks
    for (let attempt = 0; ; attempt++) {
      if (attempt === 6) throw new Error("the video does not play");
      marks.splice(0, marks.length);
      save();
      // studying from the start (the watching page shows the source's real comments under the player)
      await page.goto(`${BASE}/ar/media/${id}?t=${t0}&panel=transcript`);
      await page.waitForLoadState("networkidle").catch(() => {});
      await page.addStyleTag({ content: "::-webkit-scrollbar{display:none} *{scrollbar-width:none}" });
      // the player is the site's YouTube facade (its thumbnail and ▶) until clicked
      await wait(5500);
      await mark("open", player);
      await page.mouse.move(300, 560);
      await wait(1500);
      await click("play", player, { hold: 2500, away: { x: 300, y: 560 } });
      if (await moving()) break;
      await page.screenshot({ path: marksPath.replace(/-marks\.json$/, `-stuck${attempt}.png`) });
    }
    const seg = page.locator(`[data-transcript-target="segment"][data-start-time="${line}"]`);
    await seg.waitFor({ state: "attached", timeout: 30_000 });
    // the line comes up as the lesson reaches it; wait for it to be the playing one
    await page.waitForSelector(`[data-transcript-target="segment"][data-start-time="${line}"][aria-current="time"]`, { timeout: 120_000 });
    await mark("line-playing", seg);
    await wait(2500);
    await click("line", seg.locator("[data-transcript-segment-content]"), { hold: 1600 });
    await mark("toolbar", page.locator("#transcript-segment-actions-menu"));
    await click("note", page.locator('#transcript-segment-actions-menu [data-transcript-segment-menu-action="note"]'), { hold: 1800 });
    const editor = page.locator("#segment-note-modal textarea");
    await editor.waitFor({ state: "visible" });
    await mark("modal", page.locator("#segment-note-modal dialog > *").first());
    await click("editor", editor, { hold: 900, move: 500 });
    await typeSlowly("type-note", editor, note);
    await wait(1200);
    await click("save", page.locator('#segment-note-modal [type="submit"]'), { hold: 3000 });
    await mark("saved", seg);
    await wait(leave * 1000);
    // paused just before the next line (F9_PAUSE_AT, lesson seconds): where the phone picks the lesson up
    const pauseAt = Number(process.env.F9_PAUSE_AT ?? 0);
    if (pauseAt) await page.waitForFunction((at) => (window.__faqiehTime ?? 0) >= at, pauseAt, { timeout: 120_000, polling: 50 });
    await click("pause", player, { hold: 3000, move: 400 });
    await mark("end");
  },
  // feature film 12 (search results in a spreadsheet): the home page, the search opened from the navbar, the query
  // typed a letter at a time, the transcript hits, «تحميل النتائج» (the file downloads), then a link of the sheet
  // opened: the lesson's page at its minute (its player left on YouTube's thumbnail; the film draws the lesson's video)
  async f12() {
    const q = process.env.F12_QUERY ?? "يوصيني بالجار";
    const lesson = process.env.F12_LESSON ?? "/ar/media/445302?t=17";
    const hideBars = () => page.addStyleTag({ content: "::-webkit-scrollbar{display:none} *{scrollbar-width:none}" });
    await page.goto(`${BASE}/ar`);
    await page.waitForLoadState("networkidle").catch(() => {});
    await hideBars();
    await page.mouse.move(1150, 640);
    await wait(3000);
    await mark("open");
    await click("search", page.locator('button[data-controller="global-search-trigger"]:visible').first(), { hold: 1500, move: 800 });
    const input = page.locator('#global-search-overlay input[data-action*="global-search#search"]');
    await input.waitFor({ state: "visible" });
    await mark("overlay", page.locator("#global-search-overlay .global-search-topbar").first());
    await page.mouse.move(1150, 640, { steps: 20 });
    await wait(1200);
    await typeSlowly("type-q", input, q, 180);
    const exp = page.locator("#global-search-overlay a[href*='search/export']").first();
    await exp.waitFor({ state: "visible", timeout: 30_000 });
    await wait(3000);
    await mark("results", page.locator("#global-search-overlay .global-search-results-list").first());
    await click("export", exp, { hold: 3500, move: 900 });
    await mark("exported");
    // (the watching page shows the source's real viewer comments under the title once they load: never filmed, so
    // their block is left out, as the page is before they arrive)
    await page.addInitScript(() => {
      const s = document.createElement("style");
      s.textContent = "[data-media-comments]{display:none !important}";
      document.addEventListener("DOMContentLoaded", () => document.head.append(s));
    });
    await page.goto(`${BASE}${lesson}`);
    await page.waitForLoadState("networkidle").catch(() => {});
    await hideBars();
    await page.mouse.move(1150, 640);
    await wait(4500);
    await mark("lesson", page.locator("#player-video"));
    await wait(2000);
    await mark("end");
  },
  // MCP film: faqieh.com/mcp as a visitor sees it, the pointer going to the connection link and «نسخ» clicked
  // (FAQIEH_SIGNED_OUT=1, FAQIEH_LANG=ar|en)
  async mcp_page() {
    const hideBars = () => page.addStyleTag({ content: "::-webkit-scrollbar{display:none} *{scrollbar-width:none}" });
    await page.goto(`${BASE}/${LANG}/mcp`);
    await page.waitForLoadState("networkidle").catch(() => {});
    await hideBars();
    await page.mouse.move(LANG === "ar" ? 1100 : 340, 640);
    await wait(2500);
    const endpoint = page.locator("aside").filter({ has: page.locator('[data-controller="copy-to-clipboard"]') }).first();
    await mark("open", page.locator("main").first());
    await wait(1500);
    await mark("endpoint", endpoint);
    await wait(800);
    await click("copy", endpoint.locator('button[data-controller="copy-to-clipboard"]'), { hold: 2600, move: 900 });
    await mark("end");
  },
  // MCP film: the lesson the assistant's answer links to (MCP_LESSON, e.g. /ar/media/573379?t=4.35), as a visitor
  // opens it; YouTube's player stays on its thumbnail (the film draws the lesson's own video into it)
  async mcp_lesson() {
    await page.addInitScript(() => {
      const s = document.createElement("style");
      s.textContent = "[data-media-comments]{display:none !important}";
      document.addEventListener("DOMContentLoaded", () => document.head.append(s));
    });
    await page.goto(`${BASE}${process.env.MCP_LESSON}`);
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.addStyleTag({ content: "::-webkit-scrollbar{display:none} *{scrollbar-width:none}" });
    await page.mouse.move(LANG === "ar" ? 1150 : 300, 640);
    await wait(4500);
    await mark("lesson", page.locator("#player-video"));
    await page.screenshot({ path: marksPath.replace(/-marks\.json$/, "-lesson.png") });
    await wait(3000);
    await mark("end");
  },
};

try {
  // a take may carry a suffix (mcp_page-ar runs mcp_page)
  const run = takes[take] ?? takes[take.split("-")[0]];
  if (!run) throw new Error(`no take ${take}`);
  await run();
} finally {
  save();
  await wait(500);
  await browser.close();
  fs.rmSync(profile, { recursive: true, force: true });
}
