import voAr from "../data/vo-ar.json";
import voEn from "../data/vo-en.json";

export type Lang = "ar" | "en";
type VoClip = { duration: number; chars: string; starts: number[]; ends: number[]; caption: string; group?: string };
const VO: Record<Lang, Record<string, VoClip>> = { ar: voAr as Record<string, VoClip>, en: voEn as Record<string, VoClip> };

/** Narration order and the silence (seconds) added before each line. The narration is one continuous take, cut
 *  into lines at its real pauses (a sentence with two taps is two or three lines of one group, shown as one caption);
 *  everything on screen, the phone's footage included, is timed from this. The gaps leave room for what the phone
 *  shows after each tap: the next screen settles before the next instruction. A line that runs on from the one
 *  before (no silence between them in the take) gets no gap. */
export const PLAN: [string, number][] = [
  ["hook1", 0.45], // the player is already there, its music with it
  ["hook2", 0.4],
  ["hook3", 0.4],
  ["hook3b", 0.35], // the screen wakes: Firefox's own small window
  ["ff", 2.0], // Firefox's small window holds for a moment, then paper rises with the phone on it
  ["ffb", 0.3],
  ["ffopen", 2.2], // the download, sped up
  ["menu", 1.3], // Firefox opens
  ["ext", 0.8], // the menu
  ["findmore", 0.9], // the Extensions page
  ["findmoreb", 1.6], // scrolling down
  ["search", 1.4], // the add-ons site opens
  ["searchb", 0.4],
  ["searchc", 0], // runs on in the English take
  ["result", 1.0], // the suggestion
  ["addff", 1.2], // Musicless's listing
  ["add", 1.0], // the Add dialog
  ["addb", 0.9], // installing; "was added"
  ["turnon", 1.0], // Musicless's own page
  ["turnonb", 0.4],
  ["on", 0.8], // the note snaps: Musicless is on
  ["extras", 0.5],
  ["manage", 0.5],
  ["manageb", 0.7], // the menu
  ["managec", 0.6], // Extensions opens out
  ["ublock", 1.1], // the Extensions page
  ["ublock2", 0.9], // the Add dialog
  ["ublock2b", 0.8], // installing
  ["vbpf", 1.4], // "was added", OK; the scroll starts
  ["keeps", 0.6],
  ["yt", 1.0],
  ["ytb", 0.7], // back on Musicless's page
  ["playv", 0.8], // YouTube opens
  ["diff", 1.0], // the video starts
  ["diffb", 0.3],
  ["pip", 3.2], // the video plays on, without its music, with its own sound
  ["pipb", 0.7], // full screen
  ["pipc", 0.8], // the small window
  ["off", 1.5], // the small window plays over the home screen
  ["cta", 2.2], // the screen is off; the sound goes on
];
/** Pauses one language needs of its own. The Arabic lines over the video are longer than the few seconds Musicless
 *  takes, so Play is tapped at the end of its line (scripts/gen_edit.py) and the music goes in the pause before
 *  "it takes a few seconds…", heard rather than under the voice. English says "small window" at the very end of its
 *  opening, so its pause after it is longer: the small window sits for about 1.3 s in both before the paper rises. And
 *  the English list takes longer to scroll to its end, so it gets more time before "tap Find more add-ons". */
export const PLAN_LANG: Partial<Record<Lang, Record<string, number>>> = {
  ar: { diffb: 1.8 },
  en: { ff: 2.7, findmoreb: 1.8 },
};
const END_HOLD = 2.6;

export type ClipTime = { id: string; start: number; end: number; dur: number; caption: string; group: string };
export type Timeline = {
  lang: Lang;
  clips: Record<string, ClipTime>;
  order: ClipTime[];
  duration: number;
  has: (id: string) => boolean;
  S: (id: string) => number;
  E: (id: string) => number;
  cue: (id: string, needle: string, edge?: "start" | "end") => number;
  /** 0–1: how much of clip `id` has been spoken at time t (by characters). */
  spoken: (id: string, t: number) => number;
  /** The clip's words with the absolute time each one starts. */
  words: (id: string) => { word: string; at: number }[];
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

export const buildTimeline = (lang: Lang): Timeline => {
  const hit = cache.get(lang);
  if (hit) return hit;
  const vo = VO[lang];
  const clips: Record<string, ClipTime> = {};
  const order: ClipTime[] = [];
  let cursor = 0;
  for (const [id, gap] of PLAN) {
    const clip = vo[id];
    if (!clip) throw new Error(`missing voice clip ${lang}/${id}`);
    const start = cursor + (PLAN_LANG[lang]?.[id] ?? gap);
    const entry = { id, start, end: start + clip.duration, dur: clip.duration, caption: clip.caption, group: clip.group ?? id };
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
    if (at < 0) throw new Error(`cue "${needle}" not found in ${lang}/${id}: ${plain}`);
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
    const out: { word: string; at: number }[] = [];
    let cur = "";
    let at = 0;
    chars.forEach((ch, i) => {
      if (/\s/.test(ch)) {
        if (cur) out.push({ word: cur, at: clips[id].start + at });
        cur = "";
      } else {
        if (!cur) at = clip.starts[i];
        cur += ch;
      }
    });
    if (cur) out.push({ word: cur, at: clips[id].start + at });
    return out;
  };
  const tl: Timeline = { lang, clips, order, duration: cursor + END_HOLD, has, S, E, cue, spoken, words };
  cache.set(lang, tl);
  return tl;
};
