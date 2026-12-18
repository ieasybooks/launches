import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { DISPLAY, LATIN, UI } from "../../lib/fonts";
import { ease, lerp, ramp, useStage } from "../../lib/motion";
import { AndroidPhone, IPhone, Laptop, laptopGeometry } from "../../parts/devices";
import { clean, SpokenWords } from "../../parts/Kinetic";
import { Logo, Mark } from "../../parts/Logo";
import { cap, hasCap, Page, Screen } from "../../parts/Page";
import { C } from "../../theme";
import { useMain } from "../context";

// The same lesson on the web, an iPhone and an Android phone; then free, no ads; then the end card.

export const Devices: React.FC = () => {
  const { t } = useStage();
  const { T, W: win, L, text } = useMain();
  if (t < win.devices[0] || t > win.devices[1]) return null;
  const { W, H, u, rtl, P } = L;
  const appear = ramp(t, win.devices[0], 0.4);
  const out = ramp(t, win.devices[1] - 0.3, 0.3);
  const SW = (P ? 860 : 900) * u;
  const g = laptopGeometry(SW);
  const kWeb = ramp(t, T.web - 0.35, 0.6, ease.outQuint);
  const kIos = ramp(t, T.iphone - 0.25, 0.55, ease.outQuint);
  const kAnd = ramp(t, T.android - 0.25, 0.55, ease.outQuint);
  const android = hasCap("android-media");
  const pw = (P ? 300 : 250) * u;
  const ph = pw * (2622 / 1206);
  const aw = pw;
  const ah = android ? pw * (cap("android-media").px[1] / cap("android-media").px[0]) : ph;
  const lapX = (W - g.lidW) / 2;
  const lapY = P ? H * 0.12 : H * 0.17;
  const phoneTop = P ? lapY + g.totalH + 70 * u : lapY + g.totalH - ph * 0.62;
  const iosX = rtl ? lapX + g.lidW - pw * 0.55 : lapX - pw * 0.45;
  const andX = rtl ? lapX - aw * 0.45 : lapX + g.lidW - aw * 0.55;
  const label = (s: string, k: number, x: number, y: number) =>
    text ? <div style={{ position: "absolute", left: x - 150 * u, width: 300 * u, top: y, textAlign: "center", fontFamily: UI, fontWeight: 600, fontSize: 30 * u, color: C.primary, opacity: k }}>{s}</div> : null;
  return (
    <AbsoluteFill style={{ background: C.paper, opacity: appear * (1 - out) }}>
      <div style={{ position: "absolute", left: lapX, top: lapY, opacity: kWeb, transform: `translateY(${(1 - kWeb) * 60 * u}px)` }}>
        <Laptop screenW={SW}>
          <Page id="media-4748-desktop" w={SW} h={g.screenH} zoom={1.3} fx={700} fy={330} />
        </Laptop>
      </div>
      <div style={{ position: "absolute", left: iosX, top: phoneTop, opacity: kIos, transform: `translateY(${(1 - kIos) * 90 * u}px)` }}>
        <IPhone w={pw}>
          <Screen id="ios-media" />
        </IPhone>
      </div>
      {android && (
        <div style={{ position: "absolute", left: andX, top: phoneTop + (ph - ah) / 2, opacity: kAnd, transform: `translateY(${(1 - kAnd) * 90 * u}px)` }}>
          <AndroidPhone w={aw} h={ah}>
            <Screen id="android-media" />
          </AndroidPhone>
        </div>
      )}
      {label(L.rtl ? "الويب" : "Web", kWeb, W / 2, lapY + g.totalH + 26 * u)}
    </AbsoluteFill>
  );
};

