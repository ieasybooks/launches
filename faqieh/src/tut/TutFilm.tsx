import React from "react";
import { AbsoluteFill, Freeze, Html5Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import takesData from "../data/tut-takes.json";
import { LATIN, loadFonts, UI } from "../lib/fonts";
import { clamp, ease, lerp, ramp } from "../lib/motion";
import type { Lang } from "../lib/timeline";
import { Cursor } from "../parts/Cursor";
import { C } from "../theme";
import { CHAPTER_OF, soundFile, VO } from "./vo";

// The desktop guide as a tutorial (data/tut/make_scripts.py; owner 2026-12-11: the first guide felt like an advert):
// one person showing faqieh.com in Chrome on a laptop screen, saying what they do as they do it. The film is the
// recordings themselves (capture/tut/tut.mjs on main-pc: 1536 × 864 CSS px at 2×, 60 fps, the browser's own bars on
// screen; public/tut/<take>.mp4, src/data/tut-takes.json), each played at its own speed with its narration where it
// was spoken; only dead air is taken out (a stretch where nothing moves and no one speaks; YouTube's black loading).
// The pointer is drawn along the path the recording's mouse took; the camera stays on the whole screen and moves in
// slowly only where the text is small. The lesson is heard from its own sound, in step with its picture, softly under
// the narration and fully while the sheikh is listened to (his words captioned). No title card, no end card.
//
// v3 (owner 12-13: "a lot of blur transitions"; "how the user will go back in the normal case?"): no dissolves at all.
// A day is a few long takes: the visitor's (day1) and the account's (account) join on a page change (the cut falls on
// the frame where the browser replaces the page, marks "seam-out"/"seam-in"), the pointer gliding across; a video's
// loading is cut straight; only the next day comes in through a short fade from black. Chrome's "download started"
// icon, which flies to the wrong side in the Arabic UI (a Chrome bug, owner 12-13), is painted out (takes.py "patches").

type Mark = { name: string; t: number; box?: number[]; x?: number; y?: number; click?: boolean; ui?: boolean; lessonTime?: number; sec?: number; dy?: number };
type TakeInfo = {
  file: string; duration: number; dpr: number; screen: [number, number]; origin: { x: number; y: number };
  marks: Mark[]; keys: number[]; trail: [number, number, number][]; clock: [number, number, number?][]; shown: Record<string, number>; still: [number, number][];
  /** where a toast is on screen (scripts/tut/toasts.py): never cut, its bar drains in real time (owner 12-17) */
  toasts?: [number, number][];
  /** the frames where the whole screen changes at once (a page replaced): where the takes join */
  jumps?: number[];
  /** parts painted from another frame of the take (take s; screen CSS px): Chrome's download icon flying the wrong way */
  patches?: { from: number; to: number; rect: [number, number, number, number]; src: number }[];
  /** the frame where the page is replaced after the click that joins this take to the next or the last */
  seams?: Record<string, number>;
  /** the toasts' bars, redrawn (scripts/tut/toastbars.py) */
  bars?: Bar[];
};
/** A toast's progress bar while the toast stays put (take s; screen CSS px): the recorder saved its 2 px only four times
 *  a second (capture/tut/grab.py's sampled rows miss it), so the film showed it in steps (owner 12-17: "the progress bar
 *  under the alert itself is jumping"). The toast's own background is painted over the bar's moving range, and the bar
 *  on top from the straight line it drains along (moving end = a + b·t; a toast the site paused under the pointer:
 *  one steady line), easing in from where the recording had it (r0). Colours row by row as recorded (rows of `row` px). */
type Bar = {
  from: number; to: number; x: number; x2: number; y: number; row: number; moving: "left" | "right";
  a: number; b: number; r0: number; bar: number[][]; bg: number[][]; paused: boolean;
};
const TAKES = takesData as unknown as Record<string, TakeInfo>;

/** The screen, in CSS px (the recordings are 2× this). */
const SW = 1536;
const SH = 864;
const OUT_K = 1920 / SW;
const MAX_ZOOM = 1.6;
// (owner 12-13: no blur transitions: a video's loading is cut straight; the camera eases over 1.3 s)
const LOAD_XF = 0;
const CAM_S = 1.3;
/** the next day: day one fades to black, the black holds with «في اليوم التالي» on it, the day2 take comes in from it
 *  (s; owner 12-17 "could it be better?": the 0.35 + 0.45 s dip read as a glitch, the time jump unsaid) */
const DAY_OUT = 0.5;
const DAY_HOLD = 1.7;
const DAY_IN = 0.6;
const DAY_TEXT: Record<Lang, string> = { ar: "في اليوم التالي", en: "The next day" };
/** across a seam the drawn pointer glides from where it was to where the next take has it (s) */
const GLUE = 0.3;

type Rect = { x: number; y: number; w: number; h: number };
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
const FULL = rect(0, 0, SW, SH);

// ---------------------------------------------------------------------------------------------------------------------
// the edit: the takes in order, each in pieces (dead air out)

const ORDER = ["day1", "lesson", "account", "people", "day2"] as const;
const CHAPTER_OF_TAKE: Record<string, string[]> = { day1: ["c00", "c01", "c02", "c03"], lesson: ["c03", "c04", "c05"], account: ["c05", "c06", "c07"], people: ["c07", "c08"], day2: ["c09", "c10", "c11"] };
/** takes whose lesson keeps playing under what is done (the account take: the note written while the sound plays on):
 *  the lesson's sound left out there, the narration alone */
const QUIET_TAKES = new Set(["account"]);
/** parts painted over from an earlier frame of the take (take s; screen CSS px): the account take's return to the
 *  lesson after signing in, where YouTube's player stayed black and the transcript's highlight stepped back to 25:21
 *  until «صوتيات» was chosen (GPT 6.3 Astra's review, 12-13): the player and the transcript as the page first showed them */
const EXTRA_PATCHES: Record<string, { from: number; to: number; rect: [number, number, number, number]; src: number }[]> = {
  "account-ar": [
    { from: 73.35, to: 79.367, rect: [728, 209, 644, 362], src: 73.3 },
    { from: 73.35, to: 80.333, rect: [73, 373, 618, 456], src: 73.3 },
  ],
  // (the English take, 12-18: the same black player and stepped-back transcript, the page landed at 67.283; both held
  // until the sound alone is chosen, 73.733)
  "account-en": [
    { from: 67.3, to: 73.733, rect: [164, 209, 644, 362], src: 67.283 },
    { from: 67.3, to: 73.733, rect: [845, 373, 618, 456], src: 67.283 },
  ],
};
/** The site's own cross-fade between two pages where the recording caught it in three steps (the lesson page loading
 *  behind it after signing in; owner 12-17 "lags … around 6:58"): drawn again between its first and last frames
 *  (take s), at the film's rate. */
const FADES: Record<string, { from: number; to: number }[]> = {
  "account-ar": [{ from: 72.967, to: 73.217 }],
  "account-en": [{ from: 67.05, to: 67.283 }],
};
/** Parts filled with the page's own plain colour (take s; screen CSS px): the English day two's new tab page, whose two
 *  Google promotion chips (in Arabic: the machine's region) sat in the address bar's close-up (12-18). */
const FILLS: Record<string, { from: number; to: number; rect: [number, number, number, number]; color: string }[]> = {
  "day2-en": [{ from: 0, to: 10.933, rect: [514, 414, 508, 70], color: "rgb(253,255,255)" }],
};
/** Stretches cut by hand (take s): the short's page while YouTube is black, before it plays (day one's last seconds;
 *  the take of 12-17 evening, its second short chosen: owner 12-17, v5 review). */
const EXTRA_CUTS: Record<string, [number, number][]> = {
  "people-ar": [[91.89, 92.6]],
  "people-en": [[89.39, 89.75]],
};
/** Pointer moves redrawn as one glide (take s): the account take went to the noted line's middle, stopped, then up to
 *  its first row as the transcript moved on (owner 12-17, 7:21 "the mouse movement … is not feeling good"). */
const TRAIL_FIX: Record<string, [number, number][]> = {
  "tut/account-ar.mp4": [[101.26, 102.413]],
  // (the English takes, 12-18: after the pause click the pointer stepped aside and, its line being shorter, came straight
  // back to «Audio» 0.2 s later: one glide from the pause to the switch)
  "tut/lesson-en.mp4": [[68.95, 70.38]],
  "tut/account-en.mp4": [[71.95, 73.39]],
  // (the English day two: the page took long to arrive, so the pointer reached the account's avatar only after «still
  // signed in» was said, and left it at once for «My space»: one glide from the address bar to «My space»)
  "tut/day2-en.mp4": [[13.18, 14.91]],
};
export const CHAPTER_NAMES: Record<Lang, Record<string, string>> = {
  ar: { c00: "المقدمة", c01: "الصفحة الرئيسية", c02: "البحث", c03: "الدرس", c04: "أدوات الدرس", c05: "إنشاء حساب", c06: "أدوات الدراسة", c07: "المتحدثون والقنوات وقوائم التشغيل", c08: "المقاطع القصيرة", c09: "مساحتي", c10: "المظهر واللغة", c11: "روابط مهمة" },
  en: { c00: "Introduction", c01: "The home page", c02: "Search", c03: "The lesson", c04: "Lesson tools", c05: "Making an account", c06: "Study tools", c07: "Speakers, channels and playlists", c08: "Shorts", c09: "My space", c10: "Look and language", c11: "Useful links" },
};

type Piece = { kind: "take"; take: string; va: number; vb: number; f0: number; f1: number; xf: number; seam?: boolean; dayIn?: boolean };
type Line = { id: string; f: number; dur: number };
type Zoom = { f: number; r: Rect };

const markOf = (T: TakeInfo, name: string, n = 0) => T.marks.filter((m) => m.name === name)[n];
const merge = (xs: [number, number][]) => {
  const s = [...xs].sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const [a, b] of s) {
    if (out.length && a <= out[out.length - 1][1]) out[out.length - 1][1] = Math.max(out[out.length - 1][1], b);
    else out.push([a, b]);
  }
  return out;
};

