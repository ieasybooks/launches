import React from "react";
import { Freeze, Html5Audio, OffthreadVideo, Sequence, staticFile, useVideoConfig } from "remotion";
import { clamp, ease, ramp } from "../lib/motion";
import type { Timeline } from "../lib/timeline";
import { type Pose } from "../v2/world";
import { type Cut, Touch } from "./parts";

// The phone-take films' shared edit (feature films 2–4, 2026-12-06), from feature film 1's own (src/features/f1/Film1.tsx,
// kept as approved): a recorded take of the real app, cut to the narration, every tap a fingertip landing just before the
// screen answers, every letter typed at a person's pace with its key sound, the app's one-frame changes dissolved over
// their own area, the simulator's bad motion (the keyboard's rise, a drag) drawn from the settled frames around it.

export type Rect = { x: number; y: number; w: number; h: number };
export type Take = {
  file: string; fps: number; frames: number; marks: Record<string, number>; onset: Record<string, number>; box: Record<string, number[]>;
  keys: Record<string, number[]>; change: number[]; shift?: number;
};
export const inset = (r: Rect, d: number): Rect => ({ x: r.x + d, y: r.y + d, w: r.w - 2 * d, h: r.h - 2 * d });

/** Reading a take: its marks, boxes, and where its screen changes or comes to rest. */
export const kit = (T: Take) => {
  const has = (n: string) => n in T.marks;
  const mark = (n: string) => {
    if (!(n in T.marks)) throw new Error(`the take has no mark ${n}`);
    return T.marks[n];
  };
  const onset = (n: string) => T.onset[n] ?? mark(n);
  const box = (n: string): Rect => {
    const [x, y, w, h] = T.box[n] ?? [0, 0, 0, 0];
    return { x, y, w, h };
  };
  /** The first moment after `after` (take s) the screen changes a lot. */
  const arrive = (after: number, min = 1500, within = 6) => {
    const i0 = Math.ceil(after * T.fps);
    for (let i = i0; i < Math.min(T.change.length, i0 + within * T.fps); i++) if (T.change[i] > min) return i / T.fps;
    return after;
  };
  /** The last moment in [a, b] the screen changed a lot, or `fallback`. */
  const lastChange = (a: number, b: number, min: number, fallback: number) => {
    let found = -1;
    for (let i = Math.max(0, Math.ceil(a * T.fps)); i <= Math.min(T.change.length - 1, Math.floor(b * T.fps)); i++) if (T.change[i] > min) found = i;
    return found < 0 ? fallback : found / T.fps;
  };
  /** A step's settled screen before the finger touched. */
  const before = (step: string, by = 0.5) => mark(step) - by;
  /** When the screen first answered a step (its first visible change from 0.3 s before its mark). */
  const start = (step: string, min = 40) => {
    const i0 = Math.ceil((mark(step) - 0.3) * T.fps);
    for (let i = Math.max(1, i0); i < Math.min(T.change.length, i0 + 3 * T.fps); i++) if (T.change[i] > min) return i / T.fps;
    return onset(step);
  };
  /** The start of the first `span` s after `after` with (almost) nothing changing. */
  const rest = (after: number, quiet = 4, span = 0.3) => {
    const i0 = Math.ceil(after * T.fps);
    const n = Math.round(span * T.fps);
    for (let i = i0; i < T.change.length - n; i++) {
      let still = true;
      for (let k = 0; k < n && still; k++) still = T.change[i + k] <= quiet;
      if (still) return i / T.fps;
    }
    return after;
  };
  return { T, has, mark, onset, box, arrive, lastChange, before, start, rest };
};
export type Kit = ReturnType<typeof kit>;

/** An area held as it was at take time `src` (or a plain colour) from film time `from`, then dissolved into what the
 *  footage under it shows, from `at` for `dur` s. */
