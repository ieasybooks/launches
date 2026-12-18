import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import speakers from "../../data/speakers.json";
import { DISPLAY, LATIN, UI } from "../../lib/fonts";
import { ease, lerp, rand, ramp, soft, useStage } from "../../lib/motion";
import { clean, SpokenWords } from "../../parts/Kinetic";
import type { Drive } from "../../parts/LivePage";
import { Logo } from "../../parts/Logo";
import { cap, hasCap, Screen } from "../../parts/Page";
import { PagePlane } from "../../parts/Panel";
import { AndroidScreen, BrowserWindow, IPhoneScreen } from "../../parts/screens";
import { C } from "../../theme";
import { useFilm } from "../context";
import { followDrive } from "./Study";
import { Obj, path, type Pose, World } from "../world";

// After the sheikh's voice, still in the sunlit study: every speaker, the same lesson on every device, free, and the
// end card. (The study tools are in Study.tsx.)

const F = 1800;
const look = (x: number, y: number, z: number, s: number, extra: Partial<Pose> = {}): Partial<Pose> => ({ x, y, z, s, focus: z, rx: 0, ry: 0, rz: 0, ...extra });

// ── Every speaker ───────────────────────────────────────────────────────────────────────────────────────────
// The wall reaches well past the frame at its widest framing, so no edge of it is ever seen.
export const CENTRE_ID = 20;
const PITCH = 150;
export const D = 122;
// 17 rows fill 16:9 and 4:5; 9:16 is taller than the wall at its widest framing, so four more rows above and below are
// added after them (the first 17 rows keep their speakers, in the order they are dealt out from the centre).
export const CELLS = (() => {
  const rows = (from: number, to: number) => {
    const cells: { x: number; y: number; dist: number }[] = [];
    for (let r = from; r <= to; r++) {
      if (Math.abs(r) <= 8 && (from < -8 || to > 8)) continue;
      for (let c = -13; c <= 13; c++) {
        const x = (c + (Math.abs(r) % 2 ? 0.5 : 0)) * PITCH;
        const y = r * PITCH * 0.87;
        cells.push({ x, y, dist: Math.hypot(x, y) });
      }
    }
    return cells.sort((a, b) => a.dist - b.dist);
  };
  const cells = [...rows(-8, 8), ...rows(-12, 12)];
  const centre = speakers.find((s) => s.id === CENTRE_ID)!;
  const rest = speakers.filter((s) => s.id !== CENTRE_ID);
  return cells.map((cell, i) => ({ ...cell, speaker: i === 0 ? centre : rest[(i - 1) % rest.length] }));
})();