/** Where in a line `needle` starts (s; vowel marks ignored). */
const VOWELS = /[ً-ْٰـ]/;
const cueIn = (lang: Lang, id: string, needle: string) => {
  const c = VO[lang][id] as unknown as { chars: string; starts: number[] } | undefined;
  if (!c) return NaN;
  const chars = Array.from(c.chars);
  let plain = "";
  const map: number[] = [];
  chars.forEach((ch, i) => { if (!VOWELS.test(ch)) { plain += ch; map.push(i); } });
  const k = plain.indexOf(needle.replace(new RegExp(VOWELS.source, "g"), ""));
  return k < 0 ? NaN : c.starts[map[k]];
};

type Say = { id: string; t: number };
/** Lines placed otherwise than where the take said them (take s), for lines re-voiced after a take was filmed: each
 *  put so the word that names an action falls on that action's click. */
const LINE_EDITS: Record<string, (says: Say[], T: TakeInfo, lang: Lang) => Say[]> = {
  // (owner 12-17, 3:58 «مباشرة»: lesson_10 re-voiced, a second longer: «فنرجع» on the click on episode 2; the next line
  // after it, half a second apart)
  "lesson-ar": (says, T, lang) => {
    const back = markOf(T, "back-ep2")?.t ?? NaN;
    let end = NaN;
    return says.map((s) => {
      if (s.id === "lesson_10") {
        const t = back - cueIn(lang, "lesson_10", "فنرجع");
        end = t + (VO[lang].lesson_10?.duration ?? 0);
        return { id: s.id, t };
      }
      if ((s.id === "lesson_11" || s.id === "lesson_12") && Number.isFinite(end)) {
        const t = Math.max(s.t, end + 0.5);
        end = t + (VO[lang][s.id]?.duration ?? 0);
        return { id: s.id, t };
      }
      return s;
    });
  },
  "account-ar": (says, T, lang) => {
    const click = (n: string) => markOf(T, n)?.t ?? NaN;
    const out: Say[] = [];
    const endOf = (s: Say) => s.t + (VO[lang][s.id]?.duration ?? 0);
    const after = (t: number, gap: number) => Math.max(t, out.length ? endOf(out[out.length - 1]) + gap : -Infinity);
    for (const s of says) {
      // (owner 12-17, 6:29 "a weird silence": the line now goes on while the address is typed; "+" on «تبويب»)
      if (s.id === "acct_7") out.push({ id: s.id, t: click("newtab") - cueIn(lang, "acct_7", "تبويب") });
      // (owner 12-17, 6:58: the landing after signing in was silent: the line's first sentence as the page arrives, the
      // click on «صوتيات» named, the rest where the take said it)
      else if (s.id === "acct_9") {
        const land = jumpAfter(T, click("signin")) ?? s.t;
        out.push({ id: "acct_9_1", t: after(land + 0.45, 0.6) });
        out.push({ id: "acct_9m", t: after(click("audio-in") - cueIn(lang, "acct_9m", "صوتيات") + 0.25, 0.55) });
        out.push({ id: "acct_9_2", t: s.t + cueIn(lang, "acct_9", "نختار") - cueIn(lang, "acct_9_2", "نختار") });
      }
      // (owner 12-17, 8:00: after «ظهر زر جديد», «اضغط عليه …»: the click in the pause before «ليعرف», what it does said
      // after it; «فاضغطه» on the second click)
      else if (s.id === "study_9") out.push({ id: s.id, t: click("watched") - cueIn(lang, "study_9", "ليعرف") + 0.35 });
      else out.push(s);
    }
    return out;
  },
};
const saysOf = (tk: string, T: TakeInfo, lang: Lang): Say[] => {
  const says = T.marks.filter((m) => m.name.startsWith("say:")).map((m) => ({ id: m.name.slice(4), t: m.t }));
  return (LINE_EDITS[tk]?.(says, T, lang) ?? says).filter((s) => Number.isFinite(s.t));
};

