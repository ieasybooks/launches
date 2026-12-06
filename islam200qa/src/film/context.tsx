import React, { createContext, useContext } from "react";
import { useVideoConfig } from "remotion";
import { buildTimeline, type Timeline } from "../lib/timeline";
import { makeTimes, type Times } from "./times";

/** Where things sit in each shape. 9:16 (1080 × 1920) is the reference. 4:5 (1080 × 1350, feeds) keeps its order
 *  in less height: the words in a band at the top, the phone under them running off the frame's foot (all the film
 *  shows on the screen happens in its top 700 pt), the opening, the post, the stair and the end closer together. */
export const makeLayout = (W: number, H: number) => {
  const tall = H / W > 1.5;
  return {
    W, H, tall,
    shape: tall ? "9x16" : "4x5",
    /** this shape's value: the first in 9:16, the second in 4:5 */
    v: <A,>(a: A, b: A): A => (tall ? a : b),
    /** the frame's middle */
    cy: H / 2,
  };
};
export type Layout = ReturnType<typeof makeLayout>;

type FilmCtx = { tl: Timeline; L: Layout } & Times;
const Ctx = createContext<FilmCtx | null>(null);

export const FilmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { width, height } = useVideoConfig();
  const tl = buildTimeline();
  return <Ctx.Provider value={{ tl, L: makeLayout(width, height), ...makeTimes(tl) }}>{children}</Ctx.Provider>;
};

export const useFilm = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useFilm outside FilmProvider");
  return v;
};