export type Veil = { from: number; at: number; dur: number; r: Rect; src?: number; color?: string };
export type Tap = { step: string; at: number; hold?: number; x?: number; y?: number };
/** The keyboard rising, drawn (see feature film 1): the page as it was (`under`), the settled page with the keyboard up
 *  (`over`) sliding in, the page moved up by `scroll`. */
export type Rise = { at: number; dur: number; under: number; over: number; scroll: number; top?: number };
/** The keyboard going down, drawn: the keyboard (from `under`) slides away over the settled page (`over`). */
export type Drop = { at: number; dur: number; under: number; over: number; scroll?: number };
/** A list dragged up by a finger, drawn from its settled frames before (`under`) and after (`after`): the band [y0, y1)
 *  moves up `total` px, following the finger at `v` px/s, then settling (the simulator records a drag unevenly). */
export type Scroll = {
  step: string; at: number; under: number; after: number; total: number; y0: number; y1: number; dur: number;
  /** frames of the take's own drag between (take time, how far the list had moved by then: measured), for a drag longer
   *  than the band (owner 2026-12-07, feature film 2: with only the two ends, rows the frame before never showed were
   *  drawn from the wrong lines, and changed when the drag ended) */
  via?: { time: number; off: number }[];
  /** from this column right, the page's own colour while it moves (the take's scroll indicator, which stays put) */
  blank?: number;
  /** the page's rows in the frames end here (default y1): a band drawn down under a floating tab bar takes the rows
   *  under the bar from the frames where the page had them above it (owner 2026-12-08, feature film 11: a band ending
   *  above the bar left the rows beside and under it still, a button there doubled as the page moved) */
  srcBottom?: number;
  /** a fling: the finger lifts once the list has moved this far (px) and the list glides on to rest (default: the finger
   *  goes all the way; owner 2026-12-07: a finger lifting over the header read as a tap on its search button) */
  finger?: number;
};

export type Layout = {
  SW: number; SH: number;
  /** a tap's finger lands this long before the screen answers */
  LEAD: number;
  RISE: number;
  /** the bands that never move (status bar, tab bar: capture px) */
  FIXED: [number, number][];
  /** with the keyboard up: the glass bar over it, and the keyboard itself */
  GLASS_TOP: number;
  KB_TOP: number;
  /** the page's own background */
  PAGE: string;
};

