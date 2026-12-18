import React, { createContext, useContext } from "react";
import { useVideoConfig } from "remotion";
import { StageClock } from "../lib/motion";
import type { Lang, Timeline } from "../lib/timeline";
import { makeWarp, type Warp } from "./pace";
import { filmTimeline } from "./plan";
import { makeTimes, type Times } from "./times";

export type Shape = "16x9" | "9x16" | "4x5";
/** `text`: on-screen words (kinetic lines, numbers, labels); off for the version posted where people listen. */
export type FilmProps = { lang: Lang; shape: Shape; text: boolean };

/** The search in Room: its pages, the question typed, and where the hit lands in its lesson. The main film's is the
 *  default (MAIN_ROOM); the مشايخ film searches another lesson. `read`: the result row the camera reads along before
 *  the hit lifts. `opensLesson`: on to the lesson's page and the sheikh's line card (the main film); without it the
 *  room ends on the hit and its timeline, and the film's next scene opens the lesson. */
export type RoomSpec = {
  search: string; query: string; hitAt: number; duration: number; durationLabel: string; read: string; opensLesson: boolean;
  /** The lifted result laid out this many page px wide (its snippet wraps, as on a narrower screen), so all of it fits
   *  a portrait frame; its box is "hit-lift" (capture/measure_lift.mjs). Without it the whole row lifts. */
  liftWidth?: number;
};
export const MAIN_ROOM: RoomSpec = { search: "search-results", query: "بر الوالدين بعد موتهما", hitAt: 2868, duration: 4040, durationLabel: "1:07:20", read: "row-0", opensLesson: true };

/** `warp` maps between the output's time and picture time, the time everything is laid out in (pace.ts). */
type Ctx = FilmProps & { tl: Timeline; T: Times; warp: Warp; W: number; H: number; u: number; P: boolean; rtl: boolean; room?: RoomSpec };
const FilmCtx = createContext<Ctx | null>(null);

export const FilmProvider: React.FC<FilmProps & { children: React.ReactNode }> = ({ children, ...props }) => {
  const { width: W, height: H } = useVideoConfig();
  const tl = filmTimeline(props.lang);
  const warp = makeWarp(tl);
  const value: Ctx = { ...props, tl, T: makeTimes(tl), warp, W, H, u: Math.min(W, H) / 1080, P: H > W * 1.05, rtl: props.lang === "ar" };
  return (
    <FilmCtx.Provider value={value}>
      <StageClock.Provider value={warp.pic}>{children}</StageClock.Provider>
    </FilmCtx.Provider>
  );
};

export type FilmValue = Ctx;
/** A film's whole context, given directly: the مشايخ film (src/mashayikh) plays these scenes on its own timeline, each
 *  with its own timings. */
export const FilmValueProvider: React.FC<{ value: Ctx; children: React.ReactNode }> = ({ value, children }) => (
  <FilmCtx.Provider value={value}>
    <StageClock.Provider value={value.warp.pic}>{children}</StageClock.Provider>
  </FilmCtx.Provider>
);

export const useFilm = () => {
  const v = useContext(FilmCtx);
  if (!v) throw new Error("useFilm outside FilmProvider");
  return v;
};
