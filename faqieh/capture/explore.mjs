// Scratch: screenshots of faqieh.com as the iOS app's web view draws it (402×874 pt, @3x, the app's user agent),
// signed in as the demo account, to plan the feature films' phone shots. Read-only: it never submits anything.
//
//   node capture/explore.mjs <out dir> <step> [...]
// Steps: "goto:<path>", "fill:<selector>=><text>", "type:<selector>=><text>", "click:<selector>", "tap-text:<text>",
// "wait:<ms>", "shot:<name>", "full:<name>" (whole page), "dump:<selector>" (outer HTML of the first match, trimmed).
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AUTH = path.join(HERE, ".auth", "state.json");
const UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 " +
  "Faqieh iOS; FaqiehAdminBrowser/1; Hotwire Native iOS; Turbo Native iOS; " +
  "bridge-components: [app google-auth apple-auth share download audio-clip notifications]";

const [out, ...steps] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({
  storageState: AUTH, locale: "ar", colorScheme: "light", userAgent: UA,
  viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
});
const page = await context.newPage();
for (const step of steps) {
  const i = step.indexOf(":");
  const [verb, arg] = [step.slice(0, i), step.slice(i + 1)];
  if (verb === "goto") {
    await page.goto("https://faqieh.com" + arg, { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {});
  } else if (verb === "fill" || verb === "type") {
    const j = arg.lastIndexOf("=>");
    const [sel, text] = [arg.slice(0, j), arg.slice(j + 2)];
    if (verb === "fill") await page.fill(sel, text);
    else await page.locator(sel).first().pressSequentially(text, { delay: 60 });
  } else if (verb === "click") await page.locator(arg).first().click();
  else if (verb === "tap-text") await page.getByText(arg, { exact: false }).first().click();
  else if (verb === "wait") await page.waitForTimeout(Number(arg));
  else if (verb === "shot") await page.screenshot({ path: path.join(out, `${arg}.png`) });
  else if (verb === "full") await page.screenshot({ path: path.join(out, `${arg}.png`), fullPage: true });
  else if (verb === "dump") console.log((await page.locator(arg).first().evaluate((e) => e.outerHTML)).slice(0, 4000));
  else throw new Error(`unknown step ${step}`);
}
await browser.close();