/** The take's dead air between v0 and v1: [from, to, crossfade]. A video loading (from just after its click, or after
 *  the line that asks for it, to its first frame), and any stretch where the screen is still, nothing is said, the
 *  pointer rests and no key is pressed, kept to 0.45 s each side; never while a toast is on screen. */
const deadAir = (tk: string, T: TakeInfo, lang: Lang, v0: number, v1: number): [number, number, number][] => {
  const busy: [number, number][] = [];
  const lineEnds: [number, number][] = [];
  for (const s of saysOf(tk, T, lang)) {
    const d = VO[lang][s.id]?.duration ?? 0;
    busy.push([s.t - 0.3, s.t + d + 0.35]);
    lineEnds.push([s.t, s.t + d]);
  }
  for (const m of T.marks) {
    if (m.name === "listen") busy.push([m.t - 2.5, m.t + (m.sec ?? 0) + 0.3]);
    if (m.click) busy.push([m.t - 0.4, m.t + 0.9]);
  }
  for (const k of T.keys) busy.push([k - 0.25, k + 0.35]);
  // (a toast's bar drains in real time: a cut under it made it jump, owner 12-17)
  const toasts = T.toasts ?? [];
  for (const [a, b] of toasts) busy.push([a, b]);
  // (day one's last moments kept whole: its last line said, the page a moment, then the night)
  if (tk.startsWith("people-")) busy.push([v1 - 1.6, v1 + 1]);
  for (let i = 0; i + 1 < T.trail.length; i++) {
    const [ta, xa, ya] = T.trail[i];
    const [tb, xb, yb] = T.trail[i + 1];
    if (Math.hypot(xb - xa, yb - ya) > 0.6 && tb - ta < 0.5) busy.push([ta - 0.15, tb + 0.15]);
  }
  const cuts: [number, number, number][] = [];
  // a video loading
  for (const m of T.marks) {
    if (!m.name.endsWith("-running")) continue;
    const base = m.name.slice(0, -"-running".length);
    const first = T.marks.find((c) => c.name === base && c.t < m.t);
    if (!first) continue;
    const shown = T.shown[base] ?? m.t - 1.0;
    let a = first.t + 0.45;
    const b = shown;
    // (inside a line only when, the cut made, the next line still starts after this one has ended: day two's resume,
    // GPT 6.3 Astra's review 12-13; else from the line's end)
    for (const [s, e] of lineEnds) {
      if (!(s < a && e > a - 0.01)) continue;
      const next = lineEnds.map(([s2]) => s2).filter((s2) => s2 > e).sort((x, y) => x - y)[0] ?? Infinity;
      if (!(next - (b - a) > e + 0.3)) a = e + 0.12;
    }
    if (b - a > 0.35 && !toasts.some(([x, y]) => x < b && y > a)) cuts.push([a, b, LOAD_XF]);
  }
  for (const [a, b] of EXTRA_CUTS[tk] ?? []) cuts.push([a, b, 0]);
  // still stretches
  const free = (a: number, b: number) => {
    let segs: [number, number][] = [[a, b]];
    for (const [x, y] of merge(busy)) {
      segs = segs.flatMap(([p, q]): [number, number][] => (y <= p || x >= q ? [[p, q]] : ([[p, Math.min(q, x)], [Math.max(p, y), q]] as [number, number][]).filter(([u, w]) => w > u)));
    }
    return segs;
  };
  for (const [a, b] of T.still) {
    for (const [p, q] of free(Math.max(a, v0 + 0.3), Math.min(b, v1 - 0.3))) {
      if (q - p > 1.25) cuts.push([p + 0.45, q - 0.45, 0]);
    }
  }
  // no two cuts overlapping (a loading wins)
  const out: [number, number, number][] = [];
  for (const c of cuts.sort((x, y) => x[0] - y[0])) {
    const last = out[out.length - 1];
    if (last && c[0] < last[1]) {
      if (c[2] > 0 && last[2] === 0) out[out.length - 1] = c;
      continue;
    }
    if (c[0] > v0 && c[1] < v1) out.push(c);
  }
  return out;
};

/** Joins measured by hand where takes.py found none (take s): the English lesson take ended before its sign-in page
 *  had been still for half a second; the page is fully drawn from 169.6 (12-18, the account take's first frame then). */
const SEAM_FIX: Record<string, Record<string, number>> = { "lesson-en": { "seam-out-settled": 169.6 } };
/** The joins cut where the new page is fully drawn rather than where it starts to change (take → "in"/"out"). */
const SETTLED_SEAMS: Record<string, string[]> = { lesson: ["out"], account: ["in", "out"], people: ["in"] };
/** The first frame at or after take time v where the whole screen changes (a page replaced): where takes join. */
const jumpAfter = (T: TakeInfo, v: number) => (T.jumps ?? []).find((j) => j >= v - 0.02);