/** The edit: which take moment the phone shows when (`beats`), the taps, the typed letters, the drawn pieces. */
export const editor = (k: Kit, L: Layout) => {
  const beats: Cut[] = [];
  const K: Record<string, number> = {};
  const taps: Tap[] = [];
  const keys: { at: number; del: boolean }[] = [];
  const veils: Veil[] = [];
  const rises: Rise[] = [];
  const drops: Drop[] = [];
  const scrolls: Scroll[] = [];
  const frame1 = 1 / k.T.fps;
  const show = (at: number, from: number, until: number, xf?: number) => beats.push({ at, from, until, xf });
  /** A tap: while the finger lands, the screen held as it was; then the answer (from the screen's first change, played
   *  `play` s and held; "hold": only the landing; `to`: straight to that take time; `keyboard`: the rise drawn). */
  const tap = (step: string, answer: number, play: number | "hold" = 1.4, opts: { xf?: number; hold?: number; keyboard?: { scroll: number; over?: number; top?: number }; to?: number; from?: number } = {}) => {
    const held = opts.from ?? k.before(step);
    beats.push({ at: answer - L.LEAD, from: held, until: held });
    if (opts.keyboard) {
      const s0 = k.start(step);
      const over = opts.keyboard.over ?? k.rest(k.lastChange(s0, s0 + 1.2, 9000, s0 + 0.5) + 0.05);
      rises.push({ at: answer, dur: L.RISE, under: held, over, scroll: opts.keyboard.scroll, top: opts.keyboard.top });
      beats.push({ at: answer, from: over, until: over });
    } else if (opts.to !== undefined) beats.push({ at: answer - 0.01, from: opts.to, until: opts.to, xf: opts.xf });
    else if (play !== "hold") beats.push({ at: answer - 0.01, from: k.start(step) - 0.01, until: k.start(step) + play, xf: opts.xf });
    K[step] = answer;
    taps.push({ step, at: answer, hold: opts.hold });
  };
  /** Typing: each letter's own frame at a person's pace (`text` for the breaths at spaces). */
  const letters = (group: string, at: number, text: string, pace = 0.105) => {
    const Ls = k.T.keys[group];
    if (!Ls?.length) throw new Error(`the take typed no letters for ${group}`);
    const chars = Array.from(text);
    const del = group.startsWith("erase");
    let f = at;
    const times: number[] = [];
    Ls.forEach((lt, i) => {
      const next = Ls[i + 1];
      const shown = next !== undefined ? Math.min(lt + 0.15, next - 2 * frame1) : lt + 0.15;
      beats.push({ at: f, from: shown, until: shown });
      keys.push({ at: f, del });
      times.push(f);
      const jitter = [0, 0.018, -0.012, 0.01, -0.016, 0.006, 0.014, -0.008][i % 8];
      f += del ? Math.max(0.028, 0.07 - i * 0.006) : pace + jitter + (chars[i + 1] === " " ? 0.02 : 0) + (chars[i] === " " ? 0.05 : 0);
    });
    K[group] = at;
    K[`${group}-end`] = f;
    return { end: f, times, shownAt: (i: number) => (Ls[i + 1] !== undefined ? Math.min(Ls[i] + 0.15, Ls[i + 1] - 2 * frame1) : Ls[i] + 0.15) };
  };
  /** A tap whose answer covers where the finger was (a sheet rising over it): the finger lands and lifts `by` s earlier,
   *  so its ring has faded before the sheet reaches it (owner 2026-12-07: a ring was left on a sheet's corner). */
  const early = (step: string, by = 0.28) => {
    const tp = taps.filter((x) => x.step === step).pop();
    if (tp) {
      tp.at -= by;
      tp.hold = Math.min(tp.hold ?? 0.16, 0.1);
    }
  };
  const done = () => {
    beats.sort((a, b) => a.at - b.at);
    return { beats, K, taps, keys, veils, rises, drops, scrolls };
  };
  return { beats, K, taps, keys, veils, rises, drops, scrolls, show, tap, letters, early, done };
};
export type Edit = ReturnType<ReturnType<typeof editor>["done"]>;

/** A still of the take over the whole screen, clipped to the rows [top, bottom) and moved down by `dy` px. */
export const Still: React.FC<{ file: string; time: number; top: number; bottom: number; dy?: number; opacity?: number; sw: number; sh: number }> = ({ file, time, top, bottom, dy = 0, opacity = 1, sw, sh }) => {
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: sw, height: sh, clipPath: `inset(${top}px 0 ${sh - bottom}px 0)`, transform: `translateY(${dy.toFixed(2)}px)`, opacity }}>
      <Freeze frame={0}>
        <OffthreadVideo src={staticFile(file)} trimBefore={Math.round(time * fps)} muted style={{ width: sw, height: sh, display: "block" }} />
      </Freeze>
    </div>
  );
};

/** A still of the take, clipped to a box (capture px), at x offset `dx`. */
export const Patch: React.FC<{ file: string; time: number; r: Rect; dx?: number; radius?: number; opacity?: number; sw: number; sh: number }> = ({ file, time, r, dx = 0, radius = 0, opacity = 1, sw, sh }) => {
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: r.x + dx, top: r.y, width: r.w, height: r.h, overflow: "hidden", borderRadius: radius, opacity }}>
      <div style={{ position: "absolute", left: -r.x, top: -r.y, width: sw, height: sh }}>
        <Freeze frame={0}>
          <OffthreadVideo src={staticFile(file)} trimBefore={Math.round(time * fps)} muted style={{ width: sw, height: sh, display: "block" }} />
        </Freeze>
      </div>
    </div>
  );
};

