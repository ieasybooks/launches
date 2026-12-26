import { useVideoConfig } from "remotion";

/** One set of measures for every slide. The drawings stand in the box `m`…`right`, on `foot`; below it the apps draw their
 *  own buttons. In 16:9 the drawing keeps the left half and the headline the right one, from `text` to the margin.
 *  These are the Arabic slides' measures; the English ones are their mirror image (parts/lang.ts). */
export const useLayout = () => {
  const { width: W, height: H } = useVideoConfig();
  const wide = W > H;
  const tall = H / W > 1.5;
  const m = tall ? 84 : wide ? 100 : 72;
  const inner = wide ? 830 : W - 2 * m;
  return {
    W,
    H,
    tall,
    wide,
    m,
    inner,
    right: m + inner,
    text: wide ? W - m - 830 : m,
    top: tall ? 206 : wide ? 0 : 72,
    foot: tall ? 1580 : wide ? 930 : 1216,
    size: tall ? 100 : wide ? 90 : 84,
    /** the measure for 9:16, 4:5 and 16:9 */
    pick: <T,>(a: T, b: T, c: T) => (tall ? a : wide ? c : b),
    of: (size: readonly [number, number, number]) => size[tall ? 0 : wide ? 2 : 1],
  };
};
export type Layout = ReturnType<typeof useLayout>;
