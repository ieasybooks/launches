import React, { createContext, useContext } from "react";
import { useVideoConfig } from "remotion";
import type { Lang, Timeline } from "../lib/timeline";
import { mainTimeline } from "./plan";
import { makeTimes, type Times } from "./times";

export type Shape = "16x9" | "9x16" | "4x5";
/** `text`: on-screen words (kinetic lines, numbers, labels). Off for the version posted where people listen. */
export type MainProps = { lang: Lang; shape: Shape; text: boolean };

export const makeLayout = (W: number, H: number, lang: Lang) => {
  const P = H > W * 1.05;
  const tall = H / W > 1.5;
  const rtl = lang === "ar";
  return {
    W, H, P, tall, rtl,
    /** Scale for type and UI relative to the 1080 px short side. */
    u: Math.min(W, H) / 1080,
    cx: W / 2,
    cy: H / 2,
  };
};
export type Layout = ReturnType<typeof makeLayout>;

type Ctx = MainProps & { tl: Timeline; L: Layout } & Times;
const FilmCtx = createContext<Ctx | null>(null);

export const MainProvider: React.FC<MainProps & { children: React.ReactNode }> = ({ children, ...props }) => {
  const { width, height } = useVideoConfig();
  const tl = mainTimeline(props.lang);
  const value: Ctx = { ...props, tl, L: makeLayout(width, height, props.lang), ...makeTimes(tl) };
  return <FilmCtx.Provider value={value}>{children}</FilmCtx.Provider>;
};

export const useMain = () => {
  const v = useContext(FilmCtx);
  if (!v) throw new Error("useMain outside MainProvider");
  return v;
};