const edit = (lang: Lang) => {
  const pieces: Piece[] = [];
  const lines: Line[] = [];
  const clicks: { f: number; x: number; y: number }[] = [];
  const keys: number[] = [];
  const zooms: Zoom[] = [{ f: 0, r: FULL }];
  const chapters: { id: string; f: number }[] = [];
  const listens: [number, number][] = [];
  let f = 0;
  let dayIn = NaN;
  /** Film time of take time v in take `tk` (its piece, or NaN). */
  const fOf = (tk: string, v: number, strict = false) => {
    for (const p of pieces) if (p.take === tk && v >= p.va - 1e-6 && v <= p.vb + 1e-6) return p.f0 + (v - p.va);
    if (strict) return NaN;
    // in a cut: the next piece's start
    const next = pieces.find((p) => p.take === tk && p.va > v);
    return next ? next.f0 : NaN;
  };
  for (const name of ORDER) {
    const tk = `${name}-${lang}`;
    const T0 = TAKES[tk];
    if (!T0) continue;
    const T: TakeInfo = SEAM_FIX[tk] ? { ...T0, seams: { ...(T0.seams ?? {}), ...SEAM_FIX[tk] } } : T0;
    // where the take is seen: from just before its first line, or from the page change of its seam; to its end, or to
    // the page change of its seam (that frame is the next take's)
    const seamIn = markOf(T, "seam-in") ?? (T.seams?.["seam-in"] !== undefined ? { t: T.seams["seam-in"] } : undefined);
    const seamOut = markOf(T, "seam-out") ?? (T.seams?.["seam-out"] !== undefined ? { t: T.seams["seam-out"] } : undefined);
    // (the lesson → account join is cut once the sign-in page is fully drawn: under its fade-in the two takes' lesson
    // pages differ, the visitor's in «صوتيات»; the day1 → lesson join is cut as the page changes, the whole page changing)
    // (account → people: later still, once the rail's tooltip, faded in under the pointer in both, is fully shown)
    const later = (k: string) => ((name === "account" && k === "out") || (name === "people" && k === "in") ? 0.35 : 0);
    const settled = (k: string) => (SETTLED_SEAMS[name]?.includes(k) && T.seams?.[`seam-${k}-settled`] !== undefined ? T.seams[`seam-${k}-settled`] + later(k) : undefined);
    const jIn = seamIn ? settled("in") ?? T.seams?.["seam-in"] ?? jumpAfter(T, seamIn.t) : undefined;
    const jOut = seamOut ? settled("out") ?? T.seams?.["seam-out"] ?? jumpAfter(T, seamOut.t) : undefined;
    const v0 = jIn ?? Math.max(0.05, markOf(T, "open").t - 0.9);
    // (day one's last take runs half a second past its end mark: its last line ends, then the short plays a moment
    // before the night comes)
    const endMark = markOf(T, "end")?.t;
    const v1 = jOut ?? (endMark !== undefined ? Math.min(T.duration - 0.05, endMark + (name === "people" ? 0.5 : 0)) : T.duration - 0.6);
    const cuts = deadAir(tk, T, lang, v0, v1);
    let va = v0;
    const first = pieces.length;
    // (the next day: the black, with its words, held between the two days)
    if (first > 0 && jIn === undefined) f += DAY_HOLD;
    const push = (a: number, b: number, x: number) => {
      const f0 = f - x;
      pieces.push({ kind: "take", take: tk, va: a, vb: b, f0, f1: f0 + (b - a), xf: x });
      f = f0 + (b - a);
    };
    let xf = 0;
    for (const [ca, cb, cx] of cuts) {
      push(va, ca + cx, xf);
      va = cb;
      xf = cx;
    }
    push(va, v1, xf);
    if (first > 0) {
      if (jIn !== undefined) pieces[first].seam = true;
      else { pieces[first].dayIn = true; dayIn = pieces[first].f0; }
    }
    for (const s of saysOf(tk, T, lang)) {
      // (a line begun before a take's join is the last take's: said there)
      if (s.t < v0 - 0.05) continue;
      const fs = fOf(tk, s.t);
      if (Number.isFinite(fs)) lines.push({ id: s.id, f: fs, dur: VO[lang][s.id]?.duration ?? 0 });
    }
    for (const m of T.marks) {
      if (m.t < v0 - 0.05 || m.name.startsWith("say:")) continue;
      const fm = fOf(tk, m.t, m.name !== "listen");
      if (!Number.isFinite(fm)) continue;
      if (m.click && m.x !== undefined) clicks.push({ f: fm, x: m.x + T.origin.x, y: m.y! + T.origin.y });
      if (m.name === "listen") listens.push([fm - 1.6, fm + (m.sec ?? 0) + 0.25]);
    }
    let lastK = -1;
    for (const k of T.keys) {
      const fk = fOf(tk, k, true);
      if (Number.isFinite(fk) && fk > lastK + 0.05) { keys.push(fk); lastK = fk; }
    }
    for (const ch of CHAPTER_OF_TAKE[name]) {
      const firstLine = lines.find((l) => VO[lang][l.id] && CHAPTER_OF[l.id] === ch);
      if (firstLine && !chapters.some((c) => c.id === ch)) chapters.push({ id: ch, f: ch === "c00" ? 0 : firstLine.f - 0.4 });
    }
    // the camera: in slowly where the text is small, out again after
    for (const z of zoomsFor(name, T, lang, (v) => fOf(tk, v))) zooms.push(z);
  }
  lines.sort((a, b) => a.f - b.f);
  zooms.sort((a, b) => a.f - b.f);
  chapters.sort((a, b) => a.f - b.f);
  const duration = f + 0.2;
  return { pieces, lines, clicks, keys, zooms, chapters, listens, dayIn, duration };
};

/** A mark's box on the screen (CSS px of the screen: page box + the page's place under the browser's bars). */
const onScreen = (T: TakeInfo, b: number[] | undefined, pad = 0): Rect | null =>
  b ? rect(b[0] + T.origin.x - pad, b[1] + T.origin.y - pad, b[2] + pad * 2, b[3] + pad * 2) : null;
const union = (...rs: (Rect | null)[]): Rect | null => {
  const xs = rs.filter((r): r is Rect => !!r);
  if (!xs.length) return null;
  const x0 = Math.min(...xs.map((r) => r.x)), y0 = Math.min(...xs.map((r) => r.y));
  const x1 = Math.max(...xs.map((r) => r.x + r.w)), y1 = Math.max(...xs.map((r) => r.y + r.h));
  return rect(x0, y0, x1 - x0, y1 - y0);
};

