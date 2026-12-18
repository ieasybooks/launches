// Read-only look at live pages as the demo account: screenshots of the states the films show.
//   node capture/look.mjs <out dir> <name>=<path>[@<w>x<h>] ...
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const AUTH = path.join(HERE, ".auth", "state.json");
const BASE = process.env.FAQIEH_BASE_URL ?? "https://faqieh.com";
const [out, ...shots] = process.argv.slice(2);
const browser = await chromium.launch();
for (const s of shots) {
  const [name, rest] = s.split(/=(.*)/s);
  const [p, size] = rest.split("@");
  const [w, h] = (size ?? "1440x900").split("x").map(Number);
  const context = await browser.newContext({ storageState: AUTH, locale: "ar", viewport: { width: w, height: h }, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(BASE + p, { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: "html{scrollbar-width:none}" });
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  const signed = await page.evaluate(() => !!document.querySelector('a[href$="/sign_out"], form[action$="/sign_out"], [data-signed-in], button[aria-label*="الحساب"]'));
  console.log(name, page.url(), signed ? "signed-in?" : "");
  await context.close();
}
await browser.close();
