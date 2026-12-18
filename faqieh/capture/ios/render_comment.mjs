// Renders a media page's phone comment preview in WebKit, as the iOS app's WebView draws it (402 CSS px, @3x, the
// app's user agent): once as published and once rewritten for the film (src/parts/comments.ts, COMMENTS[0]).
// capture/ios/patch_comments.py finds the first in the simulator capture and puts the second in its place.
//
//   node capture/ios/render_comment.mjs /ar/media/52633
//   node capture/ios/render_comment.mjs /ar/media/352762 -m     # saved as ios-comment-{before,after}-m.png (the مشايخ film)
import path from "node:path";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RAW = path.join(HERE, "..", "raw");
const AUTH = path.join(HERE, "..", ".auth", "state.json");
const mediaPath = process.argv[2] ?? "/ar/media/52633";
// the page's language: an English page's previews are saved as ios-comment-{before,after}-en.png
const lang = mediaPath.split("/")[1];
const sfx = (lang === "ar" ? "" : `-${lang}`) + (process.argv[3] ?? "");
const COMMENT = { author: "@abu_abdullah", text: "جزاكم الله خيرًا، شرح واضح ومرتّب، نفع الله به." };

// (the pinned webkit-2370 is not installed here: WEBKIT_PATH, e.g. ~/.cache/ms-playwright/webkit-2388/pw_run.sh)
const browser = await webkit.launch(process.env.WEBKIT_PATH ? { executablePath: process.env.WEBKIT_PATH } : {});
try {
  const context = await browser.newContext({
    storageState: AUTH,
    locale: lang,
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Faqieh iOS; Hotwire Native iOS; Turbo Native iOS;",
  });
  const page = await context.newPage();
  await page.goto("https://faqieh.com" + mediaPath, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const preview = page.locator("[data-media-comments-preview]");
  await preview.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await preview.screenshot({ path: path.join(RAW, `ios-comment-before${sfx}.png`) });
  await page.evaluate((c) => {
    const p = document.querySelector("[data-media-comments-preview]");
    const author = [...p.querySelectorAll("span")].find((s) => s.children.length === 0 && s.textContent.trim().startsWith("@"));
    if (author) author.textContent = c.author;
    const text = p.querySelector(".line-clamp-1");
    if (text) text.textContent = c.text;
  }, COMMENT);
  await page.waitForTimeout(300);
  await preview.screenshot({ path: path.join(RAW, `ios-comment-after${sfx}.png`) });
  console.log("rendered", mediaPath);
} finally {
  await browser.close();
}
