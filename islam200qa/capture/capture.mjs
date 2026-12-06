// Records the live app (islam200qa.ieasybooks.com, the apps' own Expo code) as an iPhone 16 Pro lays it out
// (393 × 852 pt, safe areas 59 / 34), into src/data/shots/<state>.json (see dom.js), plus a PNG of each.
// The lesson's question and answer are also recorded word by word (src/data/shots/<state>.words.json), so the
// film can move each word from where the 2022 app set it to where the new app sets it.
// Media (posters) come from the media host, which answers the website only: they are saved under public/media.
// usage: node capture/capture.mjs [state…]
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const OUT = path.join(ROOT, "src/data/shots");
const PNG = path.join(ROOT, "capture/png");
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(PNG, { recursive: true });
const DOM = fs.readFileSync(path.join(ROOT, "capture/dom.js"), "utf8");
const SITE = "https://islam200qa.ieasybooks.com";
const MEDIA = "https://islam200qa-media.ieasybooks.com/";
const states = process.argv.slice(2);
const want = (s) => !states.length || states.includes(s);

const browser = await chromium.launch({ channel: "chrome" });

// `seed`: what the app remembers on the device (lib/state.ts, localStorage "islam200qa.v1"), set before it loads
// `fit`: on the website a text field keeps its natural width in a row (the search field is 317 pt wide, so the
// search page is wider than a phone and the browser zooms out); in the apps it takes the room it is given
const open = async (url, scheme, seed, fit) => {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: "ar", colorScheme: scheme });
  if (fit) await ctx.addInitScript(() => document.addEventListener("DOMContentLoaded", () => {
    const st = document.createElement("style");
    st.textContent = "input { min-width: 0 !important; }";
    document.head.append(st);
  }));
  if (seed) await ctx.addInitScript((v) => localStorage.setItem("islam200qa.v1", v), JSON.stringify(seed));
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 59, bottom: 34, left: 0, right: 0 } });
  await page.goto(SITE + url, { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  return { ctx, page };
};

// the media the screen shows, saved locally (public/media/<id>/<file>) and pointed at from the recording
const localMedia = async (ctx, json) => {
  const urls = [...new Set(json.match(new RegExp(MEDIA.replace(/[.]/g, "\\.") + "[^\"')\\\\]+", "g")) ?? [])];
  for (const u of urls) {
    const rel = u.slice(MEDIA.length);
    const file = path.join(ROOT, "public/media", rel);
    if (!fs.existsSync(file)) {
      const res = await ctx.request.get(u, { headers: { Referer: SITE + "/" } });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, await res.body());
    }
  }
  return json.split(MEDIA).join("media/");
};

// every word of the question and the answer, with its box and the face that sets it
const WORDS = (q) => {
  const pick = (pred) => [...document.querySelectorAll("body *")].find(pred);
  const qEl = pick((d) => d.textContent.trim() === q.title && d.getBoundingClientRect().width > 0 && ![...d.children].some((c) => c.textContent.trim() === q.title));
  // the innermost element holding the answer's opening words
  const aEls = [...document.querySelectorAll("div")].filter((d) => d.textContent.includes(q.answer) && ![...d.children].some((c) => c.textContent.includes(q.answer)));
  const words = (el, part) => {
    const out = [];
    const s = getComputedStyle(el);
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent;
      for (const m of t.matchAll(/\S+/g)) {
        range.setStart(n, m.index);
        range.setEnd(n, m.index + m[0].length);
        const r = range.getClientRects()[0];
        if (!r) continue;
        const ps = getComputedStyle(n.parentElement);
        out.push({ part, text: m[0], x: r.left, y: r.top, w: r.width, h: r.height, font: ps.fontFamily, size: parseFloat(ps.fontSize), color: ps.color, lh: parseFloat(ps.lineHeight) || null });
      }
    }
    return { words: out, box: (() => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, font: s.fontFamily, size: parseFloat(s.fontSize), lh: parseFloat(s.lineHeight) }; })() };
  };
  const qw = qEl ? words(qEl, "q") : null;
  const aw = aEls.map((e) => words(e, "a"));
  return { q: qw, a: aw };
};

// the apps' download button (the website has none), between Save and Share as ActionBar puts it: a copy of
// Save with the apps' "dl" icon (components/icons.ts)
const addDownload = (page) =>
  page.evaluate(() => {
    const save = document.querySelector('[aria-label="حفظ"], [aria-label="إزالة من المحفوظات"]');
    if (!save || document.querySelector('[aria-label="تنزيل"]')) return;
    const dl = save.cloneNode(true);
    dl.setAttribute("aria-label", "تنزيل");
    dl.querySelector("svg").innerHTML = '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" fill="none" stroke="currentColor"></path>';
    // in Share's colour: a saved lesson's Save is in the accent
    const share = document.querySelector('[aria-label="مشاركة"] svg');
    if (share) dl.querySelector("svg").style.color = share.style.color;
    save.after(dl);
  });

const dump = async (ctx, page, name, q) => {
  await addDownload(page);
  await page.waitForTimeout(450);
  const shot = await page.evaluate(DOM);
  fs.writeFileSync(path.join(OUT, `${name}.json`), await localMedia(ctx, JSON.stringify(shot)));
  if (q) fs.writeFileSync(path.join(OUT, `${name}.words.json`), JSON.stringify(await page.evaluate(WORDS, q), null, 0));
  await page.screenshot({ path: path.join(PNG, `${name}.png`) });
  console.log(`${name}: ${(JSON.stringify(shot).length / 1024).toFixed(0)} KB`);
};

const QUERY = process.env.QUERY ?? "التوحيد";
const Q1 = {
  title: "ما أول ما يجب على العباد؟",
  answer: "معرفة الأمر الذي خلقهم الله له",
};

for (const [name, scheme] of [["lesson-day", "light"], ["lesson-night", "dark"]]) {
  if (!want(name)) continue;
  const { ctx, page } = await open("/1", scheme);
  await dump(ctx, page, name, Q1);
  await ctx.close();
}
for (const [name, url, scheme] of [["home-night", "/", "dark"], ["home-day", "/", "light"]]) {
  if (!want(name)) continue;
  const { ctx, page } = await open(url, scheme);
  await dump(ctx, page, name);
  await ctx.close();
}
// the tour, at night: Q1 saved; the search for a word, empty and answered; home, part-way through the book
const DONE = Object.fromEntries(["intro", ...Array.from({ length: 13 }, (_, i) => String(i + 1))].map((id) => [id, true]));
const TOUR = [
  ["lesson-night-saved", "/1", { saved: ["1"] }],
  ["search-night-empty", "/search", null],
  ["search-night", "/search", null, QUERY],
  ["home-night-continue", "/", { done: DONE, last: "14", pos: { 14: 48 }, saved: ["1"] }],
];
for (const [name, url, seed, query] of TOUR) {
  if (!want(name)) continue;
  const { ctx, page } = await open(url, "dark", seed, url === "/search");
  if (query) {
    await page.fill("input", query);
    await page.waitForTimeout(1500);
  }
  await dump(ctx, page, name, name.startsWith("lesson") ? Q1 : undefined);
  await ctx.close();
}
await browser.close();