/** The keyboards rising, drawn (see Rise). `headerBottom`: the rows above it stay put. */
export const Rises: React.FC<{ file: string; list: Rise[]; t: number; L: Layout; headerBottom: number }> = ({ file, list, t, L, headerBottom }) => (
  <>
    {list.map((r, i) => {
      if (t < r.at || t >= r.at + r.dur) return null;
      const p = ease.outQuint(clamp((t - r.at) / r.dur));
      const settle = ease.inOut(clamp((p - 0.45) / 0.55));
      const S = { file, sw: L.SW, sh: L.SH };
      const hb = r.top ?? headerBottom;
      return (
        <div key={i} style={{ position: "absolute", left: 0, top: 0, width: L.SW, height: L.SH, overflow: "hidden", background: L.PAGE }}>
          <Still {...S} time={r.under} top={0} bottom={hb} />
          <Still {...S} time={r.under} top={hb} bottom={L.FIXED[1][0]} dy={-r.scroll * p} />
          <Still {...S} time={r.over} top={hb} bottom={L.GLASS_TOP} dy={r.scroll * (1 - p)} opacity={settle} />
          <Still {...S} time={r.under} top={L.FIXED[1][0]} bottom={L.SH} />
          <Still {...S} time={r.over} top={L.GLASS_TOP} bottom={L.SH} dy={(L.SH - L.GLASS_TOP) * (1 - p)} />
        </div>
      );
    })}
  </>
);

/** The keyboards going down, drawn (see Drop): the page settled underneath, the keyboard sliding away. */
export const Drops: React.FC<{ file: string; list: Drop[]; t: number; L: Layout }> = ({ file, list, t, L }) => (
  <>
    {list.map((d, i) => {
      // from just before its start: the tap that puts the keyboard away cuts to the page after 0.01 s early, which a
      // frame can land in (the keyboard gone for one frame, then back and sliding away: seen in feature films 3, 5, 7)
      if (t < d.at - 0.012 || t >= d.at + d.dur) return null;
      const p = ease.inOut(clamp((t - d.at) / d.dur));
      const old = 1 - ease.inOut(clamp((t - d.at) / (d.dur * 0.6)));
      const S = { file, sw: L.SW, sh: L.SH };
      return (
        <div key={i} style={{ position: "absolute", left: 0, top: 0, width: L.SW, height: L.SH, overflow: "hidden" }}>
          <Still {...S} time={d.over} top={0} bottom={L.FIXED[0][1]} />
          <Still {...S} time={d.over} top={L.FIXED[0][1]} bottom={L.SH} dy={-(d.scroll ?? 0) * (1 - p)} />
          {old > 0 && <Still {...S} time={d.under} top={L.FIXED[0][1]} bottom={L.GLASS_TOP} dy={(d.scroll ?? 0) * p} opacity={old} />}
          <Still {...S} time={d.under} top={L.GLASS_TOP} bottom={L.SH} dy={(L.SH - L.GLASS_TOP) * p} />
        </div>
      );
    })}
  </>
);

/** How far a drawn drag has moved the list (capture px) at film time t: with the finger (eased in), then settling. */
export const scrollAt = (s: Scroll, t: number) => s.total * ease.inOut(clamp((t - s.at) / s.dur));
/** When a fling's finger lifts (film time): the list has moved `finger` px. */
const liftAt = (s: Scroll) => {
  if (s.finger === undefined || s.finger >= s.total) return s.at + s.dur;
  let a = s.at;
  let b = s.at + s.dur;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (scrollAt(s, m) < s.finger) a = m;
    else b = m;
  }
  return a;
};

/** Which of a drag's frames draws each part of the band at offset `off`: every row from the frame whose own offset is
 *  nearest `off` among those that hold it (so a frame's edges, where the app clips or shades the list, are used only
 *  where no other frame has the row). Whole-pixel segments [a, b) of the band. */
