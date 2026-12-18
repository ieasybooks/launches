export type Lang = "ar" | "en";

/** One narration line (or an inserted recording): its length and per-character timings. */
export type VoClip = { duration: number; chars: string; starts: number[]; ends: number[]; caption: string };

/** Order and the extra silence (seconds) before each clip. Ids starting with "@" are inserted recordings. */
export type Plan = [string, number][];

export type ClipTime = { id: string; start: number; end: number; dur: number; caption: string };
export type Timeline = {
  lang: Lang;
  clips: Record<string, ClipTime>;
  order: ClipTime[];
  duration: number;
  has: (id: string) => boolean;
  S: (id: string) => number;
  E: (id: string) => number;
  /** When `needle` (diacritics ignored) starts or ends being spoken in clip `id`. */
  cue: (id: string, needle: string, edge?: "start" | "end") => number;
  /** 0–1: how much of clip `id` has been spoken at time t (by letters). */
  spoken: (id: string, t: number) => number;
  /** The clip's words with the absolute times each one starts and ends. */
  words: (id: string) => { word: string; at: number; end: number }[];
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

const cache = new Map<string, Timeline>();

export const buildTimeline = (key: string, lang: Lang, vo: Record<string, VoClip>, plan: Plan, endHold: number): Timeline => {
  const hit = cache.get(key);
  if (hit) return hit;
  const clips: Record<string, ClipTime> = {};
  const order: ClipTime[] = [];
  let cursor = 0;
  for (const [id, gap] of plan) {
    const clip = vo[id];
    if (!clip) throw new Error(`missing clip ${key}/${id}`);
    const start = cursor + gap;
    const entry = { id, start, end: start + clip.duration, dur: clip.duration, caption: clip.caption };
    clips[id] = entry;
    order.push(entry);
    cursor = entry.end;
  }
  const has = (id: string) => id in clips;
  const S = (id: string) => (has(id) ? clips[id].start : NaN);
  const E = (id: string) => (has(id) ? clips[id].end : NaN);
  const cue = (id: string, needle: string, edge: "start" | "end" = "start") => {
    if (!has(id)) return NaN;
    const clip = vo[id];
    const { plain, map } = plainIndex(clip.chars);
    const at = plain.indexOf(needle);
    if (at < 0) throw new Error(`cue "${needle}" not found in ${key}/${id}: ${plain}`);
    const idx = edge === "start" ? map[at] : map[at + Array.from(needle).length - 1];
    return clips[id].start + (edge === "start" ? clip.starts[idx] : clip.ends[idx]);
  };
  const spoken = (id: string, t: number) => {
    if (!has(id)) return 0;
    const clip = vo[id];
    const local = t - clips[id].start;
    const letters = clip.starts.filter((_, i) => !/\s/.test(clip.chars[i] ?? ""));
    if (!letters.length) return 0;
    return letters.filter((s) => s <= local).length / letters.length;
  };
  const words = (id: string) => {
    if (!has(id)) return [];
    const clip = vo[id];
    const chars = Array.from(clip.chars);
    const out: { word: string; at: number; end: number }[] = [];
    let cur = "";
    let at = 0;
    let end = 0;
    chars.forEach((ch, i) => {
      if (/\s/.test(ch)) {
        if (cur) out.push({ word: cur, at: clips[id].start + at, end: clips[id].start + end });
        cur = "";
      } else {
        if (!cur) at = clip.starts[i];
        end = clip.ends[i];
        cur += ch;
      }
    });
    if (cur) out.push({ word: cur, at: clips[id].start + at, end: clips[id].start + end });
    return out;
  };
  const tl: Timeline = { lang, clips, order, duration: cursor + endHold, has, S, E, cue, spoken, words };
  cache.set(key, tl);
  return tl;
};
