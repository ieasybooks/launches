// scratch: boxes of visible elements matching selectors (read-only). argv: path, JSON [[label, selector]], optional JS to run first
import { chromium } from "playwright";
const [p, sels, js, w, h] = process.argv.slice(2);
const browser = await chromium.launch();
const context = await browser.newContext({ storageState: "capture/.auth/state.json", locale: "ar", viewport: { width: Number(w ?? 1440), height: Number(h ?? 900) }, reducedMotion: "reduce" });
const page = await context.newPage();
await page.goto("https://faqieh.com" + p, { waitUntil: "domcontentloaded" });
await page.waitForLoadState("networkidle").catch(() => {});
await page.waitForTimeout(1500);
await page.addStyleTag({ content: "html{scrollbar-width:none}" });
if (js) { await page.evaluate(js); await page.waitForTimeout(2500); }
const out = await page.evaluate((sels) => sels.map(([label, sel]) => {
  const els = [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  return `${label} (${sel}): ${els.length} visible\n` + els.slice(0, 6).map((e) => { const r = e.getBoundingClientRect(); const a = [...e.attributes].filter((x) => /^(id|data-|aria-|role)/.test(x.name)).map((x) => `${x.name}=${x.value.slice(0, 50)}`).join(" "); return `   [${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}] <${e.tagName.toLowerCase()} ${a}> "${(e.innerText || "").replace(/\s+/g, " ").slice(0, 70)}"`; }).join("\n");
}).join("\n"), JSON.parse(sels));
console.log(out);
if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
await browser.close();
