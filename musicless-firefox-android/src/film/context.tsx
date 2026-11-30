import React, { createContext, useContext } from "react";
import { useVideoConfig } from "remotion";
import { buildTimeline, type Lang, type Timeline } from "../lib/timeline";
import { COPY, type Copy } from "./copy";
import { makeEdit, type Edit } from "./edit";
import { makeTimes, type Times } from "./times";

export type FilmProps = { lang: Lang };

/** The phone's screen as recorded: a Galaxy Note 20 (1080 × 2400). The top `status` pixels are its status bar,
 *  redrawn by the film (the recording's carries the owner's notifications). */
export const SCREEN = { w: 1080, h: 2400, status: 92, nav: 134 };

/** Where things sit in 9:16 (1080 × 1920); `u` scales from the 1080-pixel width. */
export const makeLayout = (W: number, H: number, lang: Lang) => {
  const rtl = lang === "ar";
  const u = W / 1080;
  const lh = rtl ? 1.42 : 1.14;
  // the phone at rest: screen scale (recorded px → film px), and where the screen's centre sits. The step heading
  // sits above it, the caption below it.
  const s = 0.575 * u;
  return {
    rtl, W, H, u, lh,
    phone: { s, cx: W / 2, cy: 272 * u + (SCREEN.h * s) / 2 },
    head: { top: 40 * u, height: 176 * u, band: 236 * u },
    caption: { top: 1738 * u, size: 38 * u, band: 1700 * u },
  };
};
export type Layout = ReturnType<typeof makeLayout>;

type Ctx = { lang: Lang; tl: Timeline; L: Layout; copy: Copy; dir: "rtl" | "ltr"; edit: Edit } & Times;
const FilmCtx = createContext<Ctx | null>(null);

export const FilmProvider: React.FC<FilmProps & { children: React.ReactNode }> = ({ lang, children }) => {
  const { width, height } = useVideoConfig();
  const tl = buildTimeline(lang);
  const copy = COPY[lang];
  const times = makeTimes(tl, copy.perks);
  const value: Ctx = { lang, tl, L: makeLayout(width, height, lang), copy, dir: copy.dir, edit: makeEdit(tl), ...times };
  return <FilmCtx.Provider value={value}>{children}</FilmCtx.Provider>;
};

export const useFilm = () => {
  const v = useContext(FilmCtx);
  if (!v) throw new Error("useFilm outside FilmProvider");
  return v;
};