/** Where the camera moves in, per take: [from mark/line, to mark/line, rect]. */
const zoomsFor = (name: string, T: TakeInfo, lang: Lang, fOf: (v: number) => number): Zoom[] => {
  const AR = lang === "ar";
  const z: Zoom[] = [];
  const t = (mark: string, off = 0) => {
    const m = markOf(T, mark);
    return m ? fOf(m.t) + off : NaN;
  };
  const span = (from: number, to: number, r: Rect | null) => {
    if (!r || !Number.isFinite(from) || !Number.isFinite(to) || to - from < 1.2) return;
    z.push({ f: from, r }, { f: to, r: FULL });
  };
  const bubble = AR ? rect(0, 0, 900, 506) : rect(SW - 900, 0, 900, 506);
  if (name === "day1") {
    // the address bar
    span(t("address", -0.9), t("say:home_1", -0.1), AR ? rect(SW - 900, 0, 900, 506) : rect(0, 0, 900, 506));
    // the answers: the list's top half
    const list = onScreen(T, markOf(T, "results")?.box);
    if (list) span(t("say:search_3", 0.1), t("say:search_6", -0.2), rect(list.x - 30, list.y - 110, Math.min(list.w + 60, 1180), 600));
    // the filters and the order: small menus
    const pop = union(onScreen(T, markOf(T, "filters")?.box), onScreen(T, markOf(T, "f-date-open")?.box), onScreen(T, markOf(T, "sort")?.box));
    if (pop) span(t("filters", 0.15), t("say:search_12", -0.3), rect(pop.x - 50, pop.y - 50, Math.max(pop.w + 100, 820), Math.max(pop.h + 320, 461)));
    // the file Chrome downloaded, in its bar
    span(t("export", 0.5), t("say:lesson_1", -0.1), bubble);
  }
  if (name === "lesson") {
    span(t("download-go", 0.6), t("say:tools_3", -0.1), bubble);
    // the transcript's search and its lines (out again as the «الصلة» line is clicked: his words are heard)
    const tb = onScreen(T, markOf(T, "tresults")?.box);
    if (tb) span(t("tsearch", -0.4), t("seek-sila", -0.1), rect(AR ? tb.x - 120 : tb.x - 60, tb.y - 120, 900, 560));
    // the clip's times: from the line's menu, its end typed
    const clip = union(onScreen(T, markOf(T, "p-clip-start")?.box), onScreen(T, markOf(T, "p-clip-end")?.box));
    if (clip) span(t("p-clip-start", -0.7), t("clip-preview", 0.2), rect(clip.x - 120, clip.y - 140, Math.max(clip.w + 240, 900), Math.max(clip.h + 280, 506)));
    span(t("clip-download", 0.6), t("say:tools_10", -0.1), bubble);
  }
  if (name === "day2") {
    // the new tab, the site's address typed into Chrome's bar: in on the bar from the black (Google's new tab page, its
    // "Chrome for Testing" corner, kept out of the picture), out once the site is there
    span(t("open", -0.9) - DAY_HOLD, t("d2-enter", 0.9), AR ? rect(SW - 900, 0, 900, 506) : rect(0, 0, 900, 506));
  }
  if (name === "account") {
    // the webmail's address typed into Chrome's bar (Google's new tab page below it kept out of the picture)
    span(t("newtab", -0.5), t("mail-open", 0.3), AR ? rect(SW - 900, 0, 900, 506) : rect(0, 0, 900, 506));
    const nb = onScreen(T, markOf(T, "notebook")?.box);
    if (nb) span(t("notebook", -0.6), t("say:study_8", -0.2), rect(nb.x - 80, nb.y - 160, 960, 540));
  }
  return z;
};

// ---------------------------------------------------------------------------------------------------------------------
// the lesson's own sound: where it plays in each take, from the site's clock (calibrated on the picture's first frame)

type Run = { va: number; vb: number; lt0: number; media: number };
/** the lessons whose own sound the film has (public/audio/tut/lesson-<id>.mp3) */
const SOUNDS = new Set([656740, 656744]);
const RUNS = new Map<TakeInfo, Run[]>();
const runsOf = (T: TakeInfo): Run[] => {
  if (!RUNS.has(T)) RUNS.set(T, findRuns(T));
  return RUNS.get(T)!;
};
const findRuns = (T: TakeInfo): Run[] => {
  // the site's clock moves in quarter-second steps: "playing" is judged over half a second; a jump (a seek, a reload)
  // ends a run
  const C = T.clock;
  const W = 5;
  const playing = (i: number) => {
    const j = Math.max(0, i - W);
    const dt = C[i][0] - C[j][0];
    const dl = C[i][1] - C[j][1];
    return dt > 0.3 && dl / dt > 0.6 && dl / dt < 1.6;
  };
  // (another lesson opened is a jump too: the clock's third field is the lesson's id, v3)
  const jump = (i: number) => i > 0 && (Math.abs(C[i][1] - C[i - 1][1] - (C[i][0] - C[i - 1][0])) > 0.7 || (C[i][2] ?? 0) !== (C[i - 1][2] ?? 0));
  const spans: [number, number][] = [];
  let open = -1;
  for (let i = 1; i < C.length; i++) {
    if (jump(i) && open >= 0) { spans.push([open, i - 1]); open = -1; }
    if (playing(i)) {
      if (open < 0) {
        // back to the step where it began to move
        let k = Math.max(1, i - W);
        while (k < i && C[k][1] <= C[k - 1][1]) k++;
        open = k - 1;
      }
    } else if (open >= 0 && !playing(Math.min(C.length - 1, i + 1))) { spans.push([open, i]); open = -1; }
  }
  if (open >= 0) spans.push([open, C.length - 1]);
  const fits = spans.filter(([a, b]) => C[b][0] - C[a][0] > 0.8).map(([a, b]) => {
    // the clock's value at a step is the time a step's worth earlier: fit on the steps' first readings
    const off: number[] = [];
    for (let i = a + 1; i <= b; i++) if (C[i][1] > C[i - 1][1]) off.push(C[i][1] - C[i][0]);
    off.sort((x, y) => x - y);
    return { a: off[Math.floor(off.length / 2)] ?? C[a][1] - C[a][0], t0: C[a][0], t1: C[b][0], lmin: C[a][1], media: C[b][2] ?? 656740 };
  });
  // the clock reads a little behind the picture: the first run's start is where its first frame shows
  const shownTimes = Object.values(T.shown);
  let delta = 0.15;
  if (fits.length && shownTimes.length) {
    const s = Math.min(...shownTimes);
    const first = fits.find((r) => r.t1 > s);
    if (first) delta = first.lmin - (first.a + s + 0.05);
    if (!(delta > -0.3 && delta < 0.8)) delta = 0.15;
  }
  return fits.map((r) => ({ va: r.t0 - 0.1, vb: r.t1 + 0.2, lt0: r.a + delta + (r.t0 - 0.1), media: r.media }));
};

// ---------------------------------------------------------------------------------------------------------------------
// drawing

