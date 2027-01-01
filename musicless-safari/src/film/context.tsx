import React, { createContext, useContext } from "react";
import { useVideoConfig } from "remotion";
import { buildTimeline, type Lang, type Timeline } from "../lib/timeline";
import { COPY, type Copy } from "./copy";
import { makeTimes, type Times } from "./times";

export type FilmProps = { lang: Lang };

/** Where things sit in 4:5 (1080 × 1350, for the X and LinkedIn feeds) and 9:16 (1080 × 1920, for Shorts, Reels and
 *  Stories); `u` scales from the 1080-pixel short side. The width is the same in both, so the words keep their sizes;
 *  9:16 spends its extra height on room around them, and keeps what matters above the bottom fifth, where the apps
 *  lay their captions and buttons over the video. */
export const makeLayout = (W: number, H: number, lang: Lang) => {
  const rtl = lang === "ar";
  const tall = H / W > 1.5;
  const u = Math.min(W, H) / 1080;
  const lh = rtl ? 1.42 : 1.14;
  // the staff the notes ride, and the centre of the devices and of the player on it
  const stage = (tall ? 1130 : 945) * u;
  const devS = tall ? 0.84 : 0.8;
  return {
    rtl, W, H, u, lh, stage, tall,
    title: tall
      ? { lockTop: 250 * u, lockH: 110 * u, nowTop: 452 * u, now: 60 * u, safariTop: (rtl ? 516 : 522) * u, safari: 226 * u }
      : { lockTop: 120 * u, lockH: 96 * u, nowTop: 282 * u, now: 52 * u, safariTop: (rtl ? 330 : 336) * u, safari: 196 * u },
    devices: { s: devS * u, base: stage + (tall ? 158 : 150) * u, gap: (tall ? 40 : 44) * u, label: (tall ? 48 : 44) * u },
    staffGap: (tall ? 48 : 44) * u,
    // the player when it comes forward, and on paper
    player: { w: (tall ? 1000 : 940) * u, cy: stage },
    value: { top: (tall ? (rtl ? 492 : 522) : rtl ? 272 : 296) * u, size: 76 * u },
    // the headline, and the window below it that the player zooms inside
    toggle: tall
      ? { top: (rtl ? 300 : 320) * u, size: 76 * u, w: 980 * u, viewY: 620 * u, viewH: 820 * u, zoom: 2.25 }
      : { top: (rtl ? 150 : 170) * u, size: 76 * u, w: 980 * u, viewY: 470 * u, viewH: 770 * u, zoom: 2.25 },
    local: tall
      ? { top: (rtl ? 300 : 320) * u, size: 76 * u, cloudY: 820 * u, base: 1400 * u, s: devS * u, gap: 40 * u }
      : { top: (rtl ? 150 : 170) * u, size: 76 * u, cloudY: 610 * u, base: 1175 * u, s: devS * u, gap: 44 * u },
    // the end card: `rowBase` is the foot of the small devices
    outro: tall
      ? { lockTop: 440 * u, lockH: 165 * u, now: 660 * u, rowBase: 960 * u, rowS: 0.4 * u, rowGap: 76 * u, free: 1110 * u, url: 1262 * u, voiceY: H - 300 * u }
      : { lockTop: 226 * u, lockH: 150 * u, now: 428 * u, rowBase: 700 * u, rowS: 0.36 * u, rowGap: 70 * u, free: 842 * u, url: 985 * u, voiceY: H - 130 * u },
  };
};
export type Layout = ReturnType<typeof makeLayout>;

type FilmCtx = FilmProps & { tl: Timeline; L: Layout; copy: Copy; dir: "rtl" | "ltr" } & Times;
const Ctx = createContext<FilmCtx | null>(null);

export const FilmProvider: React.FC<FilmProps & { children: React.ReactNode }> = ({ lang, children }) => {
  const { width, height } = useVideoConfig();
  const tl = buildTimeline(lang);
  const value: FilmCtx = { lang, tl, L: makeLayout(width, height, lang), copy: COPY[lang], dir: lang === "ar" ? "rtl" : "ltr", ...makeTimes(tl) };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useFilm = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useFilm outside FilmProvider");
  return v;
};
