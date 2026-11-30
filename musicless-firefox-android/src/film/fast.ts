import motion from "../data/motion.json";
import type { Edit } from "./edit";

export type Fast = { from: number; to: number; rate: number };

const FAST = 1.8; // a piece at least this much faster than real time counts as sped up
const MIN_LEN = 0.6; // seconds of film
const MIN_MOVING = 0.8; // seconds of the take in which the screen moves
const JOIN = 0.5; // two stretches closer than this (film seconds) read as one

/** The stretches the film says are sped up: a run of sped-up pieces in which the screen moves (a download, a page
 *  loading, a long scroll). A still screen waiting for the next tap is sped up without a word. The phone scene draws
 *  the label over these and the sound plays a reel spinning up and winding down at their ends. */
export const fastStretches = (edit: Edit, lang: string): Fast[] => {
  const runs = (motion as unknown as Record<string, Record<string, [number, number][]>>)[lang] ?? {};
  const out: (Fast & { src: number })[] = [];
  for (const shot of edit.shots) {
    const moves = runs[shot.take] ?? [];
    const P = shot.pieces;
    for (let i = 0; i < P.length; ) {
      if (P[i].rate < FAST) {
        i++;
        continue;
      }
      let b = i;
      while (b + 1 < P.length && P[b + 1].rate >= FAST && Math.abs(P[b + 1].from - P[b].to) < 1e-3) b++;
      const run = P.slice(i, b + 1);
      const from = run[0].from, to = run[run.length - 1].to;
      const src = run.reduce((s, p) => s + (p.src1 - p.src0), 0);
      const moving = run.reduce((s, p) => s + moves.reduce((m, [m0, m1]) => m + Math.max(0, Math.min(m1, p.src1) - Math.max(m0, p.src0)), 0), 0);
      if (to - from >= MIN_LEN && moving >= MIN_MOVING) {
        const last = out[out.length - 1];
        if (last && from - last.to < JOIN) {
          last.src += src + (from - last.to);
          last.to = to;
          last.rate = last.src / (last.to - last.from);
        } else out.push({ from, to, rate: src / (to - from), src });
      }
      i = b + 1;
    }
  }
  return out.map(({ from, to, rate }) => ({ from, to, rate }));
};