export const Gallery: React.FC = () => {
  const { t } = useStage();
  const { T, W, H, u, P, text, rtl, lang } = useFilm();
  const from = T.sheikhEnd - 0.1;
  const to = T.watch - 1.75; // gone before the lesson's page rises for «شاهِد الدروس»
  if (t < from || t > to + 0.5) return null;
  const cam = path([
    { t: from, pose: look(0, 0, 0, 4.4) },
    { t: T.scale + 1.7, pose: look(-20, 18, 0, 0.74, { ry: 1.5, rx: 1.5 }) },
    { t: to + 0.5, pose: look(-46, 26, 0, 0.71, { ry: 2.5, rx: 2 }) },
  ])(t);
  const appear = ramp(t, from, 0.35);
  const out = ramp(t, to - 0.3, 0.75);
  const count = (n: number, at: number) => Math.round(n * ease.out(ramp(t, at, 0.8, ease.linear)));
  const k1 = ramp(t, T.speakers - 0.1, 0.45, ease.outQuint);
  const k2 = ramp(t, T.million - 0.1, 0.45, ease.outQuint);
  const k3 = ramp(t, T.hours - 0.1, 0.45, ease.outQuint);
  const band = text ? ramp(t, T.speakers - 0.3, 0.5) : 0;
  const stats =
    lang === "ar"
      ? [
          { k: k1, value: `+${count(200, T.speakers)}`, label: "متحدث", ltr: true },
          { k: k2, value: "قرابة مليون", label: "مادة", ltr: false },
          { k: k3, value: `+${count(100, T.hours)}`, label: "ألف ساعة مفرّغة", ltr: true },
        ]
      : [
          { k: k1, value: `${count(200, T.speakers)}+`, label: "speakers", ltr: true },
          { k: k2, value: "~1M", label: "media", ltr: true },
          { k: k3, value: `${count(100, T.hours)}K+`, label: "transcribed hours", ltr: true },
        ];
  return (
    <AbsoluteFill style={{ opacity: appear * (1 - out) }}>
      <World cam={cam} W={W} H={H} f={F}>
        {CELLS.map((c, i) => {
          const show = i === 0 ? 1 : ramp(t, from + 0.2 + (c.dist / 2400) * 1.4 + rand(i) * 0.15, 0.4, ease.out);
          if (show <= 0) return null;
          // only the photos in (or just outside) the frame: hundreds of 3D layers off screen can leave a frame half-drawn
          if (Math.abs(c.x - cam.x) * cam.s > W / 2 + D * cam.s + 260 || Math.abs(c.y - cam.y) * cam.s > H / 2 + D * cam.s + 200) return null;
          return (
            <Obj key={i} x={c.x} y={c.y} z={0} w={D} h={D} s={lerp(0.7, 1, show)} opacity={show} flat>
              <div style={{ width: D, height: D, borderRadius: "50%", overflow: "hidden", border: `4px solid ${i === 0 ? C.accent : "#fff"}`, boxShadow: "0 10px 26px rgba(20,60,50,0.2)", background: C.muted, boxSizing: "border-box" }}>
                <Img src={staticFile(`images/speakers/${c.speaker.id}.webp`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            </Obj>
          );
        })}
      </World>
      {text && (
        <div
          dir={rtl ? "rtl" : "ltr"}
          style={{
            position: "absolute", left: 0, right: 0, top: H / 2, transform: `translateY(-50%) scaleY(${lerp(0.6, 1, band)})`, opacity: band,
            display: "flex", flexDirection: P ? "column" : "row", alignItems: "center", justifyContent: "center", gap: (P ? 40 : 56) * u,
            // measured by ink: the numbers' tops and the labels' bottoms sit 3 px low in the band at 46/46
            padding: `${(P ? 70 : 43) * u}px ${60 * u}px ${(P ? 70 : 49) * u}px`, background: "rgba(246,249,248,0.93)",
            boxShadow: `0 ${20 * u}px ${60 * u}px rgba(20,60,50,0.14)`,
          }}
        >
          {stats.map((s, i) => (
            <React.Fragment key={i}>
              {i > 0 && !P && <div style={{ width: 2 * u, height: 110 * u, background: "rgba(0,82,83,0.14)", opacity: soft(s.k) }} />}
              <div style={{ textAlign: "center", minWidth: 360 * u, opacity: soft(s.k), transform: `translateY(${(1 - s.k) * 26 * u}px)` }}>
                {/* the same box for every value (the numerals' line, 115): the columns are equal, so every label sits
                    on one line and the Arabic value's ink centres within 2 px of the numerals' (measured in a still) */}
                <div style={{ height: 115 * u, fontFamily: s.ltr ? LATIN : DISPLAY, fontWeight: 700, fontSize: (s.ltr ? 100 : 84) * u, lineHeight: 1.15, color: C.primary, whiteSpace: "nowrap" }}>
                  {s.ltr ? <bdi dir="ltr">{s.value}</bdi> : s.value}
                </div>
                <div style={{ fontFamily: UI, fontSize: 32 * u, color: C.sub, marginTop: 4 * u }}>{s.label}</div>
              </div>
            </React.Fragment>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ── The same lesson everywhere ─────────────────────────────────────────────────────────────────────────────
/** In the browser the whole page shows, comments included: written for the film (parts/comments.ts), never real. */
// the lesson just watched, its transcript on the 5:20 line; set on every frame, so every render tab shows the same scroll
const devicesDrive: Drive = followDrive(238); // 1597 at 3:58: Umm Ma'bad's description, the line the page was captured on

/** Where the three devices stand (centres, world px; each rises the last ~120 px into place), the phones' width, and
 *  the camera's scale and height. 16:9: the browser between the phones. 9:16: the browser above, the phones side by
 *  side below it, as large as the width allows. 4:5: the phones in front of the browser's lower corners. */
const LAYOUTS = {
  "16x9": { web: { x: 0, y: -40 }, phone: { x: 700, y: 170 }, pw: 300, s: 0.8, y: 20, label: 30 },
  "9x16": { web: { x: 0, y: -480 }, phone: { x: 262, y: 547 }, pw: 440, s: 0.79, y: 37, label: 38 },
  "4x5": { web: { x: 0, y: -130 }, phone: { x: 450, y: 300 }, pw: 340, s: 0.74, y: 76, label: 34 },
};

/** The lesson on each device: the web page (a live snapshot, at `url`), the iPhone and Android captures. The main film's
 *  by default; the مشايخ film shows its own lesson. `drive` animates the web page (default: its transcript held). */
export type DeviceShots = { web: string; url: string; ios: string; iosSrc: string; android: string; drive?: Drive };

export const Devices: React.FC<{ shots?: DeviceShots }> = ({ shots }) => {
  const { t } = useStage();
  const { T, W, H, text, rtl, shape } = useFilm();
  const from = T.devices - 0.5;
  const to = T.free - 0.45; // gone before «مجاني» lands
  if (t < from || t > to + 0.4) return null;
  const L = LAYOUTS[shape];
  const BW = 1280;
  const BH = 46 * (BW / 1500) + (BW * 900) / 1440;
  const pw = L.pw;
  const ph = pw * (2622 / 1206);
  // the phones in the film's language (capture/ios/run.sh and capture/android/run.sh with FAQIEH_LOCALE)
  const sfx = rtl ? "" : "-en";
  const S: DeviceShots = shots ?? {
    web: rtl ? "media-devices" : "media-devices-en", url: `faqieh.com/${rtl ? "ar" : "en"}/media/1597`,
    ios: `ios-media${sfx}`, iosSrc: `capture/ios-media${sfx}.png` /* the app shows no comments on media pages (since 2026-12) */,
    android: `android-media${sfx}`,
  };
  const android = hasCap(S.android);
  const ah = android ? pw * (cap(S.android).px[1] / cap(S.android).px[0]) : ph;
  const cam = path([
    { t: from, pose: look(0, L.y + 20, 0, L.s * 1.05, { ry: -5, rx: 2 }) },
    { t: to + 0.4, pose: look(0, L.y, 0, L.s, { ry: 5, rx: 1.5 }) },
  ])(t);
  const kWeb = ramp(t, Math.min(T.web - 0.4, T.devices - 0.2), 0.8, ease.outQuint); // rises once the study view has left
  const kIos = ramp(t, T.iphone - 0.3, 0.65, ease.outQuint);
  const kAnd = ramp(t, T.android - 0.3, 0.65, ease.outQuint);
  const appear = ramp(t, from, 0.4);
  const out = ramp(t, to - 0.1, 0.4);
  const side = rtl ? 1 : -1; // in Arabic the iPhone, named first, is on the right
  const label = (s: string, k: number, w: number) =>
    text ? <div style={{ width: w, marginTop: 26, textAlign: "center", fontFamily: UI, fontWeight: 600, fontSize: L.label, color: C.primary, opacity: soft(k) }}>{s}</div> : null;
  return (
    <AbsoluteFill style={{ opacity: appear * (1 - out) }}>
      <World cam={cam} W={W} H={H} f={F}>
        <Obj x={L.web.x} y={lerp(L.web.y + 120, L.web.y, kWeb)} z={-160} w={BW} h={BH + 70} opacity={soft(kWeb)} flat>
          <BrowserWindow w={BW} url={S.url}>
            <PagePlane id={S.web} width={BW} drive={S.drive ?? devicesDrive} />
          </BrowserWindow>
          {label(rtl ? "الويب" : "Web", kWeb, BW)}
        </Obj>
        <Obj x={side * L.phone.x} y={lerp(L.phone.y + 130, L.phone.y, kIos)} z={140} ry={-side * 10} w={pw * 1.09} h={ph * 1.09 + 70} opacity={soft(kIos)} flat>
          <IPhoneScreen w={pw}>
            <Screen id={S.ios} src={S.iosSrc} />
          </IPhoneScreen>
          {label(rtl ? "آيفون" : "iPhone", kIos, pw * 1.09)}
        </Obj>
        {android && (
          <Obj x={-side * L.phone.x} y={lerp(L.phone.y + 130, L.phone.y, kAnd)} z={140} ry={side * 10} w={pw * 1.09} h={ah * 1.09 + 70} opacity={soft(kAnd)} flat>
            <AndroidScreen w={pw} h={ah}>
              <Screen id={S.android} />
            </AndroidScreen>
            {label(rtl ? "أندرويد" : "Android", kAnd, pw * 1.09)}
          </Obj>
        )}
      </World>
    </AbsoluteFill>
  );
};

// ── Free, no ads ───────────────────────────────────────────────────────────────────────────────────────────
export const Free: React.FC = () => {
  const { t } = useStage();
  const { T, W, H, u, P, tl, text, rtl, lang } = useFilm();
  const from = T.free - 0.5;
  const to = T.cta - 0.3;
  if (t < from || t > to + 0.3) return null;
  const words = tl.words("free").map((w) => ({ ...w, word: clean(w.word) }));
  const cap1 = (w: { word: string; at: number }, i: number) => (i === 0 ? { ...w, word: w.word[0].toUpperCase() + w.word.slice(1) } : w);
  const first = lang === "ar" ? words.slice(1, 3) : words.slice(2, 4).map(cap1);
  const second = lang === "ar" ? words.slice(3).map((w) => ({ ...w, word: w.word.replace(/^وبلا$/, "بلا") })) : words.slice(5).map(cap1);
  const appear = ramp(t, from, 0.4);
  const out = ramp(t, to - 0.25, 0.3, ease.in);
  const size = (P && !rtl ? 112 : 138) * u; // «Completely free» on one line in portrait
  return (
    <AbsoluteFill style={{ opacity: appear * (1 - out) }}>
      {text ? (
        <div style={{ position: "absolute", left: W * 0.06, right: W * 0.06, top: H / 2, transform: `translateY(-50%) scale(${lerp(1, 1.03, ramp(t, from, to - from, ease.linear))})`, textAlign: "center", fontFamily: DISPLAY, lineHeight: 1.3 }}>
          <div style={{ fontSize: size, color: C.primary }}>
            <SpokenWords words={first} t={t} rtl={rtl} dur={0.6} />
          </div>
          <div style={{ fontSize: size, color: C.accent, marginTop: 10 * u }}>
            <SpokenWords words={second} t={t} rtl={rtl} dur={0.6} />
          </div>
        </div>
      ) : (
        <div style={{ position: "absolute", left: W / 2 - 300 * u, top: H / 2 - 120 * u, opacity: 0.95 }}>
          <Logo width={600 * u} />
        </div>
      )}
    </AbsoluteFill>
  );
};

// ── The end card ───────────────────────────────────────────────────────────────────────────────────────────
// The badges read in the film's language: App Store first, so on the right in Arabic.
export const BADGES = (lang: string) => [`badges/app-store-${lang}.svg`, `badges/google-play-${lang}.png`, `badges/appgallery-${lang}.png`];
/** Per shape: the logo's top (share of the height) and width, the badges stacked or in a row and their height, and
 *  faqieh.com's distance from the bottom. 4:5 has the height for a column of badges only with faqieh.com over them,
 *  so its badges are in a row, as in 16:9. */
export const END = {
  "16x9": { top: 0.17, logo: 540, column: false, badge: 86, site: 104 },
  "9x16": { top: 0.3, logo: 600, column: true, badge: 92, site: 360 },
  "4x5": { top: 0.2, logo: 560, column: false, badge: 80, site: 200 },
};
export const End: React.FC = () => {
  const { t } = useStage();
  const { T, W, H, u, P, text, lang, rtl, shape } = useFilm();
  const from = T.cta - 0.4;
  if (t < from) return null;
  const L = END[shape];
  const appear = ramp(t, from, 0.5);
  const settle = ramp(t, from, 1.6, ease.outQuint);
  const logoW = L.logo * u;
  const top = H * L.top;
  // the card settles down into place: moved by `top`, its last pixel came in as a single-frame step of everything once
  // it looked still; a transform on each part moves it smoothly (one on the whole card was redrawn seconds later)
  const rise = `translateY(${((1 - settle) * 30 * u).toFixed(3)}px)`;
  const tagline = lang === "ar" ? "ابحث في دروس العلماء ومحاضراتهم" : "Search the lessons and lectures of scholars";
  return (
    <AbsoluteFill style={{ opacity: appear }}>
      <div style={{ position: "absolute", left: W / 2 - logoW / 2, top, transform: `${rise} scale(${lerp(0.96, 1, settle)})` }}>
        <Logo width={logoW} />
      </div>
      {text && (
        <div dir={rtl ? "rtl" : "ltr"} style={{ position: "absolute", left: 0, right: 0, top: top + logoW * 0.37 + 38 * u, textAlign: "center", textWrap: "balance", fontFamily: DISPLAY, fontSize: (P && !rtl ? 44 : 56) * u, color: C.primary, opacity: ramp(t, from + 0.4, 0.5), transform: rise }}>
          {tagline}
        </div>
      )}
      <div dir={rtl ? "rtl" : "ltr"} style={{ position: "absolute", left: 0, right: 0, top: top + logoW * 0.37 + (text ? 160 : 100) * u, display: "flex", flexDirection: L.column ? "column" : "row", alignItems: "center", justifyContent: "center", gap: 28 * u, transform: rise }}>
        {BADGES(lang).map((b, i) => {
          const k = ramp(t, T.download - 0.15 + i * 0.14, 0.45, ease.outQuint);
          return <Img key={b} src={staticFile(b)} style={{ height: L.badge * u, opacity: soft(k), transform: `translateY(${(1 - k) * 24 * u}px)` }} />;
        })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: L.site * u, textAlign: "center", opacity: ramp(t, T.account - 0.1, 0.5) }}>
        <span style={{ fontFamily: LATIN, fontWeight: 700, fontSize: 48 * u, color: C.primary, letterSpacing: 0.5 }}>faqieh.com</span>
      </div>
    </AbsoluteFill>
  );
};
