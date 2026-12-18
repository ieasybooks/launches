// The tutorial's takes, v3 (data/tut3/make_scripts.py; owner's 12-13 review of v2): faqieh.com in a real Chrome window
// (tab strip and address bar on screen) filling a 1536 × 864 laptop screen at TUT_DPR (2: a 3072 × 1728 recording,
// capture/tut/record.sh).
//
// Each take is paced by its narration: `say(id)` starts a line (a mark the film puts the line's sound on), and the
// actions inside it land on the words that name them (`at(id, arabic, english)`: the word's time in the line's own
// sound, src/data/vo-tut3-<chapter>-<lang>.json). The film plays the take at its own speed, cutting only dead waits.
// Every pointer movement is logged (the film draws the pointer along the same path); the lesson's clock is logged
// while a lesson is open (the film plays the lesson's own sound in step with its picture).
//
// v3 (owner 12-13: "a lot of blur transitions", "how the user will go back in the normal case?"): a day is a few long
// continuous takes, no dissolves. The visitor's take ("day1") ends by clicking «ملاحظة» (a link to the sign-in page);
// the account's take ("account") starts in a fresh browser, does the same off camera, and the film cuts from one to the
// other exactly where the browser replaces the page (marks "seam-out" / "seam-in"). The email is confirmed in the
// browser: Chrome's own "+" and address bar (real X input, capture/tut/xin.py) open a webmail on mail.example.net (the
// example account's domain, served locally: capture/tut/mail/), whose button opens the live confirmation link.
// Chrome draws on the GPU (TUT_GPU, default on: the site's watch/study morph had 4 frames in software, owner 12-13
// "flickering"); capture/tut/grab.py v4 records each of its frames once.
//
//   DISPLAY=:N node capture/tut/tut.mjs <take> <marks.json>
//   TUT_LANG=ar|en   TUT_PROFILE=<dir> (an account's own profile; a visitor's takes use a fresh one)
//   TUT_ACCOUNTS=<json> (the film accounts: name, email, password; never printed)
//   TUT_CONFIRM_FILE=<file> ("<lang> <email> <id> <confirmed> <url>" lines: the account take waits for a fresh one)
//   TUT_MAIL_PORT, TUT_MAIL_SPKI (the webmail's local port and its certificate's key hash)
//   TUT_TZ=<zone> (the browser's time zone: day2)   TUT_SHORT=<id> (the short the Shorts part starts from)
//   TUT_HEADLESS=1   a dry run here: no screen, a screenshot at every mark (<marks>-shots/)
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const BASE = "https://faqieh.com";
const env = (k, d) => process.env[k] ?? d;
const LANG = env("TUT_LANG", "ar");
const AR = LANG === "ar";
const W = Number(env("TUT_W", 1536));
const H = Number(env("TUT_H", 864));
const DPR = Number(env("TUT_DPR", 2));
const HEADLESS = env("TUT_HEADLESS", "0") === "1";
const [take, marksPath] = process.argv.slice(2);
if (!take || !marksPath) throw new Error("usage: tut.mjs <take> <marks.json>");
const L = `/${LANG}`;
const T = (ar, en) => (AR ? ar : en);

// the lesson: منصور الغامدي, «الصلاة الخاشعة || برنامج وتزودوا || الحلقة 2» (media 656740): the question's answer at
// 34:11 (2051.0), the transcript search's line at 25:37 (1537.3); the series 15773, its next episode 656744
const LESSON = 656740;
const NEXT = 656744;
const LIST = 15773;
const Q = "كيف أخشع في صلاتي";
const HIT = "2051.0";
const NOTE = {
  ar: "من أسباب الخشوع: أن تستحضر أنك تقف بين يدي الله؛ فالصلاة صلة بينك وبينه.",
  en: "Focus in prayer: remember you stand before Allah; prayer is a connection with Him.",
};
const BOOK = {
  ar: ["الخشوع في الصلاة", "استحضار عظمة الله؛ فالصلاة صلة به.", "تدبّر الآيات والتفاعل معها.", "الاقتداء بالنبي ﷺ في صلاته."],
  en: ["Focus in prayer", "Remember Allah's greatness: prayer is a connection with Him.", "Reflect on the verses and respond to them.", "Pray as the Prophet ﷺ prayed."],
};

// ---------------------------------------------------------------------------------------------------------------------
// the narration's timings

const CHAPTERS = { prep: [], fps: [], openhit: [], day1: ["c00", "c01", "c02", "c03"], lesson: ["c03", "c04", "c05"], account: ["c05", "c06", "c07", "c08"], people: ["c07", "c08"], day2: ["c09", "c10", "c11"] };
const takeName = take.replace(/-(ar|en)$/, "");
const VO = {};
// (TUT_VO_DIR: placeholder timings for a dry run before the narration exists, tmp/tut/fake_vo.py)
for (const ch of CHAPTERS[takeName] ?? []) Object.assign(VO, JSON.parse(fs.readFileSync(`${env("TUT_VO_DIR", "src/data")}/vo-tut3-${ch}-${LANG}.json`, "utf8")));
const MARKS = /[ً-ْٰـ]/;
/** Seconds into line `id` where `needle` (vowel marks ignored) starts. */
const cueOf = (id, needle) => {
  const c = VO[id];
  if (!c) throw new Error(`no line ${id}`);
  const chars = Array.from(c.chars);
  let plain = "";
  const map = [];
  chars.forEach((ch, i) => { if (!MARKS.test(ch)) { plain += ch; map.push(i); } });
  const k = plain.indexOf(needle.replace(new RegExp(MARKS.source, "g"), ""));
  if (k < 0) throw new Error(`${id}: "${needle}" not in «${plain}»`);
  return c.starts[map[k]];
};

const marks = [];
const trail = [];
const clock = [];
const shots = marksPath.replace(/\.json$/, "-shots");
if (HEADLESS) fs.mkdirSync(shots, { recursive: true });
let ORIGIN = { x: 0, y: 0 };
const save = () => fs.writeFileSync(marksPath, JSON.stringify({ take, lang: LANG, dpr: DPR, screen: [W, H], origin: ORIGIN, marks, trail, clock }));
const wait = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
// YouTube streams to an automated browser only on some page loads. A filmed take whose video stalls is not saved by
// clicking again and reloading on camera: it ends with code 75 and record.sh starts it again (same recording; the
// marks are the last attempt's). The off-camera prep take still clicks and reloads.
class Retake extends Error {}
const STRICT = takeName !== "prep" && (process.env.TUT_STRICT ?? "1") === "1";
const now = () => Date.now() / 1000;
// (TUT_FAST=1, a diagnostic run: no waiting for the narration)
const FAST = env("TUT_FAST", "0") === "1";
const until = async (t) => (FAST ? wait(300) : wait((t - now()) * 1000));
// (TUT_STOP=<mark>: a diagnostic run ends there)
const STOP = env("TUT_STOP", "");
// (TUT_SKIP=home,menu,points,tabs: a diagnostic run leaves those parts out)
const SKIP = new Set(env("TUT_SKIP", "").split(",").filter(Boolean));

// ---------------------------------------------------------------------------------------------------------------------
// the browser: a window, not full screen (its tab strip and address bar are part of the picture)

