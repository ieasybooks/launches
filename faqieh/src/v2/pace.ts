import type { Timeline } from "../lib/timeline";

/** The film's pace. Everything is laid out in "picture time" (plan.ts, times.ts and every scene's own timings) and
 *  shown this much faster, all together: camera, typing, clicks, silences and sound stay in step. The narration is
 *  never sped up (time-stretched speech sounds processed): it is recorded brisk (the take's "[speaking quickly]"
 *  tag) and plays at its natural speed, laid out in picture time at PACE times its length (plan.ts). The sheikh's
 *  recording plays at its real speed too; the pace eases down to it and back up in the silences on either side, so
 *  no motion changes speed abruptly. */
export const PACE = 1.25;
const EASE = 0.6; // picture seconds over which the pace eases to the sheikh's real speed, and back


export type Warp = {
  /** The picture time shown at output time `t` (seconds). */
  pic: (t: number) => number;
  /** The output time at which picture time `p` is shown. */
  out: (p: number) => number;
  /** The output's length (seconds). */
  duration: number;
  /** How much faster than real time the picture runs between the sheikh's recording and the ends (PACE). */
  pace: number;
};

const smooth = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
const cache = new Map<Timeline, Warp>();
const STEP = 1 / 600; // the table's resolution in picture seconds (10 steps per frame)

export const makeWarp = (tl: Timeline): Warp => {
  const hit = cache.get(tl);
  if (hit) return hit;
  const a = tl.S("@sheikh");
  const b = tl.E("@sheikh");
  // how fast picture time runs against output time
  const rate = (p: number) => {
    if (Number.isNaN(a)) return PACE;
    const real = p < a ? smooth((p - (a - EASE)) / EASE) : p > b ? 1 - smooth((p - b) / EASE) : 1;
    return PACE + (1 - PACE) * real;
  };
  // the pace must not change while the narrator speaks: his lines are laid out at exactly PACE times their length
  for (const c of tl.order) {
    if (c.id.startsWith("@")) continue;
    if (rate(c.start) !== PACE || rate(c.end) !== PACE || (c.start < b + EASE && c.end > a - EASE)) {
      throw new Error(`pace: line ${c.id} falls where the pace eases to the sheikh's speed`);
    }
  }
  const n = Math.ceil(tl.duration / STEP) + 2;
  const outs = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) outs[i] = outs[i - 1] + (STEP / 2) * (1 / rate((i - 1) * STEP) + 1 / rate(i * STEP));
  const out = (p: number) => {
    if (p <= 0) return p / PACE;
    const x = p / STEP;
    const i = Math.floor(x);
    if (i >= n) return outs[n] + (p - n * STEP) / PACE;
    return outs[i] + (outs[i + 1] - outs[i]) * (x - i);
  };
  const pic = (t: number) => {
    if (t <= 0) return t * PACE;
    if (t >= outs[n]) return n * STEP + (t - outs[n]) * PACE;
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (outs[m] <= t) lo = m;
      else hi = m;
    }
    return (lo + (t - outs[lo]) / (outs[lo + 1] - outs[lo])) * STEP;
  };
  const warp = { pic, out, duration: out(tl.duration), pace: PACE };
  cache.set(tl, warp);
  return warp;
};