const scrollParts = (s: Scroll, off: number) => {
  const srcs = [{ time: s.under, off: 0 }, ...(s.via ?? []), { time: s.after, off: s.total }];
  const parts: { src: (typeof srcs)[number]; a: number; b: number }[] = [];
  for (let y = s.y0; y < s.y1; y++) {
    const p = y + off; // the row's place in the list
    let best = -1;
    srcs.forEach((c, j) => {
      if (p >= s.y0 + c.off && p < (s.srcBottom ?? s.y1) + c.off && (best < 0 || Math.abs(c.off - off) < Math.abs(srcs[best].off - off))) best = j;
    });
    if (best < 0) best = Math.abs(off) < Math.abs(s.total - off) ? 0 : srcs.length - 1;
    const last = parts[parts.length - 1];
    if (last && last.src === srcs[best]) last.b = y + 1;
    else parts.push({ src: srcs[best], a: y, b: y + 1 });
  }
  return parts;
};

/** The drags (see Scroll): each part of the band from the frame that holds it (the frame before moved up by what has
 *  gone, the frame after moved down by what is left, a frame between by its own offset); parts meet on whole-pixel
 *  seams, overlapping a few px so no line shows. */
export const Scrolls: React.FC<{ file: string; list: Scroll[]; t: number; L: Layout }> = ({ file, list, t, L }) => {
  const { fps } = useVideoConfig();
  return (
  <>
    {list.map((s, i) => {
      if (t < s.at || t >= s.at + s.dur) return null;
      // in whole pixels: a list drawn at a fraction of a pixel is resampled, and as the glide slows its lines soften and
      // sharpen from frame to frame (seen at the end of feature film 2's fling)
      const off = Math.round(scrollAt(s, t));
      const band = (time: number, dy: number, a: number, b: number) => (
        <div style={{ position: "absolute", left: 0, top: a, width: L.SW, height: Math.max(0, b - a), overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: -a + dy, width: L.SW, height: L.SH }}>
            <Freeze frame={0}>
              <OffthreadVideo src={staticFile(file)} trimBefore={Math.round(time * fps)} muted style={{ width: L.SW, height: L.SH, display: "block" }} />
            </Freeze>
          </div>
        </div>
      );
      return (
        <div key={i} style={{ position: "absolute", left: 0, top: 0, width: L.SW, height: L.SH, pointerEvents: "none" }}>
          <div style={{ position: "absolute", left: 0, top: s.y0, width: L.SW, height: s.y1 - s.y0, overflow: "hidden", background: L.PAGE }}>
            <div style={{ position: "absolute", left: 0, top: -s.y0, width: L.SW, height: L.SH }}>
              {scrollParts(s, off).map((pt, j) => (
                <React.Fragment key={j}>{band(pt.src.time, pt.src.off - off, Math.max(s.y0, pt.a - 3), Math.min(s.y1, pt.b + 3))}</React.Fragment>
              ))}
            </div>
            {s.blank !== undefined && <div style={{ position: "absolute", left: s.blank, top: 0, width: L.SW - s.blank, height: s.y1 - s.y0, background: L.PAGE }} />}
          </div>
        </div>
      );
    })}
  </>
  );
};

/** The held areas and their dissolves (see Veil). */
export const Veils: React.FC<{ file: string; list: Veil[]; t: number; L: Layout }> = ({ file, list, t, L }) => (
  <>
    {list.map((v, i) => {
      if (t < v.from || t > v.at + v.dur) return null;
      const o = 1 - ease.inOut(clamp((t - v.at) / v.dur));
      if (v.color) return <div key={i} style={{ position: "absolute", left: v.r.x, top: v.r.y, width: v.r.w, height: v.r.h, background: v.color, opacity: o }} />;
      return <Patch key={i} file={file} time={v.src ?? 0} r={v.r} opacity={o} sw={L.SW} sh={L.SH} />;
    })}
  </>
);