export const Free: React.FC = () => {
  const { t } = useStage();
  const { T, W: win, L, tl, text, lang } = useMain();
  if (t < win.free[0] || t > win.free[1]) return null;
  const { W, H, u, rtl } = L;
  const appear = ramp(t, win.free[0], 0.4);
  const out = ramp(t, win.free[1] - 0.3, 0.28, ease.in);
  // AR «فقيه مجاني بالكامل، وبلا إعلانات.» → «مجاني بالكامل» / «بلا إعلانات»;
  // EN "فقيه is completely free, with no ads." → "Completely free" / "No ads"
  const words = tl.words("free").map((w) => ({ ...w, word: clean(w.word) }));
  const cap1 = (w: { word: string; at: number }, i: number) => (i === 0 ? { ...w, word: w.word[0].toUpperCase() + w.word.slice(1) } : w);
  const first = lang === "ar" ? words.slice(1, 3) : words.slice(2, 4).map(cap1);
  const second = lang === "ar" ? words.slice(3).map((w) => ({ ...w, word: w.word.replace(/^وبلا$/, "بلا") })) : words.slice(5).map(cap1);
  const pulse = 1 + 0.04 * Math.sin(Math.max(0, t - T.free) * 3);
  return (
    <AbsoluteFill style={{ background: C.paper, opacity: appear * (1 - out) }}>
      {text ? (
        <div style={{ position: "absolute", left: W * 0.06, right: W * 0.06, top: H / 2, transform: "translateY(-50%)", fontFamily: DISPLAY, lineHeight: 1.35, textAlign: "center" }}>
          <div style={{ fontSize: 132 * u, color: C.primary }}>
            <SpokenWords words={first} t={t} rtl={rtl} />
          </div>
          <div style={{ fontSize: 132 * u, color: C.accent }}>
            <SpokenWords words={second} t={t} rtl={rtl} />
          </div>
        </div>
      ) : (
        <div style={{ position: "absolute", left: W / 2 - 170 * u, top: H / 2 - 150 * u, transform: `scale(${pulse})` }}>
          <Mark size={340 * u} />
        </div>
      )}
    </AbsoluteFill>
  );
};

const BADGES = (lang: string) => [`badges/app-store-${lang}.svg`, `badges/google-play-${lang}.png`, `badges/appgallery-${lang}.png`];

export const Outro: React.FC = () => {
  const { t } = useStage();
  const { T, W: win, L, text, lang } = useMain();
  if (t < win.outro[0]) return null;
  const { W, H, u, rtl, P } = L;
  const appear = ramp(t, win.outro[0] + 0.02, 0.35);
  const logoW = (P ? 560 : 500) * u;
  const top = P ? H * 0.3 : H * 0.2;
  const badgeH = (P ? 92 : 84) * u;
  const tagline = lang === "ar" ? "ابحث في دروس العلماء ومحاضراتهم" : "Search the lessons and lectures of scholars";
  return (
    <AbsoluteFill style={{ background: C.paper, opacity: appear }}>
      <div style={{ position: "absolute", left: W / 2 - logoW / 2, top }}>
        <Logo k={lerp(0.55, 1, ramp(t, win.outro[0], 1.1, ease.linear))} width={logoW} />
      </div>
      {text && (
        <div dir={rtl ? "rtl" : "ltr"} style={{ position: "absolute", left: 0, right: 0, top: top + logoW * 0.37 + 34 * u, textAlign: "center", fontFamily: DISPLAY, fontSize: 54 * u, color: C.primary, opacity: ramp(t, win.outro[0] + 0.35, 0.5) }}>
          {tagline}
        </div>
      )}
      <div dir="ltr" style={{ position: "absolute", left: 0, right: 0, top: top + logoW * 0.37 + (text ? 150 : 90) * u, display: "flex", flexDirection: P ? "column" : "row", alignItems: "center", justifyContent: "center", gap: 26 * u }}>
        {BADGES(lang).map((b, i) => {
          const k = ramp(t, T.download - 0.15 + i * 0.14, 0.45, ease.outQuint);
          return <Img key={b} src={staticFile(b)} style={{ height: badgeH, opacity: k, transform: `translateY(${(1 - k) * 24 * u}px)` }} />;
        })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: (P ? 360 : 110) * u, textAlign: "center", fontFamily: LATIN, fontWeight: 700, fontSize: 46 * u, color: C.primary, opacity: ramp(t, T.account, 0.5), letterSpacing: 0.5 }}>
        faqieh.com
      </div>
    </AbsoluteFill>
  );
};
