// scratch (read-only): the hrefs a live search's result rows link to
import { chromium } from "playwright";
const browser = await chromium.launch();
const context = await browser.newContext({ storageState: "capture/.auth/state.json", locale: "ar", viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
await page.goto("https://faqieh.com/ar/search/page", { waitUntil: "domcontentloaded" });
await page.fill("#search-page input", process.argv[2]);
await page.keyboard.press("Enter");
await page.waitForSelector("#search-page article.global-search-result-row", { timeout: 30000 });
await page.waitForTimeout(1500);
console.log((await page.$$eval("#search-page article.global-search-result-row", (rows) => rows.slice(0, 5).map((r) => [...new Set([...r.querySelectorAll("a[href*='/media/']")].map((a) => a.getAttribute("href")))].join(" ") + " | " + r.textContent.replace(/\s+/g, " ").trim().slice(0, 70)))).join("\n"));
await browser.close();