const pieceAt = (ed: Ed, t: number) => {
  let top: Piece | null = null;
  for (const p of ed.pieces) if (t >= p.f0 && t < p.f1) top = p;
  return top;
};
const trailAt = (T: TakeInfo, v: number): { x: number; y: number } => {
  const fix = TRAIL_FIX[T.file]?.find(([a, b]) => v > a && v < b);
  if (fix) {
    const A = rawTrailAt(T, fix[0]), B = rawTrailAt(T, fix[1]);
    const k = ease.inOut(clamp((v - fix[0]) / (fix[1] - fix[0])));
    return { x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k) };
  }
  return rawTrailAt(T, v);
};
const rawTrailAt = (T: TakeInfo, v: number) => {
  const tr = T.trail;
  if (!tr.length) return { x: SW / 2, y: SH / 2 };
  if (v <= tr[0][0]) return { x: tr[0][1], y: tr[0][2] };
  let lo = 0, hi = tr.length - 1;
  if (v >= tr[hi][0]) return { x: tr[hi][1], y: tr[hi][2] };
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (tr[mid][0] <= v) lo = mid;
    else hi = mid;
  }
  const [ta, xa, ya] = tr[lo];
  const [tb, xb, yb] = tr[hi];
  // between two glides the pointer rests where the first ended
  if (tb - ta > 0.2) return { x: xa, y: ya };
  const k = (v - ta) / (tb - ta);
  return { x: lerp(xa, xb, k), y: lerp(ya, yb, k) };
};

type Ed = ReturnType<typeof edit>;

const camAt = (ed: Ed, t: number): Rect => {
  let prev = FULL;
  let cur = FULL;
  let since = -10;
  for (const z of ed.zooms) {
    if (z.f > t) break;
    prev = cur;
    cur = z.r;
    since = z.f;
  }
  const k = ease.inOut(clamp((t - since) / CAM_S));
  const view = (r: Rect) => {
    const s = Math.min(MAX_ZOOM, SW / r.w, SH / r.h);
    const w = SW / s, h = SH / s;
    const cx = clamp(r.x + r.w / 2, w / 2, SW - w / 2), cy = clamp(r.y + r.h / 2, h / 2, SH - h / 2);
    return rect(cx - w / 2, cy - h / 2, w, h);
  };
  const a = view(prev), b = view(cur);
  return rect(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.w, b.w, k), lerp(a.h, b.h, k));
};

/** A part of a take painted from another of its frames (take seconds; screen CSS px). */
const Patch: React.FC<{ file: string; r: Rect; src: number }> = ({ file, r, src }) => {
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: -r.x, top: -r.y, width: SW, height: SH }}>
        <Freeze frame={0}>
          <OffthreadVideo src={staticFile(file)} trimBefore={Math.max(0, Math.round(src * fps))} muted style={{ width: SW, height: SH, display: "block" }} />
        </Freeze>
      </div>
    </div>
  );
};

const rows = (cs: number[][], h: number) =>
  `linear-gradient(to bottom, ${cs.map((c, i) => `rgb(${c.join(",")}) ${(i * h).toFixed(3)}px ${((i + 1) * h).toFixed(3)}px`).join(", ")})`;
const ToastBar: React.FC<{ q: Bar; v: number }> = ({ q, v }) => {
  const end = q.a + q.b * v + q.r0 * (1 - ease.inOut(clamp((v - q.from) / 0.4)));
  const [b0, b1] = q.moving === "left" ? [clamp(end, q.x, q.x2), q.x2] : [q.x, clamp(end, q.x, q.x2)];
  const h = q.bg.length * q.row;
  return (
    <>
      <div style={{ position: "absolute", left: q.x, top: q.y, width: q.x2 - q.x, height: h, background: rows(q.bg, q.row) }} />
      {b1 > b0 && <div style={{ position: "absolute", left: b0, top: q.y, width: b1 - b0, height: h, background: rows(q.bar, q.row) }} />}
    </>
  );
};

/** The drawn pointer at film time t: the take's path; across a seam it glides from where the last take left it. */
const pointerAt = (ed: Ed, t: number) => {
  const i = ed.pieces.findIndex((p) => t >= p.f0 && t < p.f1);
  if (i < 0) return { x: SW / 2, y: SH / 2 };
  const p = ed.pieces[i];
  const here = trailAt(TAKES[p.take], p.va + (t - p.f0));
  if (!p.seam || i === 0 || t > p.f0 + GLUE) return here;
  const q = ed.pieces[i - 1];
  const from = trailAt(TAKES[q.take], q.vb);
  const k = ease.inOut(clamp((t - p.f0) / GLUE));
  return { x: lerp(from.x, here.x, k), y: lerp(from.y, here.y, k) };
};

const Screen: React.FC<{ ed: Ed; t: number; lang: Lang }> = ({ ed, t }) => {
  const { fps } = useVideoConfig();
  const pointer = pointerAt(ed, t);
  const press = ed.clicks.reduce((m, c) => Math.max(m, 1 - Math.abs(t - c.f) / 0.1), 0);
  const ring = ed.clicks.find((c) => t >= c.f && t < c.f + 0.45);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, overflow: "hidden", background: "#fff" }}>
      {ed.pieces.map((pc, i) => {
        // (each piece from 2 frames before its start: the take's frames are placed by rounded frame numbers)
        if (t < pc.f0 - 2 / fps || t > pc.f1 + 0.05) return null;
        const T = TAKES[pc.take];
        const v = pc.va + (t - pc.f0);
        return (
          <div key={i} style={{ position: "absolute", inset: 0, opacity: t >= pc.f0 ? 1 : 0 }}>
            <Sequence from={Math.round(pc.f0 * fps)} durationInFrames={Math.max(1, Math.round((pc.f1 - pc.f0) * fps) + 2)} layout="none">
              <OffthreadVideo src={staticFile(T.file)} trimBefore={Math.max(0, Math.round(pc.va * fps))} muted style={{ width: SW, height: SH, display: "block" }} />
            </Sequence>
            {[...(T.patches ?? []), ...(EXTRA_PATCHES[pc.take] ?? [])]
              .filter((q) => v >= q.from && v < q.to)
              .map((q, j) => <Patch key={j} file={T.file} r={rect(...q.rect)} src={q.src} />)}
            {(FILLS[pc.take] ?? [])
              .filter((q) => v >= q.from && v < q.to)
              .map((q, j) => <div key={`fl${j}`} style={{ position: "absolute", left: q.rect[0], top: q.rect[1], width: q.rect[2], height: q.rect[3], background: q.color }} />)}
            {(FADES[pc.take] ?? [])
              .filter((q) => v >= q.from && v < q.to)
              .map((q, j) => (
                <React.Fragment key={`fd${j}`}>
                  <Patch file={T.file} r={FULL} src={q.from} />
                  <div style={{ position: "absolute", inset: 0, opacity: ease.inOut(clamp((v - q.from) / (q.to - q.from))) }}>
                    <Patch file={T.file} r={FULL} src={q.to} />
                  </div>
                </React.Fragment>
              ))}
            {(T.bars ?? []).filter((q) => v >= q.from && v < q.to).map((q, j) => <ToastBar key={`tb${j}`} q={q} v={v} />)}
          </div>
        );
      })}
      {ring && <ClickRing x={ring.x} y={ring.y} k={(t - ring.f) / 0.45} />}
      <Cursor x={pointer.x} y={pointer.y} size={23} press={press} opacity={1} />
    </div>
  );
};
const ClickRing: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => (
  <div
    style={{
      position: "absolute", left: x - 16, top: y - 16, width: 32, height: 32, borderRadius: "50%",
      border: `3px solid rgba(240,170,40,${(0.75 * (1 - ease.out(clamp(k)))).toFixed(3)})`, background: `rgba(240,170,40,${(0.18 * (1 - clamp(k))).toFixed(3)})`,
      transform: `scale(${lerp(0.5, 1.35, ease.outQuint(clamp(k))).toFixed(3)})`,
    }}
  />
);

