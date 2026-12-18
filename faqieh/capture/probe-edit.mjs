// scratch (read-only: opens the note's editor and closes it unsaved)
import { chromium } from "playwright";
const browser = await chromium.launch();
const context = await browser.newContext({ storageState: "capture/.auth/state.json", locale: "ar", viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
await page.goto("https://faqieh.com/ar/media/352762?panel=transcript", { waitUntil: "domcontentloaded" });
await page.waitForLoadState("networkidle").catch(() => {});
await page.click("#media-tool-tab-notes");
const card = page.locator('#panel-notes [data-controller~="note-card"]').first();
await card.waitFor({ timeout: 20000 });
console.log("edit action:", await card.locator('button[aria-label="تعديل الملاحظة"]').getAttribute("data-action"));
await card.locator('button[aria-label="تعديل الملاحظة"]').click();
await page.waitForTimeout(1500);
console.log(await page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  return [...document.querySelectorAll("textarea, [contenteditable=true], button[type=submit]")].filter(vis).map((e) => `${e.tagName} ${e.id} ${e.name ?? ""} ${(e.closest("form")?.action ?? "").slice(-60)} ${(e.closest("dialog")?.id ?? "")} | ${(e.value ?? e.textContent).slice(0, 60)}`).join("\n");
}));
await page.screenshot({ path: "/tmp/mlook/edit.png" });
await browser.close();
