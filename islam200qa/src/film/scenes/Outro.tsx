import React from "react";
import { Img, staticFile } from "remotion";
import { PLEX, PLEX_MEDIUM, PLEX_SEMI } from "../../lib/fonts";
import { clamp, ease, ramp, spr, useStage } from "../../lib/motion";
import { useFilm } from "../context";
import { AppIcon } from "../parts/Brand";
import { arDigits, Line } from "../parts/Line";
import { NIGHT_ACC, NIGHT_INK, NIGHT_INK2 } from "../theme";

// Free, each phrase on its word; then the end card at night: the 2022 icon turns into the 2026 icon, the name,
// the three official store badges as each store is named (App Store first), and the website.

export const Free: React.FC = () => {
  const { T, L } = useFilm();
  const { t } = useStage();
  if (t < T.free - 0.5 || t > T.cta + 0.3) return null;
  const out = ramp(t, T.cta - 0.45, 0.4, ease.inOut);
  const k = (at: number) => spr(t, at - 0.1, { damping: 16, stiffness: 180 });
  const S = { font: PLEX_SEMI, size: 96, color: NIGHT_INK, out };
  return (
    <>
      <Line y={L.cy - 170} k={k(T.freeWord)} {...S}>مجاني بالكامل</Line>
      <Line y={L.cy - 10} k={k(T.ads)} {...S}>بلا إعلانات</Line>
      <Line y={L.cy + 150} k={k(T.account)} {...S}>بلا حساب</Line>
    </>
  );
};

const BADGES = [
  { file: "badges/app-store-ar.svg", ratio: 119.664 / 40 },
  { file: "badges/google-play-ar.png", ratio: 564 / 168 },
  { file: "badges/appgallery-ar.png", ratio: 400 / 120 },
];

export const Outro: React.FC = () => {
  const { T, L } = useFilm();
  const { t } = useStage();
  const a = T.cta - 0.35;
  if (t < a) return null;
  const v = L.v;
  // the card's rows: icon, name, book, badges (their top), website
  const Y = { icon: v(600, 405), name: v(910, 680), book: v(1005, 768), badges: v(1170, 860), url: v(1400, 1068) };
  const size = v(400, 330);
  // the icon: 2022's comes in, then becomes 2026's
  const icon = spr(t, a, { damping: 16, stiffness: 150 });
  const turn = ramp(t, T.cta + 0.35, 1.0, ease.inOut);
  const name = ramp(t, T.cta + 0.6, 0.5);
  const badgeAt = [T.appstore, T.play2, T.gallery];
  const url = spr(t, T.web - 0.2, { damping: 16, stiffness: 140 });
  const H = v(82, 78);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", inset: 0, opacity: clamp(icon * 1.5), transform: `translateY(${(1 - icon) * 40}px) scale(${0.92 + 0.08 * icon})`, transformOrigin: `540px ${Y.icon}px` }}>
        <AppIcon which="y2022" x={540} y={Y.icon} size={size} style={{ opacity: 1 - turn, transform: `scale(${1 - 0.06 * Math.sin(turn * Math.PI)})` }} />
        {turn > 0 && <AppIcon which="y2026" x={540} y={Y.icon} size={size} style={{ opacity: turn, transform: `scale(${1 - 0.06 * Math.sin(turn * Math.PI)})` }} />}
      </div>
      <Line y={Y.name} k={name} font={PLEX_SEMI} size={v(76, 70)} color={NIGHT_INK}>
        الإسلام في {arDigits(200)} سؤال وجواب
      </Line>
      <Line y={Y.book} k={ramp(t, T.cta + 0.8, 0.5)} font={PLEX} size={v(40, 37)} color={NIGHT_INK2}>
        أعلام السنة المنشورة، بشرح الشيخ إبراهيم رفيق
      </Line>
      <div style={{ position: "absolute", left: 0, right: 0, top: Y.badges, display: "flex", direction: "rtl", gap: 20, justifyContent: "center" }}>
        {BADGES.map((bd, i) => {
          const k = spr(t, badgeAt[i]! - 0.12, { damping: 16, stiffness: 220 });
          return (
            <Img key={bd.file} src={staticFile(bd.file)} style={{ height: H, width: H * bd.ratio, display: "block", opacity: clamp(ramp(t, badgeAt[i]! - 0.12, 0.2)), transform: `translateY(${(1 - k) * 18}px) scale(${0.9 + 0.1 * k})` }} />
          );
        })}
      </div>
      <Line y={Y.url} k={url} font={PLEX_MEDIUM} size={v(50, 46)} color={NIGHT_ACC} style={{ direction: "ltr" }}>
        islam200qa.ieasybooks.com
      </Line>
    </div>
  );
};