// the sheikh's words, while they are heard (lesson time): the caption YouTube viewers expect, and its meaning in English
const SHEIKH: { from: number; to: number; ar: string; en: string }[] = [
  { from: 2050.9, to: 2055.6, ar: "كيف أخشع في صلاتي؟ كيف أزيد خشوعي؟ كيف أحضر قلبي؟", en: "How do I pray with focus? How do I grow in it? How do I bring my heart to it?" },
  { from: 2056.3, to: 2062.6, ar: "طالما أن هذا الهمّ حاضر عنده ويسعى إليه، فهو في خير وعلى خير بإذن الله تعالى.", en: "As long as this concern stays with him and he strives for it, he is in good, God willing." },
  { from: 1537.25, to: 1541.3, ar: "يعني يستشعر معنى الصلاة؛ الصلاة مشتقة من الصلة.", en: "Feel what prayer means: ṣalāh comes from ṣilah, connection." },
  { from: 1542.4, to: 1547.6, ar: "استشعر عند وقوفك في الصلاة أنك تتصل بالله سبحانه وتعالى.", en: "When you stand in prayer, feel that you are connecting with Allah, glorified and exalted." },
];
/** The sheikh's words as caption cues (film time), for the YouTube captions file. */
export const SHEIKH_CUES = (ed: Ed, lang: Lang) => {
  const out: { a: number; b: number; text: string }[] = [];
  for (const c of SHEIKH) {
    let a = NaN, b = NaN;
    for (let t = 0; t < ed.duration; t += 0.05) {
      const lt = lessonTimeAt(ed, t);
      const on = lt !== null && lt >= c.from && lt <= c.to && ed.listens.some(([x, y]) => t >= x && t <= y);
      if (on && Number.isNaN(a)) a = t;
      if (on) b = t;
    }
    if (!Number.isNaN(a)) out.push({ a, b, text: lang === "ar" ? c.ar : `${c.ar}\n${c.en}` });
  }
  return out;
};
const lessonTimeAt = (ed: Ed, t: number) => {
  const p = pieceAt(ed, t);
  if (!p) return null;
  const v = p.va + (t - p.f0);
  // (the sheikh's captions are this lesson's)
  const run = runsOf(TAKES[p.take]).find((r) => v >= r.va && v <= r.vb && r.media === 656740);
  return run ? run.lt0 + (v - run.va) : null;
};
const Captions: React.FC<{ ed: Ed; t: number; lang: Lang }> = ({ ed, t, lang }) => {
  const lt = lessonTimeAt(ed, t);
  const listening = ed.listens.some(([a, b]) => t >= a && t <= b);
  if (lt === null || !listening) return null;
  const c = SHEIKH.find((s) => lt >= s.from && lt <= s.to);
  if (!c) return null;
  const k = Math.min(clamp((lt - c.from) / 0.2), clamp((c.to - lt) / 0.2));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 64, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, opacity: k }}>
      <div dir="rtl" style={{ background: "rgba(8,8,8,0.78)", color: "#fff", fontFamily: UI, fontSize: 40, lineHeight: 1.45, padding: "4px 18px 8px", borderRadius: 6, maxWidth: 1500, textAlign: "center" }}>{c.ar}</div>
      {lang === "en" && <div style={{ background: "rgba(8,8,8,0.78)", color: "#fff", fontFamily: LATIN, fontWeight: 500, fontSize: 34, lineHeight: 1.35, padding: "6px 18px", borderRadius: 6, maxWidth: 1500, textAlign: "center" }}>{c.en}</div>}
    </div>
  );
};

/** The chapter's name, small, for a few seconds as it begins (as tutorials do; the video's chapters say the same). */
const ChapterTag: React.FC<{ ed: Ed; t: number; lang: Lang }> = ({ ed, t, lang }) => {
  const c = [...ed.chapters].reverse().find((ch) => t >= ch.f);
  if (!c || c.id === "c00") return null;
  const k = Math.min(ramp(t, c.f, 0.45), 1 - ramp(t, c.f + 3.6, 0.5));
  if (k <= 0) return null;
  const AR = lang === "ar";
  // (numbered in the film's order: a chapter left out leaves no gap)
  const n = ed.chapters.findIndex((ch) => ch.id === c.id);
  return (
    <div dir={AR ? "rtl" : "ltr"} style={{ position: "absolute", bottom: 56, [AR ? "right" : "left"]: 56, opacity: k, transform: `translateY(${(1 - k) * 12}px)`, display: "flex", alignItems: "center", gap: 14, background: "rgba(0,58,59,0.92)", color: "#fff", borderRadius: 16, padding: "12px 24px 14px", boxShadow: "0 10px 30px rgba(0,0,0,0.18)" }}>
      <span style={{ fontFamily: LATIN, fontWeight: 700, fontSize: 30, color: "#7fd8c9" }}>{n}</span>
      <span style={{ fontFamily: AR ? UI : LATIN, fontWeight: AR ? 700 : 600, fontSize: 32 }}>{CHAPTER_NAMES[lang][c.id]}</span>
    </div>
  );
};