const profile = env("TUT_PROFILE", null) ?? fs.mkdtempSync("/tmp/faqieh-tut-");
// TUT_FRESH=1: the account's profile emptied first (the account take starts as a visitor, like the day1 take)
if (env("TUT_FRESH", "0") === "1") fs.rmSync(profile, { recursive: true, force: true });
fs.mkdirSync(path.join(profile, "Default"), { recursive: true });
// (no tabs restored from the profile's last session, no "restore pages?" bubble)
for (const f of ["Sessions", "Current Session", "Current Tabs", "Last Session", "Last Tabs"]) fs.rmSync(path.join(profile, "Default", f), { recursive: true, force: true });
// (no form history: Chrome offered the email typed at sign-up under the sign-in form's field; owner 12-12 "Bad")
for (const f of ["Web Data", "Web Data-journal"]) fs.rmSync(path.join(profile, "Default", f), { force: true });
// (no earlier downloads in Chrome's download bubble: a retake's bubble shows only its own files; no visited sites on
// the new tab page)
for (const f of ["History", "History-journal", "Top Sites", "Top Sites-journal", "Shortcuts", "Shortcuts-journal"]) fs.rmSync(path.join(profile, "Default", f), { force: true });
const prefsPath = path.join(profile, "Default", "Preferences");
const prefs = fs.existsSync(prefsPath) ? JSON.parse(fs.readFileSync(prefsPath, "utf8")) : {};
prefs.translate = { enabled: false };
prefs.translate_blocked_languages = ["ar", "en"];
prefs.download = { ...(prefs.download ?? {}), prompt_for_download: false, default_directory: "/tmp/faqieh-tut-downloads" };
prefs.credentials_enable_service = false;
prefs.autofill = { ...(prefs.autofill ?? {}), enabled: false, profile_enabled: false, credit_card_enabled: false };
prefs.profile = { ...(prefs.profile ?? {}), password_manager_enabled: false, password_manager_leak_detection: false, exit_type: "Normal", exited_cleanly: true };
prefs.session = { restore_on_startup: 5 };
prefs.browser = { ...(prefs.browser ?? {}), has_seen_welcome_page: true, check_default_browser: false };
// (the address bar typed into on camera suggests no searches; the new tab page shows no shortcuts)
prefs.search = { ...(prefs.search ?? {}), suggest_enabled: false };
prefs.ntp = { ...(prefs.ntp ?? {}), shortcust_visible: false, shortcuts_visible: false };
fs.writeFileSync(prefsPath, JSON.stringify(prefs));
const GPU = env("TUT_GPU", "1") === "1" && !HEADLESS;
const MAIL = env("TUT_MAIL_PORT", "") && env("TUT_MAIL_SPKI", "");
const context = await chromium.launchPersistentContext(profile, {
  headless: HEADLESS,
  locale: LANG,
  // Chrome's own menus in the film's language (on Linux its UI language comes from LANGUAGE, not --lang)
  // (LANG: a locale main-pc has; ar_SA.UTF-8 is not installed there, which left Chrome in the C locale, unable to name a
  // downloaded file in Arabic: it saved the lesson's transcript as «download»)
  env: { ...process.env, LANGUAGE: LANG, LANG: AR ? "C.UTF-8" : "en_US.UTF-8", LC_ALL: "" },
  // TUT_TZ: the history's «اليوم»/«أمس» come from the browser's own clock and zone (date_separator.js)
  timezoneId: env("TUT_TZ", "") || undefined,
  viewport: HEADLESS ? { width: W, height: H - 87 } : null,
  colorScheme: "light",
  acceptDownloads: true,
  args: [
    "--window-position=0,0", `--window-size=${W},${H}`, `--force-device-scale-factor=${DPR}`,
    // a video waits for a click on its own page (a lesson opened from search would otherwise start by itself, before the
    // narration asks for it)
    "--autoplay-policy=document-user-activation-required",
    "--hide-scrollbars", "--disable-infobars", "--no-first-run", "--no-default-browser-check", `--lang=${LANG}`,
    "--disable-blink-features=AutomationControlled", "--disable-features=Translate",
    // Chrome on the RTX 4070 (Vulkan), its frames read back into Xvfb: the site's View Transition morph (watching ⇄
    // studying) gets its frames; software rendering drew it in 4
    ...(GPU ? ["--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,DefaultANGLEVulkan,VulkanFromANGLE", "--disable-vulkan-surface", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"] : []),
    // the film's webmail: mail.example.net is this machine (its own certificate, accepted by its key's hash)
    ...(MAIL ? [`--host-resolver-rules=MAP mail.example.net:443 127.0.0.1:${env("TUT_MAIL_PORT")}`, `--ignore-certificate-errors-spki-list=${env("TUT_MAIL_SPKI")}`] : []),
    ...(env("TUT_UNCAPPED", "0") === "1" ? ["--disable-gpu-vsync", "--disable-frame-rate-limit"] : []),
  ],
  ignoreDefaultArgs: ["--enable-automation"],
});
await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
await context.addInitScript(() => {
  window.addEventListener("media-player:time-update", (e) => { window.__faqiehTime = e.detail?.currentTime ?? window.__faqiehTime; });
  try { localStorage.setItem("pwa-install-snoozed-until", String(Date.now() + 30 * 864e5)); } catch {}
  // no scrollbars; YouTube's viewer comments never filmed; the two scholars the films never show (13, 160) left out of
  // the speakers' lists (their cards: the grid closes up)
  const css = "::-webkit-scrollbar{display:none} *{scrollbar-width:none} [data-media-comments]{display:none !important}"
    + ' article:has(a[href$="/speakers/13"]), article:has(a[href$="/speakers/160"]){display:none !important}'
    + " [data-tut-hidden]{display:none !important}";
  const add = () => { const s = document.createElement("style"); s.textContent = css; document.head.append(s); };
  if (document.head) add(); else document.addEventListener("DOMContentLoaded", add);
  // a hidden card's wrappers that hold nothing else go too (else the grid or the row keeps an empty slot: owner 12-12)
  const hideSlots = () => {
    for (const a of document.querySelectorAll('article:has(a[href$="/speakers/13"]), article:has(a[href$="/speakers/160"])')) {
      let el = a;
      while (el.parentElement && el.parentElement !== document.body && el.parentElement.children.length === 1) el = el.parentElement;
      if (el !== a) el.setAttribute("data-tut-hidden", "");
    }
  };
  new MutationObserver(hideSlots).observe(document, { subtree: true, childList: true });
  // no native «title» tooltips under the pointer
  const strip = (root) => { for (const el of root.querySelectorAll?.("[title]") ?? []) el.removeAttribute("title"); if (root.removeAttribute && root.hasAttribute?.("title")) root.removeAttribute("title"); };
  new MutationObserver((ms) => { for (const m of ms) { if (m.type === "attributes") m.target.removeAttribute("title"); for (const n of m.addedNodes) if (n.nodeType === 1) strip(n); } })
    .observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["title"] });
});
// TUT_HOME=<dir> (owner 12-17, v4 review: "the thumbnails shown in the home page, they are not high quality"): the home
// page's rows as scouted and approved (tmp/tut/home-scout.mjs): block.html, the server's own rows block from that hour
// (the rows are drawn anew every hour), served in place of the live one, the rest of the page live; leave.json, the
// cards left out of the rows (weak pictures; any lesson of the two scholars the films never show, whoever its first
// speaker: a card links only its first, owner 12-17), their slots closed so the next cards move up.
const HOME_DIR = env("TUT_HOME", "");
if (HOME_DIR) {
  const block = fs.readFileSync(path.join(HOME_DIR, "block.html"), "utf8");
  const leave = JSON.parse(fs.readFileSync(path.join(HOME_DIR, "leave.json"), "utf8")).map(String);
  const splice = (html) => {
    const a = html.indexOf('<script type="application/ld+json"');
    const d = html.indexOf('<div class="flex flex-col gap-8 sm:gap-10">', a);
    let depth = 0;
    if (a >= 0 && d >= 0) for (const m of html.slice(d).matchAll(/<div\b|<\/div>/g)) {
      depth += m[0] === "</div>" ? -1 : 1;
      if (depth === 0) return html.slice(0, a) + block + html.slice(d + m.index + 6);
    }
    return null;
  };
  await context.route((u) => u.origin === BASE && /^\/(ar|en)\/?$/.test(u.pathname), async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    const resp = await route.fetch();
    const html = splice(await resp.text());
    if (html == null) { console.log("TUT_HOME: the rows block was not found; the live page is served"); return route.fulfill({ response: resp }); }
    const headers = Object.fromEntries(Object.entries(resp.headers()).filter(([k]) => !/^(content-encoding|content-length|transfer-encoding)$/i.test(k)));
    await route.fulfill({ status: resp.status(), headers, body: html });
  });
  await context.addInitScript((ids) => {
    const sel = ids.flatMap((id) => [`a[href$="/media/${id}"]`, `a[href*="start=${id}&"]`, `a[href$="start=${id}"]`]).join(",");
    const mark = () => {
      if (!/^\/(ar|en)\/?$/.test(location.pathname)) return;
      for (const a of document.querySelectorAll(sel)) {
        const art = a.closest("main article");
        if (!art || art.closest("#global-search-overlay")) continue;
        let el = art;
        while (el.parentElement && el.parentElement !== document.body && el.parentElement.children.length === 1) el = el.parentElement;
        el.setAttribute("data-tut-hidden", "");
      }
    };
    new MutationObserver(mark).observe(document, { subtree: true, childList: true });
  }, leave);
  console.log(`TUT_HOME: rows from ${HOME_DIR}, ${leave.length} cards left out`);
}
// TUT_SHORT_NEXT=<id> (owner 12-17, v5 review: "the second short is not appropriate"): the Shorts feed opened from the
// home row has this short second, the one the down arrow brings (the feed after the first is drawn at random on each
// visit); the rest of the feed as the site drew it.
const SHORT_NEXT = env("TUT_SHORT_NEXT", "");
if (SHORT_NEXT) {
  const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#39;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const ATTR = /data-shorts-items-value="([^"]*)"/;
  await context.route((u) => u.origin === BASE && /^\/(ar|en)\/shorts\/?$/.test(u.pathname) && u.searchParams.has("start"), async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    const resp = await route.fetch();
    const html = await resp.text();
    const lang = new URL(route.request().url()).pathname.split("/")[1];
    const other = await (await context.request.get(`${BASE}/${lang}/shorts?start=${SHORT_NEXT}`)).text();
    const m = html.match(ATTR);
    const n = other.match(ATTR);
    const items = m && JSON.parse(unesc(m[1]));
    const next = n && JSON.parse(unesc(n[1]))[0];
    if (!items || !next || String(next.id) !== SHORT_NEXT) {
      console.log("TUT_SHORT_NEXT: the feed was not found; the live page is served");
      return route.fulfill({ response: resp, body: html });
    }
    const rest = items.slice(1).filter((it) => String(it.id) !== SHORT_NEXT);
    const feed = [items[0], next, ...rest].slice(0, items.length);
    const headers = Object.fromEntries(Object.entries(resp.headers()).filter(([k]) => !/^(content-encoding|content-length|transfer-encoding)$/i.test(k)));
    await route.fulfill({ status: resp.status(), headers, body: html.replace(ATTR, () => `data-shorts-items-value="${esc(JSON.stringify(feed))}"`) });
    console.log(`TUT_SHORT_NEXT: ${next.id} second (${next.speaker?.name}: ${next.title})`);
  });
}
let page = context.pages()[0] ?? (await context.newPage());
// (TUT_NETLOG=1: YouTube's stream requests and their answers, for a stalled video)
if (env("TUT_NETLOG", "0") === "1") {
  context.on("response", (r) => { const u = r.url(); if (/googlevideo|videoplayback|youtubei\/v1\/player/.test(u)) console.log("net", r.status(), u.replace(/\?.*/, "").slice(0, 70)); });
  context.on("requestfailed", (r) => { const u = r.url(); if (/googlevideo|youtube/.test(u)) console.log("netfail", r.failure()?.errorText, u.replace(/\?.*/, "").slice(0, 70)); });
}
if (!HEADLESS) {
  // the window exactly over the screen (Xvfb has no window manager to place it)
  const cdp = await context.newCDPSession(page);
  const { windowId } = await cdp.send("Browser.getWindowForTarget");
  await cdp.send("Browser.setWindowBounds", { windowId, bounds: { left: 0, top: 0, width: W, height: H } });
  await wait(800);
}
// Chrome's own downloads, named as the site names them (the lesson's title, the search's file): Playwright's download
// handling saved each under a random id, and Chrome's download bubble showed that id (owner 12-12)
{
  fs.rmSync("/tmp/faqieh-tut-downloads", { recursive: true, force: true });
  fs.mkdirSync("/tmp/faqieh-tut-downloads", { recursive: true });
  const cdp = await context.newCDPSession(page);
  await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: "/tmp/faqieh-tut-downloads", eventsEnabled: false })
    .catch((e) => console.log("download behaviour:", e.message));
}

// real input on the X display (Chrome's own tab strip and address bar): capture/tut/xin.py, started when first needed
let xin = null;
const xinLines = [];
let xinWaiter = null;
const X = (cmd) => {
  if (!xin) {
    xin = spawn("uv", ["run", "-q", "--with", "python-xlib", "python", "capture/tut/xin.py"], { stdio: ["pipe", "pipe", "inherit"] });
    xin.stdout.on("data", (b) => { for (const l of b.toString().split("\n")) if (l) { xinLines.push(l); xinWaiter?.(); } });
  }
  return new Promise((r) => { const n = xinLines.length; xinWaiter = () => { if (xinLines.length > n) r(); }; xin.stdin.write(cmd + "\n"); });
};

// ---------------------------------------------------------------------------------------------------------------------
// marks, the pointer, typing, scrolling

let shot = 0;
const boxOf = async (loc) => {
  const b = await loc.boundingBox().catch(() => null);
  return b && { x: b.x, y: b.y, w: b.width, h: b.height };
};
class Stop extends Error {}
const mark = async (name, loc = null, extra = {}) => {
  marks.push({ name, t: now(), box: loc ? await boxOf(loc) : null, url: page.url(), ...extra });
  save();
  if (STOP && name === STOP) throw new Stop(name);
  if (HEADLESS) await page.screenshot({ path: path.join(shots, `${String(++shot).padStart(3, "0")}-${name.replace(/[:/]/g, "_")}.png`) }).catch(() => {});
};

// a seeded wobble, so a retake moves the same way
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

let pos = { x: AR ? 880 : W - 880, y: 430 };
const log = (x, y) => trail.push([Math.round(now() * 1000) / 1000, Math.round((x + ORIGIN.x) * 10) / 10, Math.round((y + ORIGIN.y) * 10) / 10]);
const travel = (x, y) => {
  const d = Math.hypot(x - pos.x, y - pos.y);
  return d < 2 ? 0 : Math.min(1.05, 0.3 + 0.12 * Math.log2(1 + d / 20));
};
/** The pointer to (x, y) as a hand moves a mouse: a slight arc, quick in the middle, settling at the end. `ui` moves it
 *  over the browser's own bar (above the page: y < 0), where only the film's drawn pointer goes. */
const glide = async (x, y, dur = travel(x, y), ui = false) => {
  const x0 = pos.x, y0 = pos.y;
  const d = Math.hypot(x - x0, y - y0);
  if (d < 2) return;
  const bow = (rnd() * 0.16 - 0.08) * d;
  const cx = (x0 + x) / 2 - ((y - y0) / d) * bow;
  const cy = (y0 + y) / 2 + ((x - x0) / d) * bow;
  const t0 = now();
  for (;;) {
    const u = Math.min(1, (now() - t0) / dur);
    const e = u * u * u * (10 - 15 * u + 6 * u * u);
    const px = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * cx + e * e * x;
    const py = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * cy + e * e * y;
    if (!ui && py >= 0) await page.mouse.move(px, py);
    log(px, py);
    if (u >= 1) break;
    await wait(14);
  }
  pos = { x, y };
};
const centre = (b, at) => {
  if (!b) throw new Error("the target has no box (gone from the page)");
  return { x: at ? b.x + at.x : b.x + b.width / 2, y: at ? b.y + at.y : b.y + b.height / 2 };
};
/** Waits until `loc` stops moving (an opening panel, an accordion settling: owner 12-13, the click on «تاريخ النشر»
 *  landed beside it while the section above it was still opening), up to 2 s. */
const steady = async (loc) => {
  let last = null;
  for (let k = 0; k < 40; k++) {
    const b = await loc.boundingBox().catch(() => null);
    if (b && last && Math.abs(b.x - last.x) < 0.5 && Math.abs(b.y - last.y) < 0.5 && Math.abs(b.height - last.height) < 0.5) return b;
    last = b;
    await wait(60);
  }
  return last;
};
/** A target cut off by the page's edge, or by its own scrolling panel's (the search overlay's list), is scrolled fully
 *  into view first, smoothly. */
const inView = async (loc) => {
  const need = await loc.evaluate((el) => {
    const r = el.getBoundingClientRect();
    let sc = el.parentElement;
    while (sc && sc !== document.body && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight + 1)) sc = sc.parentElement;
    const panel = sc && sc !== document.body;
    const c = panel ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    const top = Math.max(c.top, 0), bottom = Math.min(c.bottom, innerHeight);
    let dy = 0;
    if (r.bottom > bottom - 16) dy = r.bottom - (bottom - Math.min(96, (bottom - top - r.height) / 2));
    else if (r.top < top + 8) dy = r.top - (top + Math.min(96, (bottom - top - r.height) / 2));
    if (!dy) return null;
    if (panel) { if (!sc.id) sc.id = "tut-scroller-" + Math.random().toString(36).slice(2, 8); return { dy, sel: "#" + sc.id }; }
    return { dy, sel: "html" };
  }).catch(() => null);
  if (need) await scroll("into-view", need.dy, { sel: need.sel });
};
/** The pointer onto `loc` and a click, landing at time `t` (or now). The target is measured once it has stopped moving,
 *  and again on arrival (followed if it moved). */
const click = async (name, loc, { t = null, hold = 0, at = null } = {}) => {
  await loc.waitFor({ state: "visible", timeout: 20_000 });
  await inView(loc);
  let p = centre(await steady(loc), at);
  const dur = travel(p.x, p.y);
  if (t) await until(t - dur - 0.1);
  await glide(p.x, p.y, dur);
  const p2 = centre(await steady(loc), at);
  if (Math.hypot(p2.x - p.x, p2.y - p.y) > 3) { await glide(p2.x, p2.y, 0.25); p = p2; }
  await wait(90);
  await mark(name, loc, { x: p.x, y: p.y, click: true });
  await page.mouse.down();
  await wait(80);
  await page.mouse.up();
  await wait(hold * 1000);
};
/** The pointer onto `loc` (nothing pressed), arriving at time `t`. */
const point = async (name, loc, { t = null, hold = 0, at = null, still = false } = {}) => {
  await loc.waitFor({ state: "visible", timeout: 20_000 });
  // (`still`: nothing scrolled first: the side menu, whose scrolling left its tooltip behind, owner 12-12)
  if (!still) await inView(loc);
  const p = centre(await steady(loc), at);
  const dur = travel(p.x, p.y);
  if (t) await until(t - dur);
  await glide(p.x, p.y, dur);
  await mark(name, loc, { x: p.x, y: p.y });
  await wait(hold * 1000);
};
/** The pointer to a place on the browser's own bar (screen CSS px), arriving at time `t`. */
const pointUI = async (name, sx, sy, { t = null, hold = 0 } = {}) => {
  const x = sx - ORIGIN.x, y = sy - ORIGIN.y;
  // (the page's own pointer is left where it was: parked at the page's top edge, over the logo, it kept YouTube from
  // ever streaming the lesson opened later in the take, 12-13 bisect)
  if (env("TUT_UI_PARK", "0") === "1") await page.mouse.move(Math.max(2, Math.min(W - 2, x)), 1);
  const dur = travel(x, y);
  if (t) await until(t - dur);
  await glide(x, y, dur, true);
  await mark(name, null, { x, y, ui: true });
  await wait(hold * 1000);
};
/** A click on the browser's own bar (screen CSS px): the drawn pointer there, a real click (X input); the real pointer
 *  then parked at the window's bottom corner, over nothing. */
