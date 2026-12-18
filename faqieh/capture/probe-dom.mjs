// scratch: dump the outline of the new media page's parts (read-only)
import { chromium } from "playwright";
const browser = await chromium.launch();
const context = await browser.newContext({ storageState: "capture/.auth/state.json", locale: "ar", viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const page = await context.newPage();
await page.goto("https://faqieh.com/ar/media/199044", { waitUntil: "domcontentloaded" });
await page.waitForLoadState("networkidle").catch(() => {});
await page.waitForTimeout(1500);
const outline = (sel, depth = 3) => page.evaluate(([sel, depth]) => {
  const el = document.querySelector(sel);
  if (!el) return `${sel}: none`;
  const walk = (e, d) => {
    const attrs = [...e.attributes].filter((a) => /^(id|class|data-|aria-|role|href|type)/.test(a.name)).map((a) => `${a.name}="${a.value.slice(0, 90)}"`).join(" ");
    const r = e.getBoundingClientRect();
    const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data.trim()).join(" ").slice(0, 60);
    let s = `${"  ".repeat(depth - d)}<${e.tagName.toLowerCase()} ${attrs}> [${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}] ${own}\n`;
    if (d > 0) for (const c of e.children) s += walk(c, d - 1);
    return s;
  };
  return walk(el, depth);
}, [sel, depth]);
for (const [sel, d] of JSON.parse(process.argv[2])) console.log(await outline(sel, d));
const step = process.argv[3];
if (step) {
  await page.evaluate(step);
  await page.waitForTimeout(2500);
  for (const [sel, d] of JSON.parse(process.argv[4] ?? "[]")) console.log(await outline(sel, d));
}
await browser.close();
