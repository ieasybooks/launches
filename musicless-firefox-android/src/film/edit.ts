import edits from "../data/edit.json";
import taps from "../data/taps.json";
import type { Timeline } from "../lib/timeline";

/** The phone's footage, cut and retimed to the narration (src/data/edit.json, one list per language).
 *
 *  A shot plays one take (public/footage/<lang>/<take>.mp4). Its timing is a list of anchors, each pinning a moment
 *  of the take (`src`, seconds into the recording) to a moment of the film (`at`): a time, or a spoken word.
 *  Between two anchors the take is sped up or slowed down evenly. `src: "run"` continues at the take's own speed
 *  from the anchor before; an anchor at the same film time as the one before is a cut (the take jumps).
 *
 *  `keys` is the shorthand for taps: each key pins a tap to its word and lets the take play at its own speed for `pre`
 *  seconds before it (0.8) and `post` after it (1.2; shortened when the next word comes sooner), so a dialog opens as it really
 *  does; the waiting in between is sped up. Touches logged while recording (scripts/phone.py → src/data/taps.json)
 *  are carried through the same retiming, and the film draws its own touch disc for each. `cam` keys move the camera
 *  over the screen: `z` is the zoom, `x`, `y` the screen point (recorded pixels) brought to the film point (cx, `fy`).
 *  A shot with `sound` plays the take's own sound wherever it runs at its own speed. `masks` cover parts of the screen
 *  for a stretch of the take (the store's home page behind its sheet). */
type At = number | string; // a time in seconds, or "clip:needle[+/-offset]", "clip^[+/-offset]" (start), "clip$[...]" (end)
type Key = { src: number; at: At; pre?: number; post?: number };
type ShotSpec = {
  take: string;
  anchors?: { src: number | "run"; at: At }[];
  from?: { src: number; at: At };
  keys?: Key[];
  to?: { src: number; at: At } | { src: "run"; at: At };
  cam?: { at: At; z: number; x: number; y: number; fy?: number; dur?: number }[];
  sound?: boolean;
  /** seconds to add to logged touch times to get video time, for a touch without a measured "seen" time (the screen
   *  answers a tap about 0.22 s before the log line is written: the log is written when adb returns) */
  tapOffset?: number;
  /** tap labels (or indexes) not to draw */
  hideTaps?: (string | number)[];
  /** the redrawn status bar's background and text colours, to match the app under it */
  bar?: [string, string];
  masks?: { src: [number, number]; rect: [number, number, number, number]; fill?: string }[];
  /** stretches of the take to leave out, [from, to] in take seconds */
  skip?: [number, number][];
  /** from this film moment on, the home screen is drawn by the film and the take shows only in its small window */
  pip?: { at: At; fsFrame: number };
};
type EditSpec = { shots: ShotSpec[]; dim?: [At, At] };
type TapEv = { t: number; seen?: number; kind: string; x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number; ms?: number; key?: string; label?: string };

export type Piece = { from: number; to: number; src0: number; src1: number; rate: number };
export type Mask = { src: [number, number]; rect: [number, number, number, number]; fill: string };
export type Shot = {
  take: string; start: number; end: number; pieces: Piece[]; sound: boolean; bar: [string, string]; masks: Mask[];
  pip: { at: number; fsFrame: number } | null;
  srcAt: (t: number) => number; filmAt: (src: number) => number;
};
export type Touch = { at: number; x: number; y: number; kind: "tap" | "swipe"; x2?: number; y2?: number; dur?: number; from?: number };
export type Cam = { at: number; z: number; x: number; y: number; fy?: number; dur: number };
export type Edit = {
  shots: Shot[]; touches: Touch[]; cams: Cam[]; at: (a: At) => number;
  /** the screen going off (film seconds), and back on */
  dim: [number, number] | null;
  /** when Home is pressed (film seconds) */
  home: number | null;
};