const clickUI = async (name, sx, sy, { t = null } = {}) => {
  await pointUI(`${name}-p`, sx, sy, { t });
  await wait(90);
  await mark(name, null, { x: sx - ORIGIN.x, y: sy - ORIGIN.y, ui: true, click: true });
  await X(`click ${Math.round(sx * DPR)} ${Math.round(sy * DPR)}`);
  await X(`move ${AR ? 6 : W * DPR - 6} ${H * DPR - 6}`);
};
/** Types `text` into the browser's own address bar (X input), a letter at a time; each letter a mark (a key sound). */
const typeUI = async (name, text, { gap = 0.12 } = {}) => {
  await mark(name);
  let i = 0;
  for (const ch of text) {
    await mark(`${name}-k${i++}`);
    await X(`type ${ch}`);
    await wait(gap * 1000 * (0.65 + rnd() * 0.7));
  }
  await mark(`${name}-done`);
};
/** Types `text` a letter at a time, unevenly as a person does; each letter a mark (a key sound in the film). */
const type = async (name, text, { gap = 0.14, t = null } = {}) => {
  if (t) await until(t);
  await mark(name);
  let i = 0;
  for (const ch of text) {
    await mark(`${name}-k${i++}`);
    await page.keyboard.type(ch);
    await wait(gap * 1000 * (0.65 + rnd() * 0.7) + (ch === " " ? 60 : 0));
  }
  await mark(`${name}-done`);
};
/** Scrolls by `dy` CSS px, smoothly, a step on each of the page's own frames (requestAnimationFrame): the scroller under
 *  the pointer (or `sel`'s nearest scroller), else the page. Marks its start and end. */
const scroll = async (name, dy, { t = null, dur = null, sel = null } = {}) => {
  if (t) await until(t);
  await mark(name, null, { dy });
  const d = dur ?? Math.min(2.2, 0.5 + Math.abs(dy) / 1100);
  await page.evaluate(([dy, ms, px, py, sel]) => new Promise((done) => {
    const scrollable = (el) => {
      for (let e = el; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
        const o = getComputedStyle(e).overflowY;
        if (/(auto|scroll)/.test(o) && e.scrollHeight > e.clientHeight + 1) return e;
      }
      return document.scrollingElement;
    };
    const start = sel ? document.querySelector(sel) : document.elementFromPoint(px, py);
    const sc = scrollable(start);
    const y0 = sc.scrollTop;
    let t0 = null;
    const step = (now) => {
      if (t0 === null) t0 = now;
      const u = Math.min(1, (now - t0) / ms);
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      sc.scrollTo({ top: y0 + dy * e, behavior: "instant" });
      if (u < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  }), [dy, d * 1000, pos.x, pos.y, sel]);
  await wait(450);
  await mark(`${name}-done`);
};
const settle = async (ms = 1500) => {
  await page.waitForLoadState("domcontentloaded").catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 12_000 }).catch(() => {});
  await wait(ms);
};
const go = async (url, ms = 2500) => {
  await page.goto(url.startsWith("http") ? url : `${BASE}${url}`, { waitUntil: "domcontentloaded" });
  await settle(ms);
};
const byText = (sel, text) => page.locator(sel).filter({ hasText: text }).filter({ visible: true }).first();
const vis = (sel) => page.locator(sel).filter({ visible: true }).first();

// the narration: a line starts once the voice is free (and `gap` s after); actions land on its words
let free = 0;
const started = {};
const say = async (id, gap = 0.5) => {
  if (!VO[id]) throw new Error(`no line ${id}`);
  await until(free + gap);
  started[id] = now();
  free = started[id] + VO[id].duration;
  await mark(`say:${id}`);
};
const at = (id, ar, en, off = 0) => started[id] + cueOf(id, AR ? ar : en) + off;
const end = (id, off = 0) => started[id] + VO[id].duration + off;
/** The voice waits while the sheikh is heard. */
const listen = async (sec) => {
  free = Math.max(free, now()) + sec;
  await mark("listen", null, { sec });
};

// the lesson's clock, logged while the take runs (the film's sound of the lesson follows it): [time, lesson time, media]
let clockOn = false;
const tick = async () => {
  while (clockOn) {
    const v = await page.evaluate(() => [window.__faqiehTime ?? null, (location.pathname.match(/\/media\/(\d+)/) || [])[1] ?? null]).catch(() => [null, null]);
    if (v[0] !== null) clock.push([Math.round(now() * 1000) / 1000, Math.round(v[0] * 1000) / 1000, Number(v[1])]);
    await wait(100);
  }
};
const startClock = () => { if (!clockOn) { clockOn = true; tick(); } };
const time = () => page.evaluate(() => window.__faqiehTime ?? 0).catch(() => 0);
/** Waits for the lesson's clock to run ("<name>-running"), after a click or a page that plays by itself. */
const running = async (name, tries = 30, step = 300) => {
  let last = await time(), rising = 0;
  for (let k = 0; k < tries; k++) {
    await wait(step);
    const v = await time();
    if (v > last + 0.05 && v < last + 1.5) rising++;
    else if (v !== last) rising = 0;
    last = v;
    if (rising >= 2) { await mark(`${name}-running`, null, { lessonTime: v }); return true; }
  }
  await mark(`${name}-stuck`, null, { lessonTime: last });
  await diagnose(name);
  return false;
};
/** What the page and YouTube's own player say when a video does not run (the recorder's log). */
const diagnose = async (name) => {
  const gl = await page.evaluate(() => { const c = document.createElement("canvas").getContext("webgl"); const d = c && c.getExtension("WEBGL_debug_renderer_info"); return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : String(c); }).catch((e) => e.message);
  console.log(`[${name}] stuck; renderer: ${gl}`);
  for (const f of page.frames()) {
    if (!/youtube/.test(f.url())) continue;
    const v = await f.evaluate(() => { const v = document.querySelector("video"); const p = document.querySelector("#movie_player"); return { video: v ? { rs: v.readyState, ns: v.networkState, paused: v.paused, t: v.currentTime, err: v.error && v.error.code, src: (v.currentSrc || "").slice(0, 40) } : null, state: p && p.getPlayerState ? p.getPlayerState() : null, err: p && p.getPlayerResponse ? (p.getPlayerResponse()?.playabilityStatus?.status ?? null) : null, html: document.body.innerText.slice(0, 160) }; }).catch((e) => e.message);
    console.log(`[${name}] youtube frame ${f.url().slice(0, 60)}: ${JSON.stringify(v)}`);
  }
};
/** Clicks `loc` (at time `t`) and waits for the lesson's clock to run; a stall is a retake (STRICT), else clicks again. */
const runs = async (name, loc, { t = null } = {}) => {
  for (let attempt = 0; attempt < 4; attempt++) {
    await click(attempt ? `${name}-again` : name, loc, { t: attempt ? null : t });
    if (await running(name, 24, 250)) return true;
    if (STRICT) throw new Retake(name);
  }
  return false;
};
/** A video the site starts by itself (an in-app visit loads YouTube at once and plays it): "<name>" marks its player
 *  when the page opens; "<name>-running" when its clock runs. */
const autoplay = async (name, player, meanwhile = null) => {
  await mark(name, player);
  if (meanwhile) await meanwhile();
  if (await running(name, 20)) return true;
  // (not started by itself: a click on the player, as a viewer would; the film cuts the wait either way)
  const target = vis('[data-media-player-target="facade"]').or(vis("#player-video")).first();
  await click(`${name}-click`, target);
  if (await running(name, 50)) return true;
  if (STRICT) throw new Retake(name);
  return runs(`${name}-click2`, target);
};

// where the browser's own bar puts things (screen CSS px, measured on main-pc's 1536 × 864 screen, 12-13)
const UI = {
  address: AR ? { x: 1330, y: 67 } : { x: 206, y: 67 },
  // the download button Chrome adds to its bar (beside the profile button)
  downloads: AR ? { x: 95, y: 63 } : { x: W - 95, y: 63 },
  // the tab strip's "+" after the first tab (one tab open)
  newTab: AR ? { x: 1244, y: 20 } : { x: W - 1244, y: 20 },
};

const lessonUrl = (t) => `${L}/media/${LESSON}?panel=transcript&t=${t}`;
const segment = (start) => page.locator(`[data-transcript-target="segment"][data-start-time^="${start}."]`).first();
const lineOf = (start) => segment(start).locator("[data-transcript-segment-content]").first();
const lineTime = (label) => page.locator('button[data-action="transcript#seekTo"]').filter({ hasText: label }).filter({ visible: true }).first();
const rail = (p) => vis(`a[data-controller="tooltip"][href="${L}/${p}"]`);
/** A side-rail link, the rail wheeled to it first when the signed-in rail hides it below its fold. */
const railClick = async (name, p, opts) => {
  const sel = `a[data-controller="tooltip"][href="${L}/${p}"]`;
  const a = page.locator(sel).first();
  const need = await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return 0;
    let sc = el.parentElement;
    while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
    if (!sc) return 0;
    const r = el.getBoundingClientRect(), c = sc.getBoundingClientRect();
    return Math.max(0, r.bottom - (c.bottom - 24));
  }, sel);
  if (need > 0) {
    const b = await a.boundingBox();
    await glide(b.x + b.width / 2, Math.max(200, b.y - need - 120));
    await scroll(`${name}-rail`, need + 40, { dur: 0.7 });
  }
  await click(name, a, opts);
};
const accounts = () => JSON.parse(fs.readFileSync(env("TUT_ACCOUNTS"), "utf8"))[LANG];
/** The page's focus taken from the address bar (as after typing an address) by a click on an empty part of the top
 *  bar, the pointer to its resting place, the page's place under the browser's bars measured. */
const focusPage = async () => {
  await page.mouse.move(AR ? 520 : W - 520, 40);
  await page.mouse.down();
  await page.mouse.up();
  await glide(AR ? 880 : W - 880, 430, 0.4);
  await wait(600);
  ORIGIN = HEADLESS ? { x: 0, y: 87 } : await page.evaluate(() => ({ x: 0, y: outerHeight - innerHeight }));
};
/** Opens the take's first page and lets it settle, before the film begins. */
const open = async (url, ms = 3000) => {
  await go(url, ms);
  await focusPage();
  await mark("open");
};
/** A page the take continues in (a tab opened from the browser's bar or by a link): the recorder follows it. */
const follow = async (p) => {
  page = p;
  await page.waitForLoadState("domcontentloaded").catch(() => {});
};

// the lesson's line «الصلة» (25:37) in the transcript searched for it
const silaLine = () => page.locator('[data-transcript-target="segment"][data-start-time^="1537."] [data-transcript-segment-content]').filter({ visible: true }).first();
/** The transcript searched for «الصلة» (the visitor's search, again off camera in the account take). */
const searchSila = async (name, { t = null, gap = 0.22, quick = false } = {}) => {
  const tbox = vis('input[data-action*="transcript#submitSearch"]');
  if (quick) { await tbox.click(); await tbox.fill("الصلة"); await settle(900); return tbox; }
  await click(name, tbox, { t });
  await type(`type-${name}`, "الصلة", { gap });
  await settle(900);
  return tbox;
};
/** The transcript downloaded as SRT (the format picked from the site's own list; Chrome's bubble shows the file). */
const downloadTranscript = async ({ say: speak = true } = {}) => {
  const tt = (id, ar, en) => (speak ? at(id, ar, en) : null);
  await click("download", vis('button[data-action="modal#open"]'), { t: tt("tools_1", "زر التحميل", "download button") });
  await settle(300);
  if (speak) await say("tools_2", 0.3);
  await click("format", vis('[data-custom-select-target="trigger"]'), { t: tt("tools_2", "الصيغة", "format") });
  const option = (label) => page.locator('[role="option"]').filter({ hasText: label }).filter({ visible: true }).first();
  if (speak) {
    await point("o-pdf", option("PDF"), { t: at("tools_2", "بي دي", "a PDF") });
    await point("o-srt", option("SRT"), { t: at("tools_2", "نصًّا مع", "SRT subtitles") });
    await point("o-txt", option("TXT"), { t: at("tools_2", "نصًّا عاديًّا", "plain text") });
  }
  await click("format-srt", option("SRT"), { t: tt("tools_2", "النصَّ مع", "pick SRT") });
  await click("download-go", page.locator('[type="submit"]').filter({ hasText: T("تحميل التفريغ", "Download transcript") }).filter({ visible: true }).first(), { t: tt("tools_2", "«تحميل", "Download transcript") });
  await wait(1200);
  if (await vis('button[data-action="modal#close"]').count()) await click("download-close", vis('button[data-action="modal#close"]'));
};

