// Shot list for capture.mjs. Paths are on faqieh.com; every shot is signed in as the demo account
// unless `signedOut` is set.

export const VIEWPORTS = {
  // 1440×900 CSS px at 3× = 4320×2700 px, sharp through a 2× zoom in a 4K-safe 1080p frame.
  desktop: { viewport: { width: 1440, height: 900 }, scale: 3 },
  // iPhone 16 Pro logical size at 3×.
  mobile: { viewport: { width: 402, height: 874 }, scale: 3, mobile: true },
};

const HERO_QUERY = "بر الوالدين بعد موتهما";

export const SHOTS = [
  { id: "home-desktop", viewport: "desktop", path: "/ar" },
  {
    // The search page is client-driven (/search needs a tab and is fetched by the page itself).
    id: "search-desktop",
    viewport: "desktop",
    path: "/ar/search/page",
    waitFor: "#search-page input",
    prepare: async (page) => {
      await page.fill("#search-page input", HERO_QUERY);
      await page.keyboard.press("Enter");
    },
    preparedWaitFor: '#search-page a[href*="/media/"]',
    measure: { input: "#search-page input", hit: ['#search-page a[href*="/media/149745"]', "47:48"], firstHit: '#search-page a[href*="/media/"]' },
  },
  { id: "media-desktop", viewport: "desktop", path: "/ar/media/149745?t=2868" },
  { id: "search-empty-desktop", viewport: "desktop", path: "/ar/search/page", waitFor: "#search-page input", measure: { input: "#search-page input" } },
  {
    // The transcript follows the player's media-player:time-update events; sending one highlights the
    // 47:48 line («باب بر الوالدين بعد موتهما…») and centres it in the panel, as playback would.
    id: "media-4748-desktop",
    viewport: "desktop",
    path: "/ar/media/149745",
    waitFor: '[data-transcript-target="segment"]',
    prepare: async (page) => {
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("media-player:time-update", { detail: { currentTime: 2869 } })));
      await page.waitForSelector('[data-transcript-target="segment"].bg-muted');
      await page.evaluate(() => {
        const active = document.querySelector('[data-transcript-target="segment"].bg-muted');
        const box = document.querySelector('[data-transcript-target="segmentsContainer"]');
        box.scrollTop += active.getBoundingClientRect().top - box.getBoundingClientRect().top - 12;
      });
    },
    preparedWaitFor: '[data-transcript-target="segment"].bg-muted',
    measure: {
      active: '[data-transcript-target="segment"].bg-muted',
      activeText: '[data-transcript-target="segment"].bg-muted [data-transcript-segment-content]',
      panel: '[data-controller~="transcript"]',
      player: "iframe[src*='youtube'], [data-media-player-target='container']",
      comments: "#comments, [id*='comments']",
    },
  },
  // The demo account's note and bookmark on the 47:48 line (made by capture/setup_demo.mjs).
  ...["notes", "bookmarks", "notebook", "audio-clip"].map((tab) => ({
    id: `media-${tab}-desktop`,
    viewport: "desktop",
    path: "/ar/media/149745",
    waitFor: `[data-tabs-id="${tab}"]`,
    prepare: async (page) => {
      await page.click(`[data-tabs-id="${tab}"]`);
      await page.waitForTimeout(2500);
    },
  })),
  { id: "home-mobile", viewport: "mobile", path: "/ar" },
  { id: "media-mobile", viewport: "mobile", path: "/ar/media/149745?t=2868" },
];
