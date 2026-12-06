import voAr from "../data/vo-ar.json";

type VoClip = { duration: number; chars: string; starts: number[]; ends: number[]; caption: string };
const VO = voAr as Record<string, VoClip>;

/** Stretches of other recordings the film plays, in their own seconds. The sheikh is lesson 1's own recording
 *  (public/audio/rec/lesson1.wav, the lesson's first 12 s): he reads the answer's opening words, «أول ما يجب على
 *  العباد معرفة الأمر الذي خلقهم الله له». */
export const RECS = {
  sheikh: { file: "audio/rec/lesson1.wav", from: 3.32, to: 6.86, fadeIn: 0.05, tail: 0.1 }, // «وأخذ» starts at 7.0
} as const;
export type RecId = keyof typeof RECS;

/** The film in order: narration lines (one continuous take) and recordings, each with the silence (seconds)
 *  before it. Everything on screen is timed from this. */
export const PLAN: [string, number][] = [
  ["first", 0.7],
  ["name", 0.45],
  ["book", 0.55],
  ["installs", 0.7],
  ["post", 1.0], // the count holds; the phone goes, the post arrives
  ["step", 2.0], // the post's first request lights, silently
  ["back", 1.5], // the steps stand a moment, then fall
  ["same", 0.95], // the 2022 page, close
  ["video", 0.55],
  ["rec:sheikh", 0.75], // play is tapped
  ["text", 0.55],
  ["night", 0.55],
  ["tour", 0.75],
  ["free", 1.0], // the phone goes
  ["cta", 0.9], // the end card
];
const END_HOLD = 2.6;

export type ClipTime = { id: string; start: number; end: number; dur: number; caption: string };
export type RecTime = { id: RecId; start: number; end: number; from: number; to: number };
export type Timeline = {
  clips: Record<string, ClipTime>;
  order: ClipTime[];
  recs: Record<RecId, RecTime>;
  duration: number;
  S: (id: string) => number;
  E: (id: string) => number;
  /** When `needle` (written without harakat) starts or ends in clip `id`. */
  cue: (id: string, needle: string, edge?: "start" | "end") => number;
  /** The film time at which recording stretch `id` reaches its own time `at`. */
  recAt: (id: RecId, at: number) => number;
};

const DIACRITIC = /[ً-ْٰـ]/;
const plainIndex = (chars: string) => {
  const map: number[] = [];
  let plain = "";
  Array.from(chars).forEach((c, i) => {
    if (!DIACRITIC.test(c)) {
      plain += c;
      map.push(i);
    }
  });
  return { plain, map };
};

let cache: Timeline | null = null;

export const buildTimeline = (): Timeline => {
  if (cache) return cache;
  const clips: Record<string, ClipTime> = {};
  const order: ClipTime[] = [];
  const recs = {} as Record<RecId, RecTime>;
  let cursor = 0;
  for (const [id, gap] of PLAN) {
    const start = cursor + gap;
    if (id.startsWith("rec:")) {
      const rid = id.slice(4) as RecId;
      const r = RECS[rid];
      recs[rid] = { id: rid, start, end: start + r.to - r.from, from: r.from, to: r.to };
      cursor = recs[rid].end;
      continue;
    }
    const clip = VO[id];
    if (!clip) throw new Error(`missing voice clip ${id}`);
    const entry = { id, start, end: start + clip.duration, dur: clip.duration, caption: clip.caption };
    clips[id] = entry;
    order.push(entry);
    cursor = entry.end;
  }
  const S = (id: string) => clips[id]!.start;
  const E = (id: string) => clips[id]!.end;
  const cue = (id: string, needle: string, edge: "start" | "end" = "start") => {
    const clip = VO[id]!;
    const { plain, map } = plainIndex(clip.chars);
    const at = plain.indexOf(needle);
    if (at < 0) throw new Error(`cue "${needle}" not found in ${id}: ${plain}`);
    const idx = edge === "start" ? map[at]! : map[at + Array.from(needle).length - 1]!;
    return clips[id]!.start + (edge === "start" ? clip.starts[idx]! : clip.ends[idx]!);
  };
  const recAt = (id: RecId, at: number) => recs[id].start + (at - recs[id].from);
  cache = { clips, order, recs, duration: cursor + END_HOLD, S, E, cue, recAt };
  return cache;
};