const takes = {
  // (not filmed) the recorder's own check: two scrolls (every frame should move), a transcript download (Chrome's
  // bubble, the file's own name) and the watch/study morph
  async fps() {
    await open(`${L}`, 3000);
    await glide(AR ? 700 : W - 700, 500, 0.8);
    await scroll("s1", 900, { dur: 1.6 });
    await wait(600);
    await scroll("s2", -900, { dur: 1.6 });
    await wait(600);
    await go(lessonUrl("1537.3"), 4500);
    await downloadTranscript({ say: false });
    await wait(3000);
    console.log("downloaded:", fs.readdirSync("/tmp/faqieh-tut-downloads"));
    await click("watch", vis('[data-action="media-mode#watch"]'));
    await wait(2000);
    await click("study", vis('[data-action="media-mode#study"][data-media-mode-target="start"]'));
    await wait(2000);
    await mark("end");
  },

  // (not filmed) the account signed in again, the next episode and the lesson played (the lesson last, at 26:30), so
  // «مساحتي»'s card resumes it on the next day and its history has a «أمس»
  async prep() {
    const acct = accounts();
    await go(`${L}`, 2500);
    if (await page.locator('a[href*="/users/sign_in"]').filter({ visible: true }).count()) {
      await page.locator('a[href*="/users/sign_in"]').filter({ visible: true }).first().click();
      await settle(1000);
      const form = byText("a, button", T("المتابعة بالبريد الإلكتروني", "Continue with email"));
      if (await form.count()) await form.click();
      await page.locator('input[name="user[email]"]').filter({ visible: true }).first().fill(acct.email);
      await page.locator('input[name="user[password]"]').filter({ visible: true }).first().fill(acct.password);
      await page.locator('form:has(input[name="user[password]"]):not(:has(input[name="user[password_confirmation]"])) [type="submit"]').filter({ visible: true }).first().click();
      await settle(1500);
    }
    await mark("open");
    // (12-17: day one's things dated to the day before day two again, the account's day one having been filmed days
    // earlier: «مساحتي»'s cards say when each was last changed: the history emptied; the note saved changed and back; the
    // saved line off and on; a space typed into the notebook and taken out, as it saves itself)
    if (env("TUT_PREP_REFRESH", "1") === "1") {
      await go(`${L}/history`, 2000);
      for (let k = 0; k < 40; k++) {
        const del = page.locator('button[data-action="annotation-delete#open"]').first();
        if (!(await del.count())) break;
        await del.click({ force: true });
        await wait(700);
        await page.locator('dialog[open] [type="submit"], [role="dialog"] [type="submit"]').filter({ visible: true }).first().click();
        await settle(1000);
      }
      console.log("history entries left:", await page.locator('button[data-action="annotation-delete#open"]').count());
      await go(lessonUrl("1537.3"), 4000);
      for (const text of [`${NOTE[LANG]} `, NOTE[LANG]]) {
        await silaLine().click();
        await vis('[data-transcript-segment-menu-action="note"]').click();
        const box = vis("#segment_note_content");
        await box.waitFor({ timeout: 10_000 });
        await box.fill(text);
        await vis('form:has(#segment_note_content) [type="submit"]').click();
        await settle(1500);
      }
      for (let k = 0; k < 2; k++) {
        await silaLine().click();
        await vis('[data-transcript-segment-menu-action="bookmark"]').click();
        await settle(1500);
      }
      await silaLine().click();
      console.log("line saved:", await vis('[data-transcript-segment-menu-action="bookmark"]').getAttribute("aria-checked"));
      await page.keyboard.press("Escape");
      await wait(500);
      await vis("#media-tool-tab-notebook").click();
      await settle(1500);
      const ed = vis('#panel-notebook [contenteditable="true"]').or(vis('[contenteditable="true"]')).first();
      await ed.click();
      await page.keyboard.press("Control+End");
      await page.keyboard.type(" ");
      await wait(3000);
      await page.keyboard.press("Backspace");
      await wait(4000);
      await go(`${L}/study`, 2500);
      console.log("study cards:", await page.locator("main").innerText().then((s) => s.replace(/\s+/g, " ").slice(0, 600)).catch(() => ""));
    }
    const play = async (name) => {
      for (let k = 0; k < 6; k++) {
        await vis('[data-media-player-target="facade"]').or(vis("#player-video")).first().click().catch(() => {});
        if (await running(name, 20)) return;
        await page.reload({ waitUntil: "domcontentloaded" });
        await settle(3500);
      }
    };
    // the site saves a place every 30 s, on pause, or as the page is left: each plays a few seconds, then the page is left
    await go(`${L}/media/${NEXT}?t=600`, 4000);
    await play("prep-next");
    await wait(8000);
    await go(lessonUrl("1590"), 4000);
    await play("prep-play");
    await wait(7000);
    await go(`${L}/study`, 2500);
    const card = await page.locator(`main a[href*="/media/${LESSON}"]`).count();
    await mark("end", null, { resumes: card });
    console.log("resume card for the lesson:", card);
    await go(`${L}/history`, 2500);
    console.log("history:", await page.locator(`main a[href*="/media/"]`).evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href").replace(/\?.*/, "")))].join(" ")));
  },

  // (not filmed) the grabber's check for the toasts' bars (capture/tut/grab.py v5, 12-17): two toasts on the home page,
  // the pointer away from them; scripts/tut/toastbars.py-style steps counted on the take afterwards
  async toasttest() {
    await open(`${L}`, 3000);
    for (const n of [1, 2]) {
      await mark(`toast-${n}`);
      await page.evaluate(() => window.toast?.("اختبار شريط التنبيه", { type: "success" }));
      await wait(6500);
    }
    await mark("end");
  },

  // (not filmed) the visitor's way into the lesson, for a stalled autoplay: search → «تحميل النتائج» → the result
  async openhit() {
    await open(`${L}`, 3000);
    const searchBtn = vis('button[data-controller="global-search-trigger"]');
    if (env("TUT_DIAG_HOME", "0") === "1") {
      await pointUI("address", UI.address.x, UI.address.y);
      await point("p-search", searchBtn);
      await point("p-speakers", byText("main h2, main h3", T("استكشف المتحدثين", "Explore speakers")));
      await point("p-shorts", byText("main h2, main h3", T("مقاطع قصيرة", "Shorts")));
      await scroll("rows", 1400, { dur: 1.5 });
      await wait(3000);
      await scroll("rows-2", 700, { dur: 1.0 });
      await wait(3000);
      await scroll("top", -2100, { dur: 1.4 });
      const trigger = vis('[data-side-menu-target="desktopTrigger"]');
      await click("menu", trigger);
      await point("m-speakers", vis(`a[data-controller="tooltip"][href="${L}/speakers"]`));
      await click("menu-close", trigger);
      await glide(AR ? 880 : W - 880, 300);
    }
    await click("search", searchBtn);
    await type("type-q", Q, { gap: 0.05 });
    await settle(1500);
    if (env("TUT_DIAG_FILTER", "0") === "1") {
      const filters = vis('#global-search-overlay button[aria-controls="global-search-filters-popover"]');
      await click("filters", filters);
      await click("f-speakers", vis('#global-search-overlay button[aria-controls="filter-panel-speakers"]'));
      await click("f-who", vis("#filter-panel-speakers input[type=search]"));
      await type("type-who", "الغامدي", { gap: 0.05 });
      await wait(1600);
      await click("f-him", page.locator("#filter-panel-speakers label").filter({ hasText: "منصور الغامدي" }).filter({ visible: true }).first());
      await settle(900);
      await click("f-duration", vis('#global-search-overlay button[aria-controls="filter-panel-duration"]'));
      await click("f-date", vis('#global-search-overlay button[aria-controls="filter-panel-publication"]'));
      await click("filters-close", filters);
      const sort = vis('#global-search-overlay button[aria-controls="global-search-sort-menu"]');
      await click("sort", sort);
      await wait(800);
      await click("sort-close", sort);
    }
    if (env("TUT_DIAG_EXPORT", "1") === "1") {
      await click("export", page.locator("#global-search-overlay a[href*='search/export']").filter({ visible: true }).first());
      await wait(2600);
    }
    await wait(Number(env("TUT_DIAG_IDLE", "0")) * 1000);
    const hitRow = page.locator(`#global-search-overlay article.global-search-result-row:has(a[href*="/media/${LESSON}"][href*="t=${HIT}"])`).filter({ visible: true }).first();
    await click("open-hit", hitRow.locator(`a[href*="t=${HIT}"]`).first());
    await page.waitForURL(new RegExp(`/media/${LESSON}`), { timeout: 20_000, waitUntil: "commit" });
    startClock();
    let ok;
    if (env("TUT_DIAG_AUTOPLAY", "0") === "1") {
      await page.locator("#player-video, [data-media-player-target=\"facade\"]").first().waitFor({ state: "attached", timeout: 20_000 }).catch(() => {});
      const player = () => vis("#player-video").or(vis('[data-media-player-target="facade"]')).first();
      ok = await autoplay("play", player());
    } else ok = await running("play", 70);
    console.log("autoplay runs:", ok, "clock samples:", clock.length, "last:", JSON.stringify(clock.slice(-3)));
    await mark("end");
  },

  // 0–5. day one, a visitor: hello; the home page and the side menu; search; the lesson (watching, the series, the sound
  // alone, studying); the lesson's tools; «ملاحظة» → the sign-in page (the seam into the account take)
  async day1() {
    await open(`${L}`, 3500);
    // 0. hello (the pointer at rest), then the address
    await say("open_1", 1.2);
    await say("open_2");
    await say("open_3");
    await say("open_4");
    if (!SKIP.has("ui")) await pointUI("address", UI.address.x, UI.address.y, { t: at("open_4", "فقيه دوت", "dot com", -0.6), hold: 0.3 });
    // 1. the home page
    await say("home_1", 0.9);
    const searchBtn = vis('button[data-controller="global-search-trigger"]');
    await point("p-search", searchBtn, { t: at("home_1", "مربع", "search box") });
    await say("home_2");
    if (!SKIP.has("home")) {
    await point("p-speakers", byText("main h2, main h3", T("استكشف المتحدثين", "Explore speakers")), { t: at("home_2", "المتحدِّثين", "speakers") });
    await point("p-shorts", byText("main h2, main h3", T("مقاطع قصيرة", "Shorts")), { t: at("home_2", "والمقاطع", "Shorts") });
    // the trending, featured and new rows, the footer kept out of sight (owner 12-12: no scrolling to the footer)
    const [to1, to2] = await page.evaluate(([trending, latest]) => {
      const top = (el) => el.getBoundingClientRect().top + scrollY;
      const hs = [...document.querySelectorAll("main h2, main h3")];
      const head = (t) => hs.find((h) => h.innerText.trim().startsWith(t));
      const foot = document.querySelector("footer");
      const last = foot ? top(foot) - innerHeight - 24 : document.scrollingElement.scrollHeight - innerHeight;
      const a = head(trending) ? top(head(trending)) - 90 : 860;
      const b = head(latest) ? top(head(latest)) - 90 : a + 480;
      return [Math.min(a, last), Math.min(b, last)];
    }, [T("المحتوى الرائج", "Trending"), T("المحتوى الجديد", "New")]);
    await scroll("rows", to1, { t: at("home_2", "ثم المحتوى", "and then", -0.1), dur: 1.5 });
    if (to2 > to1 + 40) await scroll("rows-2", to2 - to1, { t: Math.max(now(), at("home_2", "والجديد", "new", -0.5)), dur: 1.0 });
    await say("home_3", 0.8);
    await scroll("top", -Math.max(to1, to2), { t: at("home_3", "نصعد", "Back at", 0.1), dur: 1.4 });
    }
    const trigger = vis('[data-side-menu-target="desktopTrigger"]');
    await point("p-rail", vis(`a[data-controller="tooltip"][href="${L}"]`), { t: at("home_3", "شريط", "a bar") });
    await say("home_4");
    if (!SKIP.has("menu")) {
    await click("menu", trigger, { t: at("home_4", "زر", "menu button", 0.1) });
    for (const [n, href, ar, en] of [["m-home", `${L}`, "الرئيسية", "Home"], ["m-search", `${L}/search/page`, "والبحث", "Search"], ["m-speakers", `${L}/speakers`, "والمتحدِّثون", "Speakers"], ["m-channels", `${L}/channels`, "والقنوات", "Channels"], ["m-playlists", `${L}/playlists`, "وقوائم", "Playlists"]]) {
      const item = vis(`a[data-controller="tooltip"][href="${href}"]`);
      if (await item.count()) await point(n, item, { t: at("home_4", ar, en, 0.05) });
    }
    await say("home_5");
    await click("menu-close", trigger, { t: at("home_5", "مرة", "again") });
    }
    await glide(AR ? 880 : W - 880, 300);

    // 2. search
    await say("search_1", 1.0);
    await glide(AR ? 900 : W - 900, 160, 0.9);
    await say("search_2", 0.4);
    await click("search", searchBtn, { t: at("search_2", "مربع", "search box", 0.1) });
    const input = page.locator('#global-search-overlay input[data-action*="global-search#search"]');
    await input.waitFor({ state: "visible" });
    await type("type-q", Q, { gap: 0.17, t: at("search_2", "ونكتب", "so we type") });
    await settle(1200);
    const list = page.locator("#global-search-overlay .global-search-results-list").first();
    await mark("results", list);
    await say("search_3", 0.3);
    const rows = page.locator("#global-search-overlay article.global-search-result-row").filter({ visible: true });
    const first = rows.first();
    const hitRow = page.locator(`#global-search-overlay article.global-search-result-row:has(a[href*="/media/${LESSON}"][href*="t=${HIT}"])`).filter({ visible: true }).first();
    const hit = hitRow.locator(`a[href*="t=${HIT}"]`).nth(1);
    if (!SKIP.has("points")) {
    await point("p-first", first, { t: at("search_3", "كل نتيجة", "Each one") });
    await say("search_4");
    await point("p-text", first.locator('a[href*="t="]').nth(1), { t: at("search_4", "كلامه", "read what") });
    await point("p-time", first.locator("span.tabular-nums").first(), { t: at("search_4", "وقته", "its time") });
    await point("p-title", first.locator("a.truncate").first(), { t: at("search_4", "عنوان", "title") });
    await point("p-sheikh", first.locator("span.truncate").last(), { t: at("search_4", "واسم", "the sheikh's name") });
    await say("search_5");
    await until(at("search_5", "هذه", "This one") - 1.6);
    await inView(hitRow);
    await point("hit", hit, { t: at("search_5", "هذه", "This one") });
    }
    const tab = (ar, en) => byText("#global-search-overlay button, #global-search-overlay a", T(ar, en));
    await say("search_6");
    await point("p-tabs", tab("التفريغات", "Transcripts"), { t: at("search_6", "تبويبات", "tabs") });
    await say("search_7", 0.4);
    if (!SKIP.has("tabs")) {
    await click("tab-media", tab("المواد", "Media"), { t: at("search_7", "«المواد»", "Media") });
    await say("search_8");
    await point("p-playlists", tab("قوائم التشغيل", "Playlists"), { t: at("search_8", "قوائم", "Playlists") });
    await point("p-speakers-tab", tab("المتحدثون", "Speakers"), { t: at("search_8", "والمتحدِّثون", "Speakers") });
    await point("p-channels-tab", tab("القنوات", "Channels"), { t: at("search_8", "والقنوات", "Channels") });
    await click("tab-transcripts", tab("التفريغات", "Transcripts"), { t: at("search_8", "نعود", "go back", 0.4) });
    }
    await say("search_9");
    const filters = vis('#global-search-overlay button[aria-controls="global-search-filters-popover"]');
    if (!SKIP.has("filters")) {
    await click("filters", filters, { t: at("search_9", "التصفية", "filter button") });
    const section = (id) => vis(`#global-search-overlay button[aria-controls="filter-panel-${id}"]`);
    await click("f-speakers", section("speakers"), { t: at("search_9", "«المتحدث»", "Speaker") });
    const who = vis("#filter-panel-speakers input[type=search]");
    await click("f-who", who, { t: at("search_9", "ونكتب", "type") });
    await type("type-who", "الغامدي", { gap: 0.17 });
    await wait(1600);
    const him = page.locator("#filter-panel-speakers label").filter({ hasText: "منصور الغامدي" }).filter({ visible: true }).first();
    await click("f-him", him, { t: at("search_9", "نختاره", "pick him", 0.05) });
    await settle(900);
    await say("search_10");
    await point("f-channels", section("channels"), { t: at("search_10", "بالقناة", "by channel") });
    await point("f-playlists", section("playlists"), { t: at("search_10", "بقائمة", "by playlist") });
    await click("f-duration", section("duration"), { t: at("search_10", "بمدة", "duration") });
    // (the duration's section opens above it: the date's button is measured once it has stopped moving, owner 12-13)
    await click("f-date", section("publication"), { t: at("search_10", "بتاريخ", "publication") });
    await wait(500);
    await mark("f-date-open", vis("#filter-panel-publication"));
    await say("search_11");
    await click("filters-close", filters, { t: at("search_11", "نغلق", "close") });
    const sort = vis('#global-search-overlay button[aria-controls="global-search-sort-menu"]');
    await click("sort", sort, { t: at("search_11", "زر الترتيب", "sort button") });
    await page.locator("#global-search-sort-menu").waitFor({ state: "visible", timeout: 4000 }).catch(() => {});
    const opt = (ar, en) => page.locator("#global-search-sort-menu [role=option]").filter({ hasText: T(ar, en) }).filter({ visible: true }).first();
    for (const [n, ar, en, war, wen] of [["o-rel", "الأكثر صلة", "Relevance", "الأكثر", "relevance"], ["o-new", "الأحدث", "Newest", "الأحدث", "newest"], ["o-old", "الأقدم", "Oldest", "الأقدم", "oldest"], ["o-short", "الأقصر مدة", "Shortest", "حسب المدة", "by length"]]) {
      if (await opt(ar, en).count()) await point(n, opt(ar, en), { t: at("search_11", war, wen) });
    }
    await click("sort-close", sort, { t: end("search_11", 0.3) });
    }
    await say("search_12");
    const exp = page.locator("#global-search-overlay a[href*='search/export']").filter({ visible: true }).first();
    if (!SKIP.has("export")) await click("export", exp, { t: at("search_12", "«تحميل", "Download") });
    // (no line about the file: the film shows it in Chrome's bubble, owner 12-13; the bubble closes by itself before the
    // result is opened, as in the lesson take's own start)
    await wait(Number(env("TUT_SEAM_WAIT", "7")) * 1000);

    // 3. the lesson opened (the film cuts to the lesson take as its page appears: YouTube streams to a long automated
    // session less often, so the lesson's videos are filmed in a short one of their own, 12-13)
    await say("lesson_1", 0.6);
    await click("seam-out", hitRow.locator(`a[href*="t=${HIT}"]`).first(), { t: at("lesson_1", "نفتح", "open") });
    await page.waitForURL(new RegExp(`/media/${LESSON}`), { timeout: 20_000, waitUntil: "commit" });
    await settle(1500);
    await mark("end");
  },

  // 3–5. the lesson, a visitor: (off camera, a fresh browser: the search as the day1 take left it: the question, the
  // speaker's filter, the results downloaded; the result clicked: the film's cut) the answer heard; watching (the series,
  // the next episode and back); the sound alone; studying; the lesson's tools; «ملاحظة» → the sign-in page (the seam
  // into the account take)
  async lesson() {
    await go(`${L}`, 3000);
    await focusPage();
    const searchBtn = vis('button[data-controller="global-search-trigger"]');
    await click("search", searchBtn);
    await page.locator('#global-search-overlay input[data-action*="global-search#search"]').waitFor({ state: "visible" });
    await wait(400);
    await type("type-q", Q, { gap: 0.04 });
    await settle(1500);
    const filters = vis('#global-search-overlay button[aria-controls="global-search-filters-popover"]');
    await click("filters", filters);
    await click("f-speakers", vis('#global-search-overlay button[aria-controls="filter-panel-speakers"]'));
    await click("f-who", vis("#filter-panel-speakers input[type=search]"));
    await type("type-who", "الغامدي", { gap: 0.04 });
    await wait(1600);
    await click("f-him", page.locator("#filter-panel-speakers label").filter({ hasText: "منصور الغامدي" }).filter({ visible: true }).first());
    await settle(900);
    await click("filters-close", filters);
    await click("export", page.locator("#global-search-overlay a[href*='search/export']").filter({ visible: true }).first());
    await wait(Number(env("TUT_SEAM_WAIT", "7")) * 1000);
    const hitRow = page.locator(`#global-search-overlay article.global-search-result-row:has(a[href*="/media/${LESSON}"][href*="t=${HIT}"])`).filter({ visible: true }).first();
    await inView(hitRow);
    await mark("open");
    await click("seam-in", hitRow.locator(`a[href*="t=${HIT}"]`).first());
    await page.waitForURL(new RegExp(`/media/${LESSON}`), { timeout: 20_000, waitUntil: "commit" });
    startClock();
    // the lesson opens at the answer and plays it at once: heard first, the page explained after
    await page.locator("#player-video, [data-media-player-target=\"facade\"]").first().waitFor({ state: "attached", timeout: 20_000 }).catch(() => {});
    const player = () => vis("#player-video").or(vis('[data-media-player-target="facade"]')).first();
    // (the pointer stays where it clicked until the picture shows: the film cuts the loading straight, no slide)
    await autoplay("play", player());
    await glide(AR ? 1060 : W - 1060, 620, 0.8);
    // his answer, 34:11–34:23 (the hosted sound 2050.88–2062.35), from the picture's first moving frame
    await listen(10.4);
    await say("lesson_2", 0.3);
    await point("p-video", player(), { t: at("lesson_2", "هنا الفيديو", "Here's the video") });
    const panel = vis('[data-transcript-target="segmentsContainer"]');
    await point("p-transcript", panel, { t: at("lesson_2", "وبجانبه", "next to it") });
    await say("lesson_3");
    await point("p-active", vis('[data-transcript-target="segment"][aria-current="time"]'), { t: at("lesson_3", "السطر", "The highlighted") }).catch(() => {});
    await say("lesson_4", 0.3);
    await point("p-follow", panel, { t: at("lesson_4", "التفريغ", "transcript") });
    await say("lesson_5");
    await click("seek", lineTime("34:29"), { t: at("lesson_5", "فاضغط", "click its time") });
    await say("lesson_6", 0.8);
    await click("watch", vis('[data-action="media-mode#watch"]'), { t: at("lesson_6", "«العودة", "Back to") });
    await wait(900);
    await glide(pos.x + (AR ? -160 : 160), pos.y + 120, 0.6);
    // «شاهد أيضًا» under the video, and back up
    await say("lesson_7", 0.4);
    const also = page.locator("h2, h3").filter({ hasText: T("شاهد أيضًا", "Also watch") }).first();
    const alsoY = await also.evaluate((el) => el.getBoundingClientRect().top - innerHeight + 260).catch(() => 420);
    await scroll("also", Math.max(200, alsoY), { t: at("lesson_7", "تحت", "Under", 0.1), dur: 1.1 });
    await point("p-also", also, { t: at("lesson_7", "«شاهد", "Also watch") });
    await until(end("lesson_7", 0.3));
    await scroll("also-up", -Math.max(200, alsoY), { dur: 1.0 });
    // the series beside the video: «التالي» to the next episode, and back from its list
    await say("lesson_8", 0.4);
    const current = vis('a[data-playlist-target="currentItem"]');
    await point("p-series", vis(`a[data-current="false"][href*="list=${LIST}"]`), { t: at("lesson_8", "حلقاتها", "Its episodes") }).catch(() => {});
    if (await current.count()) await point("p-current", current, { t: at("lesson_8", "مظلَّلة", "highlighted") });
    await say("lesson_9", 0.4);
    const next = vis("a[data-media-next-in-playlist]");
    await click("next", next, { t: at("lesson_9", "«التالي»", "Next") });
    await page.waitForURL(new RegExp(`/media/${NEXT}`), { timeout: 20_000, waitUntil: "commit" });
    await autoplay("play-next", player());
    await glide(pos.x + (AR ? -200 : 200), pos.y + 90, 0.6);
    await say("lesson_10", 0.6);
    const back = vis(`a[data-current="false"][href*="/media/${LESSON}?list=${LIST}"]`);
    await point("p-ep3", vis('a[data-playlist-target="currentItem"]'), { t: at("lesson_10", "الثالثة", "episode three") }).catch(() => {});
    await click("back-ep2", back, { t: at("lesson_10", "فنرجع", "so we go back") });
    await page.waitForURL(new RegExp(`/media/${LESSON}`), { timeout: 20_000, waitUntil: "commit" });
    await autoplay("play-back", player());
    await glide(pos.x + (AR ? 180 : -180), pos.y - 40, 0.6);
    // the sound alone: the source switch shows while the video is paused
    await say("lesson_11", 0.8);
    await click("pause", vis("#player-video"), { t: at("lesson_11", "نوقف", "pause") });
    await glide(pos.x + (AR ? -200 : 200), pos.y + 60, 0.5);
    await point("p-audio", vis("#media-source-tab-audio"), { t: at("lesson_11", "«صوتيات»", "an Audio") });
    await click("audio", vis("#media-source-tab-audio"), { t: at("lesson_11", "نضغطه", "Click it") });
    await say("lesson_12", 0.6);
    await click("study", vis('[data-action="media-mode#study"][data-media-mode-target="start"]'), { t: at("lesson_12", "«ابدأ", "Start") });
    await wait(900);

    // 4. the lesson's tools, no account: the transcript downloaded; searched; a line copied, clipped; shared
    await say("tools_1", 0.8);
    await downloadTranscript();
    await say("tools_3", 0.6);
    await searchSila("tsearch", { t: at("tools_3", "مربع بحث", "search box") });
    await mark("tresults", vis('input[data-action*="transcript#submitSearch"]'));
    await say("tools_4");
    await point("p-tresults", lineTime("25:37"), { t: at("tools_4", "فتظهر", "It shows") });
    await runs("seek-sila", lineTime("25:37"), { t: at("tools_4", "نضغط", "click", 0.1) });
    await glide(pos.x + (AR ? 140 : -140), pos.y + 70, 0.6);
    // his words, 25:37–25:47 (the hosted sound 1537.22–1547.25)
    await listen(9.6);
    await say("tools_5", 0.3);
    // (the sound alone plays in the browser's own audio bar: its play/pause button at its left end)
    const audioBar = vis('#player-audio audio');
    const ab = await audioBar.boundingBox();
    await click("pause-sila", audioBar, { t: at("tools_5", "نوقف", "pause"), at: { x: 26, y: ab.height / 2 } });
    await click("line", silaLine(), { t: at("tools_5", "نضغط السطر", "click the line") });
    await click("copy", vis('[data-transcript-segment-menu-action="copy"]'), { t: at("tools_5", "«نسخ»", "Copy") });
    await say("tools_6", 0.5);
    await click("line-2", silaLine(), { t: at("tools_6", "نضغط السطر", "Click the line") });
    await click("clip", vis('[data-transcript-segment-menu-action="clip"]'), { t: at("tools_6", "«قص»", "Clip") });
    await wait(700);
    const clipStart = vis('input[name="audio_clip_start"]');
    const clipEnd = vis('input[name="audio_clip_end"]');
    await point("p-clip-start", clipStart, { t: at("tools_6", "بداية", "start") });
    await point("p-clip-end", clipEnd, { t: at("tools_6", "ونهايته", "and end") });
    await say("tools_7", 0.4);
    await click("clip-end-field", clipEnd, { t: at("tools_7", "نعدل", "like we do") });
    await page.keyboard.press("End");
    for (let k = 0; k < 2; k++) await page.keyboard.press("Backspace");
    await type("type-end", "47", { gap: 0.25 });
    await say("tools_8", 0.5);
    await runs("clip-preview", vis('[data-action="audio-clip#preview"]'), { t: at("tools_8", "«معاينة", "Preview") });
    await glide(pos.x + (AR ? 160 : -160), pos.y - 80, 0.6);
    // the clip, 25:37–25:47: heard to its end (the site puts the player back at its start)
    await listen(10.2);
    await say("tools_9", 0.3);
    await click("clip-download", vis('[data-audio-clip-target="downloadButton"]'), { t: at("tools_9", "«تنزيل", "Download selection") });
    await wait(2600);
    await say("tools_10", 0.6);
    await point("p-paused", audioBar, { t: at("tools_10", "متوقّف", "paused"), at: { x: 26, y: ab.height / 2 } }).catch(() => {});
    await say("tools_11", 0.3);
    await click("share", vis('button[data-action="share#open"]'), { t: at("tools_11", "زر المشاركة", "share button") });
    const atNow = page.locator("label").filter({ hasText: T("البدء من الوقت الحالي", "Start at the current time") }).filter({ visible: true }).first();
    if (await atNow.count()) await click("share-time", atNow, { t: at("tools_11", "«البدء", "Start at") });
    await click("share-copy", vis('button[data-action="share#copy"]'), { t: at("tools_11", "ننسخ", "copy the link") });
    await wait(900);
    await click("share-close", vis('button[data-action="modal#close"]'));

    // 5. «ملاحظة» needs an account: the link to the sign-in page (the film cuts to the account take as it opens)
    await say("acct_1", 0.6);
    await click("tab-transcript", vis("#media-tool-tab-transcript"), { t: at("acct_1", "نعود", "Back to") });
    await click("line-3", silaLine(), { t: at("acct_1", "نضغطه", "click it") });
    await click("seam-out", vis('#transcript-segment-actions-menu a[href*="sign_in"]'), { t: at("acct_1", "«ملاحظة»", "choose Note", 0.2) });
    await page.waitForURL(/sign_in/, { timeout: 20_000 });
    await settle(800);
    await mark("end");
  },

  // 5–8. the account: (off camera, a fresh browser: the lesson as the visitor left it, «ملاحظة» → the sign-in page: the
  // film's cut) «سجّل الآن» → the email form → the site's message → the email confirmed in a new tab → signed in, back at
  // the line → the note, the line saved, the notebook, «تمييز كمشاهد», the side menu → speakers (his page's own search),
  // channels, playlists → Shorts. (the account's details from TUT_ACCOUNTS, never printed)
  async account() {
    const acct = accounts();
    const field = (n) => vis(`input[name="user[${n}]"]`);
    // off camera: a download (Chrome's bar shows its download button, as the visitor's take left it), then the lesson
    // as the visitor reached it (from the series' list; studying; «الصلة» searched), the line's menu open
    await go(lessonUrl("1537.3"), 4000);
    await downloadTranscript({ say: false });
    await wait(3000);
    await page.mouse.click(AR ? 700 : W - 700, 600);
    await go(`${L}/media/${LESSON}?list=${LIST}`, 4000);
    await focusPage();
    const study = vis('[data-action="media-mode#study"][data-media-mode-target="start"]');
    if (await study.count()) { await study.click(); await wait(1500); }
    await searchSila("tsearch", { quick: true });
    await click("line-3", silaLine());
    await wait(400);
    await mark("open");
    await click("seam-in", vis('#transcript-segment-actions-menu a[href*="sign_in"]'));
    await page.waitForURL(/sign_in/, { timeout: 20_000 });
    await settle(800);
    // (TUT_REHEARSE=1: the existing account signs in from this page instead of a new one signing up and confirming)
    const REHEARSE = env("TUT_REHEARSE", "0") === "1";
    if (!REHEARSE) {
    // 5. the sign-up
    await say("acct_2", 0.4);
    await click("register", byText("a", T("سجّل الآن", "Sign up")), { t: at("acct_2", "«سجّل", "We click", 0.4) });
    await page.waitForURL(/sign_up/, { timeout: 20_000 });
    await settle(700);
    await say("acct_3", 0.3);
    await point("google", byText("a, button", T("جوجل", "Google")), { t: at("acct_3", "جوجل", "Google") });
    await point("apple", byText("a, button", "Apple"), { t: at("acct_3", "آبل", "Apple") });
    await click("email-form", byText("a, button", T("المتابعة بالبريد الإلكتروني", "Continue with email")), { t: at("acct_3", "«المتابعة", "Continue with") });
    await settle(500);
    await say("acct_4", 0.4);
    await click("f-name", field("name"), { t: at("acct_4", "الاسم", "a name") });
    await type("type-name", acct.name, { gap: 0.16 });
    await click("f-email", field("email"), { t: at("acct_4", "البريد", "an email") });
    await type("type-email", acct.email, { gap: 0.11 });
    await click("f-password", field("password"), { t: at("acct_4", "كلمة", "a password") });
    await type("type-password", acct.password, { gap: 0.1 });
    await click("f-confirm", field("password_confirmation"), { t: at("acct_4", "مرة", "again") });
    await type("type-confirm", acct.password, { gap: 0.1 });
    await say("acct_5", 0.5);
    const submit = vis('form:has(input[name="user[password_confirmation]"]) [type="submit"]');
    // (a dry run stops short of making the account)
    if (env("TUT_NO_SUBMIT", "0") === "1") { await point("submit", submit, { t: at("acct_5", "«التسجيل»", "Sign up") }); await mark("end"); return; }
    const t0 = Date.now();
    await click("submit", submit, { t: at("acct_5", "«التسجيل»", "Sign up") });
    await page.waitForLoadState("domcontentloaded").catch(() => {});
    await wait(1200);
    await mark("signed-up");
    // the confirmation link, read from the database by the watcher (tmp/tut/confirm-watch.sh, on the machine with the
    // database's key) once this flag appears; the screen stays still meanwhile (the film cuts the wait)
    fs.writeFileSync(`/tmp/tut-signed-up-${LANG}`, String(t0 / 1000));
    await say("acct_6", 0.2);
    const toast = page.locator("[role=status], [role=alert], .toast, [data-controller*=toast], [data-controller*=flash]").filter({ visible: true }).first();
    if (await toast.count()) await point("p-toast", toast, { t: at("acct_6", "أرسل", "sent") }).catch(() => {});
    await until(free + 0.3);
    await glide(AR ? 900 : W - 900, 520, 0.7);
    const fresh = () => {
      try {
        const st = fs.statSync(env("TUT_CONFIRM_FILE"));
        if (st.mtimeMs < t0) return false;
        return fs.readFileSync(env("TUT_CONFIRM_FILE"), "utf8").split("\n").some((l) => { const f = l.split(/\s+/); return f[0] === LANG && /confirmation_token=/.test(f[4] ?? ""); });
      } catch { return false; }
    };
    for (let k = 0; !fresh(); k++) { if (k > 1200) throw new Error("no confirmation link"); await wait(500); }
    await mark("confirm-ready");
    await wait(800);
    // the email, in a new tab: Chrome's "+", the webmail's address typed in its bar
    await say("acct_7", 0.6);
    const tabP = context.waitForEvent("page", { timeout: 15_000 });
    await clickUI("newtab", UI.newTab.x, UI.newTab.y, { t: at("acct_7", "تبويب", "a new tab") });
    await follow(await tabP);
    await wait(700);
    await typeUI("type-address", "mail.example.net", { gap: 0.13 });
    await wait(300);
    await mark("address-enter");
    await X("key Return");
    await page.waitForURL(/mail\.example\.net/, { timeout: 15_000 });
    await settle(700);
    await mark("mail-open");
    await glide(AR ? 900 : W - 900, 420, 0.5);
    await say("acct_7b", 0.3);
    await click("mail-row", vis("#row"), { t: at("acct_7b", "نفتحها", "We open it") });
    await wait(500);
    const confirmP = context.waitForEvent("page", { timeout: 15_000 });
    await click("mail-confirm", vis("#confirm"), { t: at("acct_7b", "«تأكيد", "click Confirm") });
    await follow(await confirmP);
    await page.waitForURL(/sign_in/, { timeout: 30_000 }).catch(() => {});
    await settle(900);
    await mark("confirmed");
    }
    // signed in: the site returns to the lesson, at the line (the «ملاحظة» link's return_to)
    await say("acct_8", 0.5);
    const form = byText("a, button", T("المتابعة بالبريد الإلكتروني", "Continue with email"));
    if (await form.count()) await click("email-form-2", form, { t: at("acct_8", "«المتابعة", "Continue with") });
    await settle(400);
    await click("s-email", field("email"), { t: at("acct_8", "ونكتب", "type the") });
    await type("type-s-email", acct.email, { gap: 0.11 });
    await click("s-password", field("password"));
    await type("type-s-password", acct.password, { gap: 0.1 });
    await say("acct_8b", 0.4);
    await click("signin", vis('form:has(input[name="user[password]"]):not(:has(input[name="user[password_confirmation]"])) [type="submit"]'), { t: at("acct_8b", "«تسجيل", "Sign in") });
    await page.waitForURL(new RegExp(`/media/${LESSON}`), { timeout: 30_000 });
    await settle(1200);
    await mark("signed-in");
    startClock();
    // (12-18, the English take: acct_9 said in the three parts the Arabic film gives it in its edit (data/tut3-c05/
    // splits.json + acct_9m): the landing said as the page arrives, the click on Audio named, then the note)
    const SPLIT9 = env("TUT_SPLIT9", AR ? "0" : "1") === "1";
    if (SPLIT9) await say("acct_9_1", 0.45);
    // (the site's return to the lesson is an in-app visit: the lesson plays by itself from the line, and the transcript
    // would follow it away from the line: paused at once, as one does before writing)
    if (await running("resumed", 16, 250)) {
      await click("pause-in", vis("#player-video").or(vis('#player-audio audio')).first());
      await glide(pos.x + (AR ? -220 : 220), pos.y + 60, 0.5);
    }
    // the sound alone again, as the visitor had it (the site opens a lesson with its video: owner 12-13 #7)
    const audioTab = vis("#media-source-tab-audio");
    if (SPLIT9) {
      await say("acct_9m", 0.55);
      if (await audioTab.count()) { await click("audio-in", audioTab, { t: at("acct_9m", "«صوتيات»", "Audio") }); await wait(700); }
      await say("acct_9_2", 0.5);
      await point("p-line", silaLine(), { t: started.acct_9_2 - 0.2 });
      await click("line", silaLine(), { t: at("acct_9_2", "نختار", "We choose", 0.3) });
      await click("note", vis('[data-transcript-segment-menu-action="note"]'), { t: at("acct_9_2", "«ملاحظة»", "Note") });
    } else {
    if (await audioTab.count()) { await click("audio-in", audioTab); await wait(700); }
    await say("acct_9", 0.4);
    await point("p-line", silaLine(), { t: at("acct_9", "السطر", "the same line") });
    await click("line", silaLine(), { t: at("acct_9", "نختار", "We choose", -0.4) });
    await click("note", vis('[data-transcript-segment-menu-action="note"]'), { t: at("acct_9", "«ملاحظة»", "Note") });
    }
    await settle(400);

    // 6. the account's tools
    await say("study_2", 0.3);
    const box = vis("#segment_note_content");
    await click("note-box", box, { t: at("study_2", "نكتب", "We write") });
    await type("type-note", NOTE[LANG], { gap: 0.075 });
    await say("study_3", 0.3);
    await click("note-save", vis('form:has(#segment_note_content) [type="submit"]'), { t: at("study_3", "«حفظ»", "Save") });
    await settle(500);
    await say("study_4", 0.4);
    await click("line-2", silaLine(), { t: at("study_4", "نفتح قائمته", "open its menu") });
    await click("bookmark", vis('[data-transcript-segment-menu-action="bookmark"]'), { t: at("study_4", "ونختار", "choose Save", 0.3) });
    await say("study_5");
    await point("p-tabs", vis("#media-tool-tab-transcript"), { t: at("study_5", "تبويبات", "tabs") });
    await click("tab-notes", vis("#media-tool-tab-notes"), { t: at("study_5", "«الملاحظات»", "Notes has") });
    await settle(300);
    const noteCard = vis('#panel-notes [data-controller="note-card"]');
    if (await noteCard.count()) await point("p-note", noteCard, { t: Math.max(now(), at("study_5", "نجد", "the note", 0.2)) });
    await click("tab-bookmarks", vis("#media-tool-tab-bookmarks"), { t: at("study_5", "«الإشارات", "Bookmarks has") });
    await settle(300);
    const saved = vis('#panel-bookmarks [data-controller="note-card"]');
    if (await saved.count()) await point("p-saved", saved, { t: Math.max(now(), at("study_5", "السطر", "the line we", 0.2)) });
    await say("study_5b", 0.3);
    await click("tab-notebook", vis("#media-tool-tab-notebook"), { t: at("study_5b", "«الكُنَّاشة»", "Notebook") });
    await settle(500);
    await say("study_6", 0.3);
    const ed = vis('[contenteditable="true"]');
    await click("notebook", ed, { t: at("study_6", "نكتبُ عنوانًا", "type a title") });
    const [title, ...points] = BOOK[LANG];
    await type("type-title", title, { gap: 0.09 });
    await page.keyboard.press("Enter");
    await click("bullets", vis('button[name="unordered-list"]'), { t: Math.max(now(), at("study_6", "قائمة", "bulleted")) });
    await glide(pos.x + (AR ? -280 : 280), pos.y + 260, 0.6);
    for (const [i, pt] of points.entries()) {
      await type(`type-point${i + 1}`, pt, { gap: 0.065 });
      if (i + 1 < points.length) await page.keyboard.press("Enter");
    }
    await wait(1200);
    await say("study_7", 0.3);
    await mark("notebook-saved");
    const watched = vis('[data-action="click->watched-progress#manualToggle"]');
    await say("study_8", 0.6);
    await point("p-watched", watched, { t: at("study_8", "زرٌّ", "a new button") });
    await say("study_9", 0.3);
    // (12-17 text: the click in the pause before «ليعرف», as the Arabic film places it; in English as "Click it" is said)
    await click("watched", watched, { t: at("study_9", "ليعرف", "to mark", -0.35) });
    await click("unwatched", watched, { t: at("study_9", "فاضغطه", "click it again") });
    // the side menu's new sections (folded: the rail then fits the window, no tooltip left behind by its scrolling)
    await say("menu_1", 0.8);
    const trigger = vis('[data-side-menu-target="desktopTrigger"]');
    await click("menu", trigger, { t: at("menu_1", "نفتح القائمة", "open the menu") });
    await wait(500);
    for (const [n, p, ar, en] of [["m-space", "study", "«مساحتي»", "My space"], ["m-notebooks", "notebooks", "الكُنَّاشات", "Notebooks"], ["m-notes", "notes", "والملاحظات", "Notes"], ["m-bookmarks", "bookmarks", "والإشاراتُ", "Bookmarks"], ["m-history", "history", "والسجلّ", "History"]]) {
      await point(n, rail(p), { t: at("menu_1", ar, en), still: true });
    }
    await say("menu_2", 0.3);
    await click("fold", vis('button[aria-controls="study-shortcuts"]'), { t: at("menu_2", "نطويها", "fold them") });
    await wait(400);
    for (const [n, p, ar, en] of [["m-speakers", "speakers", "المتحدثون", "Speakers"], ["m-channels", "channels", "والقنوات", "Channels"], ["m-playlists", "playlists", "وقوائمُ", "Playlists"], ["m-shorts", "shorts?from=menu", "والمقاطعُ", "Shorts"]]) {
      await point(n, rail(p), { t: at("menu_2", ar, en), still: true });
    }
    await say("menu_3", 0.4);
    await click("menu-close", trigger, { t: at("menu_3", "نغلق", "close the menu") });
    await glide(AR ? 880 : W - 880, 430, 0.8);
    clockOn = false;

    // 7. speakers, channels, playlists: each page's top search, scoped to it (owner 12-13)
    await say("people_1", 0.8);
    await railClick("speakers", "speakers", { t: at("people_1", "«المتحدثون»", "Speakers") });
    await settle(800);
    // (since 12-13 the film joins the people take at this click: the rest is not filmed here; TUT_ACCOUNT_TAIL=1 keeps it)
    if (env("TUT_ACCOUNT_TAIL", "0") !== "1") { await wait(2500); await mark("end"); return; }
    const q = vis('input[type="search"]#q, input[type="search"][name="q"]');
    await click("s-search", q, { t: at("people_1", "ونكتب", "type his") });
    await type("type-s", "الغامدي", { gap: 0.17 });
    await settle(1200);
    await say("people_2", 0.3);
    await click("him", vis(`main a[href="${L}/speakers/184"]`), { t: at("people_2", "ونفتح", "open his") });
    await settle(1000);
    const fav = () => page.locator("favorite-toggle button[aria-pressed]").filter({ visible: true }).first();
    for (const [n, tb, ar, en] of [["tab-media", "media", "مَوادُّهُ", "media"], ["tab-shorts", "shorts", "ومقاطعُه", "Shorts"], ["tab-playlists", "playlists", "وقوائمُ", "playlists"]]) {
      await click(n, vis(`a[data-scrollable-tabs-target="tab"][href*="tab=${tb}"]`), { t: at("people_2", ar, en) });
      await settle(300);
    }
    const searchBtn = () => vis('button[data-controller="global-search-trigger"]');
    const scope = () => page.locator("#global-search-overlay").getByText(T("البحث ضمن", "Searching within")).first();
    const ginput = () => page.locator('#global-search-overlay input[data-action*="global-search#search"]');
    const closeSearch = async (name, t = null) => {
      const x = vis('#global-search-overlay button[data-action*="close"], #global-search-overlay button[aria-label*="إغلاق"], #global-search-overlay button[aria-label*="Close"]');
      if (await x.count()) await click(name, x, { t }); else { await mark(name); await page.keyboard.press("Escape"); }
      await wait(500);
    };
    await say("people_3", 0.6);
    await click("p-gsearch", searchBtn(), { t: at("people_3", "نفتح البحث", "Open the search") });
    await wait(700);
    await point("p-scope", scope(), { t: at("people_3", "«البحث ضمن»", "Searching within") }).catch(() => {});
    await type("type-g", T("الخشوع", "الخشوع"), { gap: 0.2, t: at("people_3", "نبحث عن", "Let's search", 0.2) });
    await settle(1500);
    await mark("g-results", page.locator("#global-search-overlay .global-search-results-list").first());
    await say("people_4", 0.3);
    await point("p-g-first", page.locator("#global-search-overlay article.global-search-result-row").filter({ visible: true }).first(), { t: at("people_4", "نتائج", "Only his") }).catch(() => {});
    await closeSearch("g-close", at("people_4", "نغلق", "close the search"));
    // (a rehearsal's account may have him already: no click that would take him off)
    if (!(REHEARSE && (await fav().getAttribute("aria-pressed")) === "true")) await click("fav", fav(), { t: at("people_4", "«تفضيل»", "Favorite") });
    await railClick("speakers-2", "speakers", { t: at("people_4", "قائمة", "speakers list") });
    await settle(1200);
    await point("p-him", vis(`main a[href="${L}/speakers/184"]`), { hold: 0.4 });
    await say("people_5", 0.4);
    await railClick("channels", "channels", { t: at("people_5", "القنوات", "Channels") });
    await settle(800);
    await click("c-search", vis("#q"), { t: at("people_5", "نبحث", "search for") });
    await type("type-c", "زاد", { gap: 0.22 });
    await settle(1200);
    await click("zad", vis(`main a[href="${L}/channels/179"]`), { t: at("people_5", "ونفتح", "open its") });
    await settle(1000);
    if (!(REHEARSE && (await fav().getAttribute("aria-pressed")) === "true")) await click("c-fav", fav(), { t: at("people_5", "ونضيفها", "add it") });
    await click("c-gsearch", searchBtn(), { t: at("people_5", "والبحث", "The search", 0.2) });
    await wait(700);
    await point("c-scope", scope(), { t: at("people_5", "عليها", "limited to it") }).catch(() => {});
    await until(end("people_5", 0.4));
    await closeSearch("c-close");
    await say("people_6", 0.6);
    await railClick("playlists", "playlists", { t: at("people_6", "«قوائم", "Playlists") });
    await settle(800);
    await click("l-search", vis("#q"), { t: at("people_6", "نجد", "you find") });
    await type("type-l", "وتزودوا", { gap: 0.18 });
    await settle(1200);
    await click("programme", vis(`main a[href="${L}/playlists/${LIST}"]`), { t: at("people_6", "ومن أعلى", "and from the top", -0.6) });
    await settle(1000);
    await click("l-gsearch", searchBtn(), { t: at("people_6", "نبحث في", "you search", -0.2) });
    await wait(700);
    await point("l-scope", scope()).catch(() => {});
    await type("type-lg", "الصلاة", { gap: 0.2 });
    await settle(1500);
    await mark("l-results", page.locator("#global-search-overlay .global-search-results-list").first());
    // (the results held a moment before moving on, owner 12-13: "just blurring before showing the results")
    await wait(2200);
    await closeSearch("l-close");

    // 8. Shorts, from the home page's row
    await say("shorts_1", 0.6);
    await click("home", vis(`a[data-controller="tooltip"][href="${L}"]`), { t: at("shorts_1", "الرئيسية", "home page") });
    await settle(1500);
    const start = env("TUT_SHORT", null);
    if (start) await page.evaluate((h) => { for (const a of document.querySelectorAll(`a[href$="/shorts?from=home"]`)) a.setAttribute("href", h); }, `${L}/shorts?from=home&start=${start}`);
    const row = byText("main h2, main h3", T("مقاطع قصيرة", "Shorts"));
    await point("p-row", row, { t: at("shorts_1", "المقاطع", "some Shorts") });
    await click("shorts", page.locator(`a[href*="/shorts?from=home&start=${start ?? ""}"]`).filter({ visible: true }).first(), { t: at("shorts_1", "نفتح", "open one") });
    await settle(2500);
    await say("shorts_2", 0.4);
    const down = page.locator('button[data-action*="next"], button[aria-label*="التالي"], button[aria-label*="Next"]').filter({ visible: true }).first();
    if (await down.count()) await click("next-1", down, { t: at("shorts_2", "بهذا", "this arrow") });
    else { await mark("next-1"); await page.keyboard.press("ArrowDown"); }
    await wait(2500);
    await say("shorts_3", 0.6);
    const titles = page.locator("a.shorts-title").filter({ visible: true });
    let pick = null;
    for (let i = 0; i < (await titles.count()); i++) {
      const b = await titles.nth(i).boundingBox();
      if (b && b.y > 300 && b.y < H - 100) { pick = titles.nth(i); break; }
    }
    if (pick) await click("short-page", pick, { t: at("shorts_3", "عنوان", "title") });
    await settle(1500);
    // (its page settled a moment before the film fades to the next day)
    await until(free + 2.0);
    await mark("end");
  },

  // 7–8 again (12-13, GPT 6.3 Astra's review of the film: the channel's and the playlist's lines spoken as their actions
  // happen, a query in the channel's own search): the account signed in. (off camera: the browser as the account take
  // left it: its three tabs, Faqieh's page, the webmail and the lesson; the download button in Chrome's bar; the sheikh
  // and the channel not favourites yet) «المتحدثون» from the rail: the film cuts from the account take as its page
  // appears; the speakers, the sheikh's page and its scoped search, the channel, the playlist; Shorts.
  async people() {
    await go(`${L}`, 2500);
    const mail = await context.newPage();
    await mail.goto("https://mail.example.net/", { waitUntil: "domcontentloaded" });
    await mail.waitForTimeout(1500);
    await mail.locator("#row").click();
    await mail.waitForTimeout(600);
    page = await context.newPage();
    await go(lessonUrl("1537.3"), 4000);
    await downloadTranscript({ say: false });
    await wait(3000);
    for (const u of [`${L}/speakers/184`, `${L}/channels/179`]) {
      await go(u, 2000);
      const on = page.locator('favorite-toggle button[aria-pressed="true"]').filter({ visible: true }).first();
      if (await on.count()) { await on.click(); await wait(1500); }
    }
    await go(`${L}/media/${LESSON}?list=${LIST}&panel=transcript&t=1537.3`, 4000);
    await page.bringToFront();
    await focusPage();
    await mark("open");
    await say("people_1", 0.3);
    await railClick("seam-in", "speakers", { t: at("people_1", "«المتحدثون»", "Speakers") });
    await settle(800);
    const q = vis('input[type="search"]#q, input[type="search"][name="q"]');
    await click("s-search", q, { t: at("people_1", "ونكتب", "type his") });
    await type("type-s", "الغامدي", { gap: 0.17 });
    await settle(1200);
    await say("people_2", 0.3);
    await click("him", vis(`main a[href="${L}/speakers/184"]`), { t: at("people_2", "ونفتح", "open his") });
    await settle(1000);
    const fav = () => page.locator("favorite-toggle button[aria-pressed]").filter({ visible: true }).first();
    for (const [n, tb, ar, en] of [["tab-media", "media", "مَوادُّهُ", "media"], ["tab-shorts", "shorts", "ومقاطعُه", "Shorts"], ["tab-playlists", "playlists", "وقوائمُ", "playlists"]]) {
      await click(n, vis(`a[data-scrollable-tabs-target="tab"][href*="tab=${tb}"]`), { t: at("people_2", ar, en) });
      await settle(300);
    }
    const searchBtn = () => vis('button[data-controller="global-search-trigger"]');
    const scope = () => page.locator("#global-search-overlay").getByText(T("البحث ضمن", "Searching within")).first();
    const results = () => page.locator("#global-search-overlay .global-search-results-list").first();
    const closeSearch = async (name, t = null) => {
      const x = vis('#global-search-overlay button[data-action*="close"], #global-search-overlay button[aria-label*="إغلاق"], #global-search-overlay button[aria-label*="Close"]');
      if (await x.count()) await click(name, x, { t }); else { await mark(name); await page.keyboard.press("Escape"); }
      await wait(500);
    };
    await say("people_3", 0.6);
    await click("p-gsearch", searchBtn(), { t: at("people_3", "نفتح البحث", "Open the search") });
    await wait(700);
    await point("p-scope", scope(), { t: at("people_3", "«البحث ضمن»", "Searching within") }).catch(() => {});
    await type("type-g", "الخشوع", { gap: 0.2, t: at("people_3", "نبحث عن", "Let's search", 0.2) });
    await settle(1500);
    await mark("g-results", results());
    await say("people_4", 0.3);
    await point("p-g-first", page.locator("#global-search-overlay article.global-search-result-row").filter({ visible: true }).first(), { t: at("people_4", "نتائج", "Only his") }).catch(() => {});
    await closeSearch("g-close", at("people_4", "نغلق", "close the search"));
    await click("fav", fav(), { t: at("people_4", "«تفضيل»", "Favorite") });
    await railClick("speakers-2", "speakers", { t: at("people_4", "قائمة", "speakers list") });
    await settle(1200);
    await point("p-him", vis(`main a[href="${L}/speakers/184"]`), { hold: 0.4 });
    // the channel: found, opened, a favourite; then its own search, with a query
    await say("people_5", 0.4);
    await railClick("channels", "channels", { t: at("people_5", "القنواتُ", "Channels") });
    await settle(800);
    await click("c-search", vis("#q"), { t: at("people_5", "نبحث", "search for") });
    await type("type-c", "زاد", { gap: 0.22 });
    await settle(1200);
    await click("zad", vis(`main a[href="${L}/channels/179"]`), { t: at("people_5", "ونفتح", "open its") });
    await settle(1000);
    await click("c-fav", fav(), { t: at("people_5", "ونضيفها", "add it") });
    await say("people_5b", 0.4);
    await click("c-gsearch", searchBtn(), { t: at("people_5b", "والبحث", "The search", 0.3) });
    await wait(700);
    await point("c-scope", scope(), { t: at("people_5b", "عليها", "limited to it") }).catch(() => {});
    await type("type-cg", "الصلاة", { gap: 0.2, t: at("people_5b", "الصلاة", "prayer", -0.3) });
    await settle(1500);
    await mark("c-results", results());
    await wait(1600);
    await closeSearch("c-close");
    // the playlist: found by its title, opened; its own search
    await say("people_6", 0.5);
    await railClick("playlists", "playlists", { t: at("people_6", "«قوائم", "Playlists") });
    await settle(800);
    await click("l-search", vis("#q"), { t: at("people_6", "نجد", "you find") });
    await type("type-l", "وتزودوا", { gap: 0.18 });
    await settle(1200);
    await click("programme", vis(`main a[href="${L}/playlists/${LIST}"]`), { t: at("people_6", "ونفتحها", "and open it") });
    await settle(1200);
    await say("people_6b", 0.4);
    await click("l-gsearch", searchBtn(), { t: at("people_6b", "ومن أعلى", "From the top", 0.3) });
    await wait(700);
    await point("l-scope", scope(), { t: at("people_6b", "وحدها", "only") }).catch(() => {});
    await type("type-lg", "الصلة", { gap: 0.22, t: at("people_6b", "الصِّلة", "connection", -0.3) });
    await settle(1500);
    await mark("l-results", results());
    // (the results held a moment before moving on, owner 12-13: "just blurring before showing the results")
    await wait(2200);
    await closeSearch("l-close");

    // 8. Shorts, from the home page's row
    await say("shorts_1", 0.6);
    await click("home", vis(`a[data-controller="tooltip"][href="${L}"]`), { t: at("shorts_1", "الرئيسية", "home page") });
    await settle(1500);
    const start = env("TUT_SHORT", null);
    if (start) await page.evaluate((h) => { for (const a of document.querySelectorAll(`a[href$="/shorts?from=home"]`)) a.setAttribute("href", h); }, `${L}/shorts?from=home&start=${start}`);
    await point("p-row", byText("main h2, main h3", T("مقاطع قصيرة", "Shorts")), { t: at("shorts_1", "المقاطع", "some Shorts") });
    await click("shorts", page.locator(`a[href*="/shorts?from=home&start=${start ?? ""}"]`).filter({ visible: true }).first(), { t: at("shorts_1", "نفتح", "open one") });
    await settle(2500);
    await say("shorts_2", 0.4);
    const down = page.locator('button[data-action*="next"], button[aria-label*="التالي"], button[aria-label*="Next"]').filter({ visible: true }).first();
    if (await down.count()) await click("next-1", down, { t: at("shorts_2", "بهذا", "this arrow") });
    else { await mark("next-1"); await page.keyboard.press("ArrowDown"); }
    await wait(2500);
    await say("shorts_3", 0.6);
    const titles = page.locator("a.shorts-title").filter({ visible: true });
    let pick = null;
    for (let i = 0; i < (await titles.count()); i++) {
      const b = await titles.nth(i).boundingBox();
      if (b && b.y > 300 && b.y < H - 100) { pick = titles.nth(i); break; }
    }
    if (pick) await click("short-page", pick, { t: at("shorts_3", "عنوان", "title") });
    await settle(1500);
    // (its page settled a moment before the film fades to the next day)
    await until(free + 2.0);
    await mark("end");
  },

  // 9–11. the next day (the browser's zone past midnight: TUT_TZ): «مساحتي» → «متابعة الاستماع»; its saved things;
  // «السجل» by day, an entry deleted; the look and the language; the footer's pages; the recap
  async day2() {
    // (owner 12-17 "could it be better?": the next day starts as a person's does: a new tab, the site's address typed,
    // the account still signed in; the film comes to it from black)
    ORIGIN = HEADLESS ? { x: 0, y: 87 } : await page.evaluate(() => ({ x: 0, y: outerHeight - innerHeight }));
    const blank = page;
    const tabP = context.waitForEvent("page", { timeout: 15_000 });
    await X("key Control_L+t");
    await follow(await tabP);
    await blank.close();
    await wait(2000);
    await mark("open");
    await wait(900);
    await say("day2_1_1", 0.3);
    await say("day2_1a", 0.5);
    await clickUI("d2-address", UI.address.x, UI.address.y, { t: at("day2_1a", "نكتب", "We type", -0.3) });
    await wait(350);
    await typeUI("d2-type", "faqieh.com", { gap: 0.13 });
    await wait(350);
    await mark("d2-enter");
    await X("key Return");
    await page.waitForURL(/faqieh\.com/, { timeout: 20_000 });
    await settle(900);
    startClock();
    await point("p-account", vis(".side-menu-user"), { t: Math.max(now(), at("day2_1a", "حسابنا", "We're still")) }).catch(() => {});
    await say("day2_1_2", 0.4);
    await railClick("space", "study", { t: at("day2_1_2", "«مساحتي»", "My space") });
    await settle(1000);
    await say("day2_2", 0.3);
    await point("p-last", page.locator(`main a[href*="/media/${LESSON}"]`).first(), { t: at("day2_2", "آخر درس", "the last lesson") });
    await click("resume", page.locator(`main a[href*="/media/${LESSON}"]`).filter({ hasText: T("متابعة", "Resume") }).filter({ visible: true }).first(), { t: at("day2_2", "«متابعة", "Resume media") });
    await settle(1500);
    if (env("TUT_NO_SUBMIT", "0") !== "1") await autoplay("play", vis("#player-video").or(vis('[data-media-player-target="facade"]')).first());
    await glide(pos.x + (AR ? -200 : 200), pos.y + 100, 0.6);
    await listen(3.5);
    await say("day2_3", 0.3);
    await railClick("space-2", "study", { t: at("day2_3", "ونرجع", "Back in") });
    await settle(1000);
    for (const [n, p, ar, en] of [["notes", "notes", "الملاحظات", "notes"], ["bookmarks", "bookmarks", "والإشاراتُ", "bookmarks"], ["notebooks", "notebooks", "والكُنَّاشات", "notebooks"]]) {
      await point(n, vis(`main a[href="${L}/${p}"]`), { t: at("day2_3", ar, en) });
    }
    await say("day2_4", 0.4);
    await click("history", vis(`main a[href="${L}/history"]`), { t: at("day2_4", "«السجل»", "History") });
    await settle(1000);
    const heading = (ar, en) => page.locator("h2, h3, time, [role=heading], div, span").filter({ hasText: new RegExp(`^\\s*${T(ar, en)}\\s*$`) }).filter({ visible: true }).first();
    await point("p-today", heading("اليوم", "Today"), { t: at("day2_4", "اليوم", "today") });
    await point("yesterday", heading("أمس", "Yesterday"), { t: at("day2_4", "وأمس", "yesterday") });
    const card = page.locator("article, li, div").filter({ has: page.locator(`a[href$="/media/${NEXT}"]`) }).filter({ has: page.locator('button[data-action="annotation-delete#open"]') }).last();
    await point("p-minute", card, { t: at("day2_4", "الدقيقةُ", "the minute"), at: { x: AR ? 40 : -40, y: 70 } }).catch(() => {});
    await say("day2_5", 0.4);
    await point("entry", card, { t: at("day2_5", "أيَّ درس", "any lesson") });
    await click("trash", card.locator('button[data-action="annotation-delete#open"]').first(), { t: at("day2_5", "بزرِّ", "delete button") });
    const confirm = page.locator('dialog[open] [type="submit"], [role="dialog"] [type="submit"]').filter({ visible: true }).first();
    // (a dry run stops short of deleting)
    if (env("TUT_NO_SUBMIT", "0") === "1") { await point("delete", confirm); await page.keyboard.press("Escape"); }
    else await click("delete", confirm, { hold: 0.3 });
    await settle(900);
    // (the list without it, a moment, before the footer)
    await glide(AR ? 900 : W - 900, 300, 0.8);
    await wait(1200);
    // (10. the look and the language: left out, owner 12-17 "no need")
    // 11. the footer
    await say("more_1", 0.8);
    await scroll("down", 6000, { t: at("more_1", "أسفل", "At the bottom", -0.4), dur: 2.0 });
    for (const [n, host, ar, en] of [["store-apple", "apps.apple.com", "آيفون", "iPhone"], ["store-google", "play.google.com", "وأندرويد", "Android"], ["store-huawei", "appgallery.huawei.com", "آب غاليري", "AppGallery"]]) {
      const store = page.locator(`a[href*="${host}"]`).filter({ visible: true }).first();
      if (await store.count()) await point(n, store, { t: at("more_1", ar, en) });
    }
    await say("more_2", 0.4);
    await click("mcp", page.locator(`a[href="${L}/mcp"]`).filter({ visible: true }).last(), { t: at("more_2", "وصفحة", "A page", 0.3) });
    await settle(1500);
    await say("more_3", 0.6);
    await scroll("down-2", 6000, { t: at("more_3", "وصفحة", "And Contact", -0.6), dur: 1.4 });
    // (pointed at, not opened: its page shows the support address, and the films show no email but the examples)
    await point("contact", page.locator(`a[href="${L}/contact"]`).filter({ visible: true }).last(), { t: at("more_3", "تَواصَلْ", "Contact us") });
    await say("close_1", 1.0);
    await click("logo", vis(`header a[href="${L}"], a[href="${L}"]`), { t: at("close_1", "إذن", "So,", 0.4) });
    await settle(1200);
    await glide(AR ? 880 : W - 880, 430, 1.0);
    await say("close_2", 0.5);
    await until(free + 2.5);
    await mark("end");
  },
};

if (!HEADLESS) console.log("renderer at start:", await page.evaluate(() => { const c = document.createElement("canvas").getContext("webgl"); const d = c && c.getExtension("WEBGL_debug_renderer_info"); return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : String(c); }).catch((e) => e.message));
try {
  const run = takes[takeName];
  if (!run) throw new Error(`no take ${take}`);
  await mark("start");
  await run();
} catch (e) {
  if (e instanceof Stop) { console.log("stopped at", e.message); }
  else if (!(e instanceof Retake)) throw e;
  else {
  console.log(`retake: the video stalled at ${e.message}`);
  process.exitCode = 75;
  }
} finally {
  clockOn = false;
  save();
  xin?.stdin.end();
  await wait(500);
  await context.close();
  if (!process.env.TUT_PROFILE) fs.rmSync(profile, { recursive: true, force: true });
}