/** What a line is about, lifted: the rest of the screen veiled, a soft ring round it. `radius`: the ring's corners
 *  (default 28; a pill's: half its height). `moves`: the ring gliding to other rects at the given film times (one lens
 *  going from item to item as a line names them, rather than one ring fading out and the next in). */
export type Spot = { from: number; to: number; rect: Rect; radius?: number; moves?: { at: number; rect: Rect; dur?: number }[] };
const lerpRect = (a: Rect, b: Rect, k: number): Rect => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k, h: a.h + (b.h - a.h) * k });
const spotRect = (sp: Spot, t: number) => {
  let r = sp.rect;
  for (const m of sp.moves ?? []) if (t > m.at) r = lerpRect(r, m.rect, ease.inOut(clamp((t - m.at) / (m.dur ?? 0.38))));
  return r;
};
export const Spotlight: React.FC<{ list: Spot[]; t: number }> = ({ list, t }) => (
  <>
    {list.map((sp, i) => {
      if (t < sp.from || t > sp.to + 0.8) return null;
      const k = ramp(t, sp.from, 0.4, ease.inOut) * (1 - ramp(t, sp.to, 0.32, ease.inOut));
      const r = spotRect(sp, t);
      return (
        <div
          key={i}
          style={{
            position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: sp.radius ?? 28,
            boxShadow: `0 0 0 3000px rgba(246,249,248,${(0.6 * k).toFixed(3)}), 0 0 0 5px rgba(50,185,180,${(0.5 * k).toFixed(3)})`,
          }}
        />
      );
    })}
  </>
);

/** Every fingertip of the edit, at the centre of what the test touched (or a given point). */
export const Touches: React.FC<{ k: Kit; taps: Tap[]; scrolls?: Scroll[]; t: number }> = ({ k, taps, scrolls = [], t }) => (
  <>
    {taps.map(({ step, at, hold, x, y }, i) => {
      if (x === undefined && !(step in k.T.box)) return null;
      const b = k.box(step);
      return <Touch key={`${step}-${i}`} t={t} at={at - 0.05} x={x ?? b.x + b.w / 2} y={y ?? b.y + b.h / 2} hold={hold} />;
    })}
    {scrolls.map((s) => {
      const b = k.box(s.step);
      const lift = liftAt(s);
      return <Touch key={s.step} t={t} at={s.at - 0.06} x={b.x + b.w / 2} y={b.y + b.h / 2 - Math.min(scrollAt(s, t), s.finger ?? Infinity)} hold={lift - s.at + 0.04} />;
    })}
  </>
);

