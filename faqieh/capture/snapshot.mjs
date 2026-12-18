// Snapshots live faqieh.com pages as self-contained documents the films render and animate.
//
//   node capture/snapshot.mjs [id ...]        # default: every page in pages.mjs
//
// Each page is opened signed in as the demo account and brought to its state; then its DOM (after the app's
// JavaScript has run) is saved with the app's compiled CSS, fonts and images downloaded locally, scripts
// removed, form values and scroll positions kept, and elements the film animates tagged with data-film.
// Output: public/dom/<id>/index.html, sharing public/dom/assets/.
import { chromium } from "playwright";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PAGES } from "./pages.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const BASE = process.env.FAQIEH_BASE_URL ?? "https://faqieh.com";
const AUTH = path.join(HERE, ".auth", "state.json");
const DOM = path.join(ROOT, "public", "dom");
const ASSETS = path.join(DOM, "assets");

const settle = async (page, waitFor) => {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {});
      if (waitFor) await page.waitForSelector(waitFor, { state: "visible", timeout: 30_000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(600);
      return;
    } catch (err) {
      if (attempt === 2) throw err;
      await page.waitForTimeout(1000);
    }
  }
};

const fetched = new Map();
/** Downloads a URL once into public/dom/assets/ and returns its file name. */
const asset = async (url) => {
  if (fetched.has(url)) return fetched.get(url);
  const ext = (path.extname(new URL(url).pathname) || ".bin").slice(0, 6);
  const name = crypto.createHash("sha1").update(url).digest("hex").slice(0, 16) + ext;
  const file = path.join(ASSETS, name);
  if (!fs.existsSync(file)) {
    const res = await fetch(url, { headers: { "User-Agent": "faqieh-launch-films" } });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    let body = Buffer.from(await res.arrayBuffer());
    if (ext === ".css") body = Buffer.from(await localiseCss(body.toString("utf8"), url));
    fs.writeFileSync(file, body);
  }
  fetched.set(url, name);
  return name;
};

/** Rewrites url(...) references in CSS to local copies (fonts, images). */
const localiseCss = async (css, base) => {
  const refs = [...css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)];
  for (const [, , ref] of refs) {
    if (ref.startsWith("data:") || ref.startsWith("#")) continue;
    const abs = new URL(ref, base).href;
    const name = await asset(abs);
    css = css.split(ref).join(name); // CSS files live beside their assets
  }
  return css;
};

const main = async () => {
  const wanted = process.argv.slice(2);
  const pages = wanted.length ? PAGES.filter((p) => wanted.includes(p.id)) : PAGES;
  fs.mkdirSync(ASSETS, { recursive: true });
  const browser = await chromium.launch();
  for (const spec of pages) {
    const context = await browser.newContext({
      storageState: spec.signedOut ? undefined : AUTH,
      locale: spec.locale ?? "ar",
      colorScheme: spec.theme ?? "light",
      reducedMotion: "reduce",
      viewport: spec.viewport ?? { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    await page.goto(BASE + spec.path, { waitUntil: "domcontentloaded" });
    await settle(page, spec.waitFor);
    // `prepare` may return boxes it measured on the way (e.g. where a tab is in another state of the page)
    let extra = {};
    if (spec.prepare) {
      extra = (await spec.prepare(page)) ?? {};
      await settle(page, spec.preparedWaitFor);
    }
    const { html, urls, boxes } = await page.evaluate((tags) => {
      // tag what the film animates
      for (const [name, spec] of Object.entries(tags ?? {})) {
        const [selector, text, all] = Array.isArray(spec) ? spec : [spec];
        const els = [...document.querySelectorAll(selector)].filter((e) => !text || e.textContent.includes(text));
        // one element: the first one on screen (a page can hold a hidden copy for another screen size first)
        const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        const one = els.find(shown) ?? els[0];
        (all ? els : one ? [one] : []).forEach((el, i) => el.setAttribute("data-film", all ? `${name}-${i}` : name));
      }
      // keep form values and scroll positions, which are not part of the markup
      document.querySelectorAll("input, textarea").forEach((el) => {
        if (el.value) el.setAttribute("value", el.value);
      });
      document.querySelectorAll("*").forEach((el) => {
        if (el.scrollTop > 0) el.setAttribute("data-film-scroll-top", String(el.scrollTop));
        if (el.scrollLeft !== 0) el.setAttribute("data-film-scroll-left", String(el.scrollLeft));
      });
      document.documentElement.setAttribute("data-film-window-scroll", String(window.scrollY));
      // where each tagged element sits (CSS px), so films can frame, clip and lift it
      const boxes = {};
      document.querySelectorAll("[data-film]").forEach((el) => {
        const r = el.getBoundingClientRect();
        boxes[el.getAttribute("data-film")] = { x: r.x, y: r.y, w: r.width, h: r.height };
      });
      // images: eager, at the resolution the page chose
      const urls = new Set();
      document.querySelectorAll("img").forEach((img) => {
        const src = img.currentSrc || img.src;
        if (src && !src.startsWith("data:")) {
          img.setAttribute("src", src);
          urls.add(src);
        }
        img.removeAttribute("srcset");
        img.removeAttribute("sizes");
        img.setAttribute("loading", "eager");
        img.removeAttribute("decoding");
      });
      document.querySelectorAll('link[rel="stylesheet"]').forEach((l) => {
        l.setAttribute("href", l.href);
        urls.add(l.href);
      });
      // no media loads from the network
      document.querySelectorAll("audio, video, source").forEach((el) => { el.removeAttribute("src"); el.removeAttribute("preload"); el.removeAttribute("autoplay"); });
      // nothing interactive or external survives
      document.querySelectorAll('script, noscript, link:not([rel="stylesheet"]), meta[http-equiv], .turbo-progress-bar, [data-turbo-temporary]').forEach((el) => el.remove());
      return { html: "<!doctype html>\n" + document.documentElement.outerHTML, urls: [...urls], boxes };
    }, spec.tag);

    let out = html;
    for (const url of urls) {
      const name = await asset(url);
      out = out.split(url.replaceAll("&", "&amp;")).join(`../assets/${name}`).split(url).join(`../assets/${name}`);
    }
    // inline styles may reference images too
    for (const [, , ref] of [...out.matchAll(/url\(\s*(&quot;|['"]?)([^'")&]+)\1\s*\)/g)]) {
      // url(#id) points into the page itself (an SVG's mask, filter or gradient): it stays as it is
      if (ref.startsWith("data:") || ref.startsWith("../assets/") || ref.startsWith("#")) continue;
      const name = await asset(new URL(ref, BASE).href);
      out = out.split(ref).join(`../assets/${name}`);
    }
    const dir = path.join(DOM, spec.id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), out);
    const index = path.join(ROOT, "src", "data", "dom.json");
    const all = fs.existsSync(index) ? JSON.parse(fs.readFileSync(index, "utf8")) : {};
    all[spec.id] = { viewport: spec.viewport ?? { width: 1440, height: 900 }, theme: spec.theme ?? "light", boxes: { ...extra, ...boxes } };
    fs.writeFileSync(index, JSON.stringify(all, null, 1));
    const left = [...out.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
    console.log(`${spec.id}: ${(out.length / 1024).toFixed(0)} KB, ${urls.length} assets${left.length ? `, still remote: ${left.slice(0, 3).join(" ")}` : ""}`);
    await context.close();
  }
  await browser.close();
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
