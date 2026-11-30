import { rand } from "../../lib/motion";
import type { NoteSpec } from "../parts/Notes";

/** Notes that stream along a staff. Their snap runs outwards from `origin` like a wave. Some are already there on
 *  the first frame (the film opens mid-song, so its first frame works as a feed thumbnail). */
export const streamNotes = (W: number, cy: number, gap: number, u: number, t: number, snap: number, origin: { x: number; y: number }, count: number, lead = 0): NoteSpec[] =>
  Array.from({ length: count }, (_, i) => {
    const line = i % 5;
    const span = W + 340 * u;
    const speed = (150 + 120 * rand(i * 1.3)) * u;
    const x0 = rand(i * 7.7 + 1) * span;
    const xAt = (tt: number) => ((((x0 - speed * (tt + lead)) % span) + span) % span) - 170 * u;
    const size = (60 + 50 * rand(i * 2.1)) * u;
    const y = cy + (line - 2) * gap - size * 0.28 + (rand(i * 4.2) - 0.5) * gap * 0.6;
    const snapAt = snap + Math.hypot(xAt(snap) - origin.x, y - origin.y) / (2600 * u);
    const x = xAt(Math.min(t, snapAt));
    return { x, y, size, rot: (rand(i * 5.5) - 0.5) * 30, seed: i + 1, born: i % 4 === 3 ? 0.05 + rand(i * 3.9) * 0.5 : -1, snapAt };
  });