/** The lesson's own video in the app's player box (`at(t)`: the clip's second at film time t, or null where hidden). */
export const PlayerVideo: React.FC<{ src: string; r: Rect; at: number | null; dx?: number; dy?: number; clipTop?: number; opacity?: number; dim?: number }> = ({ src, r, at, dx = 0, dy = 0, clipTop, opacity = 1, dim = 0 }) => {
  const { fps } = useVideoConfig();
  if (at === null || opacity <= 0) return null;
  const top = r.y + dy;
  const cut = clipTop !== undefined ? Math.max(0, clipTop - top) : 0;
  return (
    <div style={{ position: "absolute", left: r.x + dx, top, width: r.w, height: r.h, overflow: "hidden", background: "#000", opacity, clipPath: cut > 0 ? `inset(${cut}px 0 0 0)` : undefined }}>
      <Freeze frame={0}>
        <OffthreadVideo src={staticFile(src)} trimBefore={Math.max(0, Math.round(at * fps))} muted style={{ width: r.w, height: r.h, objectFit: "cover" }} />
      </Freeze>
      {dim > 0 && <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${dim.toFixed(3)})` }} />}
    </div>
  );
};

/** A camera that looks at the screen's point (fx, fy) (capture px) and shows it at the frame's point (ax, ay). */
export const aim = (SW: number, SH: number, W: number, H: number, fx: number, fy: number, s: number, ax: number, ay: number, extra: Partial<Pose> = {}): Partial<Pose> => ({
  x: fx - SW / 2 - (ax - W / 2) / s, y: fy - SH / 2 - (ay - H / 2) / s, z: 0, s, rx: 0, ry: 0, rz: 0, focus: 0, ...extra,
});
/** The floating tab bar, close (owner 2026-12-07: «always zoom on the bottom bar to show the tab»): the iPhone app's
 *  pill (rows 2376–2560 of a 1206 × 2622 take) across the frame, low in it, under the narration's band. */
export const tabShot = (SW: number, SH: number, W: number, H: number, tall: boolean, barY = 2468, extra: Partial<Pose> = {}) =>
  tall ? aim(SW, SH, W, H, SW / 2, barY, 0.92, W / 2, H * 0.78, extra) : aim(SW, SH, W, H, SW / 2, barY, 0.8, W / 2, H * 0.72, extra);
/** A shot of the screen's rows [y0, y1] under the narration's band, never closer than `max` frame px per capture px. */
export const rowsShot = (SW: number, SH: number, W: number, H: number, top: number, bottomGap: number) => (y0: number, y1: number, extra: Partial<Pose> = {}, max = 0.86) => {
  const avail = H - top - bottomGap;
  return aim(SW, SH, W, H, SW / 2, (y0 + y1) / 2, Math.min(max, avail / (y1 - y0)), W / 2, top + avail / 2, extra);
};

/** The narration, the sheikh, the room tone and the touches' and keys' sounds. `src` maps a clip id to its file. */
export const PhoneAudio: React.FC<{ tl: Timeline; ed: Edit; src: (id: string) => string; extra?: { t: number; name: string; vol: number }[] }> = ({ tl, ed, src, extra = [] }) => {
  const { fps } = useVideoConfig();
  const at = (s: number) => Math.max(0, Math.round(s * fps));
  const sfx: { t: number; name: string; vol: number }[] = [...extra];
  ed.taps.forEach(({ at }) => sfx.push({ t: at - 0.06, name: "tap", vol: 0.22 }));
  ed.scrolls.forEach(({ at }) => sfx.push({ t: at - 0.06, name: "tap", vol: 0.12 }));
  let lastDel = -1;
  ed.keys.forEach((k, i) => {
    if (k.del && k.at - lastDel < 0.08) return;
    if (k.del) lastDel = k.at;
    sfx.push({ t: k.at - 0.01, name: k.del ? "key3" : `key${(i % 3) + 1}`, vol: k.del ? 0.06 : 0.075 + (0.02 * ((i * 7) % 3)) / 2 });
  });
  return (
    <>
      {tl.order.map((c) => (
        <Sequence key={c.id} from={at(c.start)} durationInFrames={Math.ceil((c.dur + 0.2) * fps)}>
          <Html5Audio src={staticFile(src(c.id))} />
        </Sequence>
      ))}
      <Sequence from={0} durationInFrames={Math.ceil(tl.duration * fps)}>
        <Html5Audio src={staticFile("audio/sfx/room.wav")} loop volume={(f) => 0.11 * Math.min(1, f / (1.2 * fps)) * Math.min(1, (tl.duration * fps - f) / (1.5 * fps))} />
      </Sequence>
      {sfx.map((e, i) => (
        <Sequence key={i} from={at(e.t)} durationInFrames={Math.ceil(0.6 * fps)}>
          <Html5Audio src={staticFile(`audio/sfx/${e.name}.wav`)} volume={e.vol} />
        </Sequence>
      ))}
    </>
  );
};

/** A sheet rising over the page, drawn (the app's own rise was recorded unevenly, and the page under it moved on): the
 *  page held, the web view's backdrop dimming (the player's box too: the lesson's video is drawn over the take), the
 *  settled sheet (take time `over`, its rows from `top` down to the tab bar) sliding up under the tab bar. Once up, the
 *  sheet's rows over the player (from `top` to the player's bottom) are drawn from the footage until `until`. */
export type Sheet = { at: number; dur: number; top: number; over: number; until: number; dim: number; end?: number };
export const Sheets: React.FC<{
  file: string; list: Sheet[]; t: number; L: Layout; player: Rect; now: number;
  /** where the screen stops changing under a sheet: the floating tab bar's pill (default: the tab bar's band; owner
   *  2026-12-07: with the band's top, the page's lines between it and the pill stayed lit under the rising sheet) */
  bar?: number;
}> = ({ file, list, t, L, player, now, bar: barTop }) => (
  <>
    {list.map((s, i) => {
      if (t < s.at || (s.end !== undefined && t > s.end + 0.3)) return null;
      const p = ease.outQuint(clamp((t - s.at) / s.dur)) * (s.end === undefined ? 1 : 1 - ramp(t, s.end, 0.25, ease.inOut));
      const bar = barTop ?? L.FIXED[1][0];
      const pb = player.y + player.h;
      const fade = 1 - ramp(t, s.until, 0.15, ease.inOut);
      return (
        <div key={i} style={{ position: "absolute", left: 0, top: 0, width: L.SW, height: L.SH, pointerEvents: "none" }}>
          <div style={{ position: "absolute", left: player.x, top: player.y, width: player.w, height: player.h, background: `rgba(0,0,0,${(s.dim * p).toFixed(3)})` }} />
          {p < 1 && (s.end === undefined || t < s.end) && (
            <>
              <div style={{ position: "absolute", left: 0, top: pb, width: L.SW, height: bar - pb, background: `rgba(0,0,0,${(s.dim * p).toFixed(3)})` }} />
              <div style={{ position: "absolute", left: 0, top: player.y, width: L.SW, height: bar - player.y, overflow: "hidden" }}>
                <div style={{ position: "absolute", left: 0, top: -player.y, width: L.SW, height: L.SH }}>
                  <Still file={file} time={s.over} top={s.top} bottom={bar} dy={(bar - s.top + 40) * (1 - p)} sw={L.SW} sh={L.SH} />
                </div>
              </div>
            </>
          )}
          {p >= 1 && fade > 0 && s.top < pb && <Patch file={file} time={now} r={{ x: 0, y: s.top, w: L.SW, h: pb - s.top }} opacity={fade} sw={L.SW} sh={L.SH} />}
        </div>
      );
    })}
  </>
);

/** A sheet (and the keyboard under it) leaving, drawn: the frame with it up (`under`), its rows from `top` down sliding
 *  off the bottom of the screen over the page as it is after (the footage under this, held), the web view's backdrop
 *  (`dim`, from `top` to the tab bar) lifting as it goes. */
export type SheetOut = { at: number; dur: number; under: number; top: number; dim: number };
export const SheetOuts: React.FC<{ file: string; list: SheetOut[]; t: number; L: Layout }> = ({ file, list, t, L }) => (
  <>
    {list.map((s, i) => {
      if (t < s.at - 0.001 || t >= s.at + s.dur) return null;
      const p = ease.inOut(clamp((t - s.at) / s.dur));
      return (
        <div key={i} style={{ position: "absolute", left: 0, top: 0, width: L.SW, height: L.SH, overflow: "hidden", pointerEvents: "none" }}>
          <div style={{ position: "absolute", left: 0, top: s.top, width: L.SW, height: L.FIXED[1][0] - s.top, background: `rgba(0,0,0,${(s.dim * (1 - p)).toFixed(3)})` }} />
          <Still file={file} time={s.under} top={s.top} bottom={L.SH} dy={(L.SH - s.top) * p} sw={L.SW} sh={L.SH} />
        </div>
      );
    })}
  </>
);
