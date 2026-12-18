// Captures the live faqieh.com UI as sharp stills for the films.
//
//   node capture/capture.mjs [shot-id ...]      # default: every shot in shots.mjs
//
// Signs in once with the demo account from the ignored launches/.env (FAQIEH_DEMO_EMAIL,
// FAQIEH_DEMO_PASSWORD), keeps the session in capture/.auth/, and writes PNGs to capture/raw/.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SHOTS, VIEWPORTS } from "./shots.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const BASE = process.env.FAQIEH_BASE_URL ?? "https://faqieh.com";
const AUTH = path.join(HERE, ".auth", "state.json");
const OUT = path.join(HERE, "raw");

const loadEnv = () => {
  for (const file of [path.join(ROOT, ".env"), path.join(ROOT, "..", ".env")]) {
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, "utf8").split("\n")) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
    }
  }
};

// Waits for the network, fonts and images. Turbo can replace the page once after load, which
// destroys the evaluation context, so the wait is retried on the new document.
const settle = async (page, waitFor) => {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {});
      if (waitFor) await page.waitForSelector(waitFor, { state: "visible", timeout: 30_000 });
      // Lazy images below the fold never load, so only on-screen images are awaited (capped at 10 s).
      await page.evaluate(async () => {
        await document.fonts.ready;
        const onScreen = (img) => {
          const r = img.getBoundingClientRect();
          return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
        };
        const pending = [...document.images].filter((img) => !img.complete && onScreen(img));
        await Promise.race([
          Promise.all(pending.map((img) => new Promise((r) => { img.onload = img.onerror = r; }))),
          new Promise((r) => setTimeout(r, 10_000)),
        ]);
      });
      await page.waitForTimeout(500);
      return;
    } catch (err) {
      if (attempt === 2) throw err;
      await page.waitForTimeout(1000);
    }
  }
};

const signIn = async (browser) => {
  const context = await browser.newContext({ locale: "ar", viewport: VIEWPORTS.desktop.viewport });
  const page = await context.newPage();
  await page.goto(`${BASE}/ar/users/sign_in`);
  await page.click('[data-action="click->auth-steps#showEmailForm"]');
  await page.fill('input[name="user[email]"]', process.env.FAQIEH_DEMO_EMAIL);
  await page.fill('input[name="user[password]"]', process.env.FAQIEH_DEMO_PASSWORD);
  await Promise.all([page.waitForURL((url) => !url.pathname.includes("sign_in"), { timeout: 30_000 }), page.keyboard.press("Enter")]);
  fs.mkdirSync(path.dirname(AUTH), { recursive: true });
  await context.storageState({ path: AUTH });
  await context.close();
};

const main = async () => {
  loadEnv();
  const wanted = process.argv.slice(2);
  const shots = wanted.length ? SHOTS.filter((s) => wanted.includes(s.id)) : SHOTS;
  fs.mkdirSync(OUT, { recursive: true });

  const browser = await chromium.launch();
  if (!fs.existsSync(AUTH)) await signIn(browser);

  for (const shot of shots) {
    const vp = VIEWPORTS[shot.viewport];
    const context = await browser.newContext({
      storageState: shot.signedOut ? undefined : AUTH,
      locale: shot.locale ?? "ar",
      colorScheme: shot.theme ?? "light",
      reducedMotion: "reduce",
      viewport: vp.viewport,
      deviceScaleFactor: vp.scale,
      isMobile: vp.mobile ?? false,
      hasTouch: vp.mobile ?? false,
      userAgent: shot.userAgent ?? vp.userAgent,
    });
    const page = await context.newPage();
    const started = Date.now();
    await page.goto(BASE + shot.path, { waitUntil: "domcontentloaded" });
    await settle(page, shot.waitFor);
    if (shot.prepare) {
      await shot.prepare(page);
      await settle(page, shot.preparedWaitFor);
    }
    const file = path.join(OUT, `${shot.id}.png`);
    // Element boxes in CSS px, so the films can place overlays (typing, cursor, highlights) on the real UI.
    // Measured right before the screenshot; a late layout shift is caught by measuring twice.
    const measure = (specs) =>
      page.evaluate((specs) => {
        const out = {};
        for (const [name, spec] of Object.entries(specs)) {
          const [selector, text] = Array.isArray(spec) ? spec : [spec];
          const el = [...document.querySelectorAll(selector)].find((e) => !text || e.textContent.includes(text));
          if (!el) continue;
          const r = el.getBoundingClientRect();
          out[name] = { x: r.x, y: r.y, w: r.width, h: r.height };
        }
        return out;
      }, specs);
    const before = shot.measure ? await measure(shot.measure) : null;
    await page.screenshot({ path: file, fullPage: shot.fullPage ?? false });
    if (shot.measure) {
      const after = await measure(shot.measure);
      if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error(`${shot.id}: layout moved during the screenshot`);
      fs.writeFileSync(file.replace(/\.png$/, ".json"), JSON.stringify({ viewport: vp.viewport, scale: vp.scale, boxes: after }, null, 1));
    }
    console.log(`${shot.id}: ${path.relative(ROOT, file)} (${((Date.now() - started) / 1000).toFixed(1)} s)`);
    await context.close();
  }
  await browser.close();
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