export const resolveAt = (tl: Timeline, a: At): number => {
  if (typeof a === "number") return a;
  const m = a.match(/^([a-z0-9]+)([:^$])([^+-]*?)([+-][\d.]+)?$/i);
  if (!m) throw new Error(`bad anchor ${a}`);
  const [, id, kind, needle, off] = m;
  const base = kind === "^" ? tl.S(id) : kind === "$" ? tl.E(id) : tl.cue(id, needle);
  return base + (off ? Number(off) : 0);
};

const TAP_OFFSET = -0.22;

/** Anchors from keys: each tap at its word, the take at its own speed just around it. */
const keyAnchors = (spec: ShotSpec, at: (a: At) => number) => {
  type P = { src: number; film: number; must: boolean };
  const pts: P[] = [];
  if (spec.from) pts.push({ src: spec.from.src, film: at(spec.from.at), must: true });
  const ks = (spec.keys ?? []).map((k) => ({ src: k.src, film: at(k.at), pre: k.pre ?? 0.8, post: k.post ?? 1.2 }));
  // a tap's "post" and the next tap's "pre" that do not both fit before the next word: the next tap's lead-in gives
  // way first (down to 0.3 s), then both shorten, so what the screen does just after a tap (a dialog closing, the
  // last letters typed) still plays at its own speed
  for (let i = 0; i + 1 < ks.length; i++) {
    const a = ks[i], b = ks[i + 1];
    const room = Math.min(b.film - a.film, b.src - a.src) - 0.08; // the wait between them goes by in 0.08 s
    if (room <= 0 || a.post + b.pre <= room) continue;
    const keep = Math.min(b.pre, 0.3);
    if (a.post + keep <= room) b.pre = room - a.post;
    else {
      const s = room / (a.post + keep);
      a.post *= s;
      b.pre = keep * s;
    }
  }
  for (const k of ks) {
    pts.push({ src: k.src - k.pre, film: k.film - k.pre, must: false });
    pts.push({ src: k.src, film: k.film, must: true });
    pts.push({ src: k.src + k.post, film: k.film + k.post, must: false });
  }
  if (spec.to) {
    const f = at(spec.to.at);
    const last = pts[pts.length - 1];
    pts.push({ src: spec.to.src === "run" ? last.src + (f - last.film) : spec.to.src, film: f, must: true });
  }
  // drop the optional points that would run backwards against a neighbour (the next word comes too soon)
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (b.film - a.film < 0.05 || b.src < a.src) {
        const drop = !b.must ? i : !a.must ? i - 1 : -1;
        if (drop < 0) throw new Error(`${spec.take}: keys too close (${a.film.toFixed(2)}, ${b.film.toFixed(2)})`);
        pts.splice(drop, 1);
        changed = true;
        break;
      }
    }
  }
  return pts.map((p) => ({ src: p.src, film: p.film }));
};

