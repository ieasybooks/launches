import { chromium } from "playwright";
const browser = await chromium.launch();
const context = await browser.newContext({ storageState: "capture/.auth/state.json", locale: "ar", viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const page = await context.newPage();
await page.goto("https://faqieh.com/ar/media/352762?panel=transcript", { waitUntil: "domcontentloaded" });
await page.waitForLoadState("networkidle").catch(() => {});
await page.waitForTimeout(1500);
console.log(JSON.stringify(await page.evaluate(() => {
  const q = (s) => document.querySelectorAll(s).length;
  const seg = [...document.querySelectorAll('[data-transcript-target="segment"]')].find((e) => Math.abs(Number(e.dataset.startTime) - 147.15) < 0.6);
  return {
    trigger: q('[id^="segment-actions-trigger-"]'), addNote: q('#transcript-segment-actions-menu [data-action*="addNote"]'),
    noteAction: q('[data-transcript-segment-menu-action="note"]'), bookmarkLabel: q('[data-transcript-segment-menu-target="bookmarkLabel"]'),
    oldToggle: q('[data-action="click->watched-progress#manualToggle"]'), watchedAction: q("[data-media-watched-action]"),
    watchedAttrs: [...(document.querySelector("[data-media-watched-action]")?.attributes ?? [])].map((a) => `${a.name}=${a.value}`).join(" | "),
    initial: q("[data-watched-progress-initial-progress-value]"), progressUrl: q("[data-media-player-progress-url-value]"),
    line: seg ? { id: seg.id, start: seg.dataset.startTime, text: seg.textContent.trim().slice(0, 80), current: seg.getAttribute("aria-current") } : null,
    search: q('[data-transcript-target="searchInput"]'), studyLink: q('nav a[href$="/study"]'), comments: q("[data-media-comments-desktop]"),
    sourceSwitch: [...document.querySelectorAll('[data-action*="media-player#switchSource"]')].map((e) => e.textContent.trim()),
    tabs: [...document.querySelectorAll('[id^="media-tool-tab-"]')].map((e) => e.id + ":" + e.getAttribute("aria-label")),
    toolContent: q("[data-media-tool-content]"),
  };
}), null, 1));
await browser.close();
