// A look at the tutorial's browser: Chrome in a window (its tab strip and address bar showing) on the whole virtual
// screen, faqieh.com loaded; prints the page's place on the screen.  DISPLAY=:N node capture/tut/probe.mjs <lang> <url>
import { chromium } from "playwright";
import fs from "node:fs";
const [lang = "ar", url = "https://faqieh.com/ar"] = process.argv.slice(2);
const W = Number(process.env.TUT_W ?? 1536), H = Number(process.env.TUT_H ?? 864), DPR = Number(process.env.TUT_DPR ?? 2);
const profile = fs.mkdtempSync("/tmp/tut-probe-");
if (process.env.PROBE_PROFILE) fs.cpSync(process.env.PROBE_PROFILE, profile, { recursive: true });
fs.mkdirSync(`${profile}/Default`, { recursive: true });
const prefsPath = `${profile}/Default/Preferences`;
const prefs = fs.existsSync(prefsPath) ? JSON.parse(fs.readFileSync(prefsPath, "utf8")) : {};
prefs.translate = { enabled: false };
prefs.translate_blocked_languages = ["ar", "en"];
prefs.credentials_enable_service = false;
prefs.profile = { ...(prefs.profile ?? {}), password_manager_enabled: false };
fs.writeFileSync(prefsPath, JSON.stringify(prefs));
const context = await chromium.launchPersistentContext(profile, {
  headless: false, locale: lang, env: { ...process.env, LANGUAGE: lang, LANG: lang === "ar" ? "ar_SA.UTF-8" : "en_US.UTF-8" }, viewport: null, colorScheme: "light",
  args: ["--window-position=0,0", `--window-size=${W},${H}`, `--force-device-scale-factor=${DPR}`, "--hide-scrollbars", "--disable-infobars",
    "--no-first-run", "--no-default-browser-check", `--lang=${lang}`, "--disable-blink-features=AutomationControlled"],
  ignoreDefaultArgs: ["--enable-automation"],
});
await context.addInitScript(() => { try { localStorage.setItem("pwa-install-snoozed-until", String(Date.now() + 30 * 864e5)); } catch {} });
const page = context.pages()[0] ?? (await context.newPage());
if (process.env.PROBE_FULL === "1") {
  const cdp = await context.newCDPSession(page);
  const { windowId } = await cdp.send("Browser.getWindowForTarget");
  await cdp.send("Browser.setWindowBounds", { windowId, bounds: { windowState: "fullscreen" } });
}
if (process.env.PROBE_MAX === "1") {
  const cdp = await context.newCDPSession(page);
  const { windowId } = await cdp.send("Browser.getWindowForTarget");
  await cdp.send("Browser.setWindowBounds", { windowId, bounds: { left: 0, top: 0, width: W, height: H } });
}
await page.goto(url, { waitUntil: "domcontentloaded" });
await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
await new Promise((r) => setTimeout(r, 3000));
await page.mouse.click(700, 740);
await new Promise((r) => setTimeout(r, 800));
console.log(JSON.stringify(await page.evaluate(() => ({ inner: [innerWidth, innerHeight], outer: [outerWidth, outerHeight], screen: [screen.width, screen.height], sx: screenX, sy: screenY, dpr: devicePixelRatio }))));
await new Promise((r) => setTimeout(r, Number(process.env.PROBE_HOLD ?? 1500)));
await context.close();