export const makeEdit = (tl: Timeline): Edit => {
  const doc = ((edits as unknown as Record<string, EditSpec>)[tl.lang] ?? { shots: [] }) as EditSpec;
  const specs = doc.shots ?? [];
  const logs = (taps as Record<string, Record<string, TapEv[]>>)[tl.lang] ?? {};
  const at = (a: At) => resolveAt(tl, a);
  const shots: Shot[] = [];
  const touches: Touch[] = [];
  const cams: Cam[] = [];
  let home: number | null = null;
  for (const spec of specs) {
    let pts: { src: number; film: number }[];
    if (spec.anchors) {
      pts = [];
      for (const p of spec.anchors) {
        const film = at(p.at);
        const prev = pts[pts.length - 1];
        pts.push({ film, src: p.src === "run" ? prev.src + (film - prev.film) : p.src });
      }
    } else pts = keyAnchors(spec, at);
    // stretches of the take left out where they fall (a frame Firefox draws zoomed while it opens a page, strokes
    // that only bounce a list already at its end): the take jumps from the start of the stretch to its end at the
    // same film moment, and anchors inside the stretch go
    for (const [a, b] of spec.skip ?? []) {
      const i = pts.findIndex((p, k) => k + 1 < pts.length && p.src <= a && pts[k + 1].src > a && pts[k + 1].film > p.film);
      if (i < 0) continue;
      const p = pts[i], q = pts[i + 1];
      const f = p.film + ((a - p.src) / (q.src - p.src)) * (q.film - p.film);
      let j = i + 1;
      while (j < pts.length && pts[j].src < b) j++;
      const resume = j < pts.length ? Math.min(b, pts[j].src) : b;
      pts.splice(i + 1, j - i - 1, { src: a, film: f }, { src: resume, film: f });
    }
    const pieces: Piece[] = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1];
      if (b.film < a.film - 1e-6) throw new Error(`${tl.lang}/${spec.take}: anchors out of order at ${i} (${a.film.toFixed(2)} → ${b.film.toFixed(2)})`);
      if (b.film - a.film < 1e-6) continue; // a cut
      pieces.push({ from: a.film, to: b.film, src0: a.src, src1: b.src, rate: (b.src - a.src) / (b.film - a.film) });
    }
    const srcAt = (t: number) => {
      const p = pieces.find((q) => t < q.to) ?? pieces[pieces.length - 1];
      return p.src0 + (Math.min(Math.max(t, p.from), p.to) - p.from) * p.rate;
    };
    const filmAt = (src: number) => {
      const p = pieces.find((q) => q.rate > 0 && src >= Math.min(q.src0, q.src1) && src <= Math.max(q.src0, q.src1));
      return p ? p.from + (src - p.src0) / p.rate : NaN;
    };
    const shot: Shot = {
      take: spec.take, start: pts[0].film, end: pts[pts.length - 1].film, pieces, sound: !!spec.sound, bar: spec.bar ?? ["#000000", "#ffffff"],
      masks: (spec.masks ?? []).map((m) => ({ ...m, fill: m.fill ?? "rgba(8,8,8,0.97)" })),
      pip: spec.pip ? { at: at(spec.pip.at), fsFrame: spec.pip.fsFrame } : null,
      srcAt, filmAt,
    };
    shots.push(shot);
    const off = spec.tapOffset ?? TAP_OFFSET;
    (logs[spec.take] ?? []).forEach((e, i) => {
      if (spec.hideTaps?.some((h) => h === i || h === e.label)) return;
      if (e.kind === "tap") {
        // when the screen answered (scripts/sync_taps.py), or the usual offset from the log line
        const t = shot.filmAt(e.seen ?? e.t + off);
        if (Number.isFinite(t) && t >= shot.start && t <= shot.end) touches.push({ at: t, x: e.x!, y: e.y!, kind: "tap", from: shot.start });
      }
      if (e.kind === "swipe") {
        // logged when adb returns, after the whole stroke; "seen" is when the screen started to move
        const s0 = e.seen ?? e.t + off - (e.ms ?? 300) / 1000;
        const t = shot.filmAt(s0), t2 = shot.filmAt(s0 + (e.ms ?? 300) / 1000);
        if (Number.isFinite(t) && t >= shot.start && t <= shot.end) touches.push({ at: t, x: e.x1!, y: e.y1!, x2: e.x2, y2: e.y2, dur: Number.isFinite(t2) ? t2 - t : 0.3, kind: "swipe" });
      }
      if (e.kind === "key" && e.key === "HOME") {
        // Home, pressed from the computer: full-screen video hides the phone's buttons, so the film draws the bar
        // (parts/Home.tsx) and the press lands on its middle button (1080 × 2400 screen, 134 px bar)
        const t = shot.pip ? shot.pip.at : shot.filmAt(e.t + off);
        if (Number.isFinite(t) && t >= shot.start && t <= shot.end) {
          touches.push({ at: t, x: 540, y: 2333, kind: "tap", from: t - 1.3 });
          home = t;
        }
      }
    });
    (spec.cam ?? []).forEach((c) => cams.push({ at: at(c.at), z: c.z, x: c.x, y: c.y, fy: c.fy, dur: c.dur ?? 0.7 }));
  }
  cams.sort((a, b) => a.at - b.at);
  touches.sort((a, b) => a.at - b.at);
  const pair = (p?: [At, At]) => (p ? ([at(p[0]), at(p[1])] as [number, number]) : null);
  return { shots, touches, cams, at, dim: pair(doc.dim), home };
};