const Audio: React.FC<{ ed: Ed; lang: Lang }> = ({ ed, lang }) => {
  const { fps } = useVideoConfig();
  const at = (s: number) => Math.max(0, Math.round(s * fps));
  // the lesson's own sound under the narration: none (owner 12-17: "very noisy" softly under the voice); between lines a
  // little of it, the level eased over 0.3 s each way; in full where the sheikh is listened to
  const RAMP = 0.3;
  const voiced = (t: number) => {
    let k = 0;
    for (const l of ed.lines) {
      const a = l.f - 0.15, b = l.f + l.dur + 0.1;
      const d = t < a ? a - t : t > b ? t - b : 0;
      if (d < RAMP) k = Math.max(k, 1 - ease.inOut(d / RAMP));
    }
    return k;
  };
  const listening = (t: number) => ed.listens.some(([a, b]) => t >= a && t <= b);
  // the lesson's own sound, piece by piece, where its clock runs
  const lessonBits: { f0: number; f1: number; lt: number; media: number }[] = [];
  for (const p of ed.pieces) {
    if (QUIET_TAKES.has(p.take.replace(/-(ar|en)$/, ""))) continue;
    for (const r of runsOf(TAKES[p.take])) {
      if (!SOUNDS.has(r.media)) continue;
      const a = Math.max(p.va, r.va), b = Math.min(p.vb, r.vb);
      if (b - a > 0.05) lessonBits.push({ f0: p.f0 + (a - p.va), f1: p.f0 + (b - p.va), lt: r.lt0 + (a - r.va), media: r.media });
    }
  }
  return (
    <>
      {ed.lines.map((l, i) => (
        <Sequence key={`l${i}`} from={at(l.f)} durationInFrames={Math.ceil((l.dur + 0.3) * fps)}>
          <Html5Audio src={staticFile(soundFile(lang, l.id))} />
        </Sequence>
      ))}
      {lessonBits.map((b, i) => (
        <Sequence key={`s${i}`} from={at(b.f0)} durationInFrames={Math.max(1, Math.round((b.f1 - b.f0) * fps))}>
          <Html5Audio
            src={staticFile(`audio/tut/lesson-${b.media}.mp3`)}
            trimBefore={Math.max(0, Math.round(b.lt * fps))}
            volume={(fr) => {
              const t = b.f0 + fr / fps;
              const edge = Math.min(clamp((t - b.f0) / 0.12), clamp((b.f1 - t) / 0.12));
              const v = (listening(t) ? 0.95 : 0.14) * (1 - voiced(t));
              return v * edge;
            }}
          />
        </Sequence>
      ))}
      <Sequence from={0} durationInFrames={Math.ceil(ed.duration * fps)}>
        <Html5Audio src={staticFile("audio/sfx/room.wav")} loop volume={(fr) => 0.06 * Math.min(1, fr / fps / 1.0) * Math.min(1, (ed.duration - fr / fps) / 1.0)} />
      </Sequence>
      {ed.clicks.map((c, i) => (
        <Sequence key={`c${i}`} from={at(c.f - 0.01)} durationInFrames={Math.ceil(0.5 * fps)}>
          <Html5Audio src={staticFile("audio/sfx/trackpad.wav")} volume={0.16} />
        </Sequence>
      ))}
      {ed.keys.map((k, i) => (
        <Sequence key={`k${i}`} from={at(k - 0.01)} durationInFrames={Math.ceil(0.4 * fps)}>
          <Html5Audio src={staticFile(`audio/sfx/key${(i % 3) + 1}.wav`)} volume={0.05} />
        </Sequence>
      ))}
    </>
  );
};

const EDITS: Partial<Record<Lang, Ed>> = {};
const editOf = (lang: Lang) => (EDITS[lang] ??= edit(lang));

export const TutFilm: React.FC<{ lang: Lang; debug?: boolean }> = ({ lang, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ed = editOf(lang);
  const cam = camAt(ed, t);
  const s = SW / cam.w;
  const fadeIn = ramp(t, 0, 0.6);
  const fadeOut = 1 - ramp(t, ed.duration - 1.2, 1.0);
  // the next day: through black, held, its words on it
  const dark0 = ed.dayIn - DAY_HOLD;
  const night = Number.isFinite(ed.dayIn) ? (t < dark0 ? ramp(t, dark0 - DAY_OUT, DAY_OUT) : t < ed.dayIn ? 1 : 1 - ramp(t, ed.dayIn, DAY_IN)) : 0;
  const nightText = Number.isFinite(ed.dayIn) ? Math.min(ramp(t, dark0 + 0.1, 0.4), 1 - ramp(t, ed.dayIn - 0.45, 0.4)) : 0;
  const p = pieceAt(ed, t);
  return (
    <AbsoluteFill style={{ background: "#ffffff", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, transformOrigin: "0 0", transform: `scale(${(OUT_K * s).toFixed(5)}) translate(${(-cam.x).toFixed(3)}px, ${(-cam.y).toFixed(3)}px)`, opacity: Math.min(fadeIn, fadeOut) }}>
        <Screen ed={ed} t={t} lang={lang} />
      </div>
      {night > 0 && <AbsoluteFill style={{ background: "#000", opacity: night }} />}
      {nightText > 0 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: nightText }}>
          <div dir={lang === "ar" ? "rtl" : "ltr"} style={{ color: "#fff", fontFamily: lang === "ar" ? UI : LATIN, fontWeight: lang === "ar" ? 700 : 600, fontSize: 64, transform: `translateY(${((1 - nightText) * 10).toFixed(2)}px)` }}>
            {DAY_TEXT[lang]}
          </div>
        </AbsoluteFill>
      )}
      <Captions ed={ed} t={t} lang={lang} />
      <ChapterTag ed={ed} t={t} lang={lang} />
      <Audio ed={ed} lang={lang} />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 24, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} {p ? `${p.take} v${(p.va + t - p.f0).toFixed(2)}` : ""} {ed.lines.filter((l) => t >= l.f && t <= l.f + l.dur).map((l) => l.id).join(" ")}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const tutDuration = (lang: Lang) => editOf(lang).duration;
export const tutEdit = (lang: Lang) => editOf(lang);
/** The lesson's own sound as the film plays it (for checks): film from/to, lesson time, media. */
export const tutLessonRuns = (lang: Lang) =>
  editOf(lang).pieces.flatMap((p) => runsOf(TAKES[p.take]).map((r) => ({ take: p.take, f0: p.f0 + (Math.max(p.va, r.va) - p.va), lt: r.lt0 + (Math.max(p.va, r.va) - r.va), on: Math.min(p.vb, r.vb) - Math.max(p.va, r.va) > 0.05, media: r.media })));
/** The drawn pointer at film time t (for checks: tmp/tut/pointer-qa.ts). */
export const tutPointer = (lang: Lang, t: number) => pointerAt(editOf(lang), t);
