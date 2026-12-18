import React from "react";
import { AbsoluteFill, Freeze, Html5Audio, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import take from "../../data/f1-take.json";
import { DISPLAY, loadFonts } from "../../lib/fonts";
import { clamp, ease, ramp, soft } from "../../lib/motion";
import type { Timeline } from "../../lib/timeline";
import { IPhone } from "../../parts/devices";
import { C } from "../../theme";
import { Wall } from "../../v2/scenes/Room";
import { Obj, path, type Pose, World } from "../../v2/world";
import { type Cut, cutAt, EndCard, Footage, Lines, Push, pushShift, type Shape, takeTime, Title, TopVeil, Touch } from "../parts";
import { f1Timeline } from "./plan";

// Feature film 1, البحث في فقيه, on the new UI (2026-12-06, second cut): the real iPhone app in its four-tab layout, one
// recorded take (capture/ios/run.sh ios-f1n-take, test09FeatureSearchNewUI; made into footage by
// scripts/features/take2.py), cut to the narration.
// - Every tap is a fingertip where the test touched, landing just before the screen answers, with time to be read; the
//   camera holds still while a finger works and moves only between taps.
// - Typing: the take types one letter at a time; the film shows each letter's own frame at a person's pace, with a key
//   sound on each (the sound and the letter land on the same frame).
// - Nothing on the page changes in one frame: a field's placeholder, the search page's hint, a list or the results give
//   way to what replaces them in a short dissolve over just their own area, and the loading states between («جارٍ
//   تحميل النتائج…», a blank page, a grayed list) are never shown.
// - The lesson's page is pushed in and popped out by drawing iOS's own slide between two settled frames of the take.

const SW = 1206; // the take's size (iPhone screen, capture px)
const SH = 2622;
const FRAME = SW * 0.035; // the drawn iPhone's frame around its screen
const F = 1800;
const LEAD = 0.32; // a tap's finger lands this long before the screen answers
const PUSH = 0.5;
const POP = 0.45;
const RISE = 0.42; // the keyboard's rise
const HEADER_BOTTOM = 380; // the search page's bar (title and settings) ends about here: it stays put while the page moves
/** What stays put while a page slides: the status bar and the floating tab bar (capture px). */
const FIXED: [number, number][] = [[0, 150], [2290, 2622]];

type Rect = { x: number; y: number; w: number; h: number };
/** `track`: a swipe's row, how far it has moved (capture px) on each frame from `t0` (scripts/features/join_takes.py). */
type Take = {
  file: string; fps: number; frames: number; marks: Record<string, number>; onset: Record<string, number>; box: Record<string, number[]>; keys: Record<string, number[]>; change: number[];
  track?: Record<string, { t0: number; dx: number[] }>;
};
const T = take as unknown as Take;
const has = (n: string) => n in T.marks;
const mark = (n: string) => T.marks[n];
const onset = (n: string) => T.onset[n];
const box = (n: string): Rect => {
  const [x, y, w, h] = T.box[n] ?? [0, 0, 0, 0];
  return { x, y, w, h };
};
const frame1 = 1 / 60;

/** The first moment after `after` (take s) the screen changes a lot: results arriving, a list redrawn. */
const arrive = (after: number, min = 1500, within = 6) => {
  const i0 = Math.ceil(after * T.fps);
  for (let i = i0; i < Math.min(T.change.length, i0 + within * T.fps); i++) if (T.change[i] > min) return i / T.fps;
  return after;
};
/** The last moment in [a, b] (take s) the screen changed a lot: where a step's answer finally landed (a list loaded
 *  after its «جارٍ تحميل النتائج…»), or `fallback` where nothing did. */
const lastChange = (a: number, b: number, min: number, fallback: number) => {
  let found = -1;
  for (let i = Math.max(0, Math.ceil(a * T.fps)); i <= Math.min(T.change.length - 1, Math.floor(b * T.fps)); i++) if (T.change[i] > min) found = i;
  return found < 0 ? fallback : found / T.fps;
};
/** A step's settled screen before the finger touched (0.5 s before its mark: the test waits 2 s or more between steps). */
const before = (step: string) => mark(step) - 0.5;
/** When the screen first answered a step: its first visible change from 0.3 s before its mark (a mark can be late by
 *  that much), or its onset where there is none. (Not the onset itself: with the keyboard up, the caret's blink is the
 *  first change after a mark; the filter's answer came 1.3 s later.) */
const start = (step: string) => {
  const i0 = Math.ceil((mark(step) - 0.3) * T.fps);
  for (let i = Math.max(1, i0); i < Math.min(T.change.length, i0 + 3 * T.fps); i++) if (T.change[i] > 40) return i / T.fps;
  return onset(step);
};
/** When the screen has come to rest after `after`: the start of the first `span` s with (almost) nothing changing. */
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

/** Where things are on the take's screen (capture px, measured on its frames). */
const CONTENT_TOP = 724; // the search page's results area starts under the row of result kinds
const GLASS_TOP = 1456; // with the keyboard up: the glass bar above it (the page shows through it, blurred)
const KB_TOP = 1630; // and the keyboard itself
const PAGE = "#ffffff"; // the search page's own background (its blank, loading state)
/** The results area above the keyboard, and with the glass bar (held from a frame that has the same bar). */
const CONTENT: Rect = { x: 0, y: CONTENT_TOP, w: SW, h: GLASS_TOP - CONTENT_TOP };
const CONTENT_GLASS: Rect = { x: 0, y: CONTENT_TOP, w: SW, h: KB_TOP - CONTENT_TOP };
const GLASS: Rect = { x: 0, y: GLASS_TOP, w: SW, h: KB_TOP - GLASS_TOP };
/** With the keyboard down: the results (under «تحميل النتائج», the same for every kind) down to the floating tab bar,
 *  and the bar (the results show through it). */
const RESULTS_TOP = 860;
const RESULTS_AREA: Rect = { x: 0, y: RESULTS_TOP, w: SW, h: FIXED[1][0] - RESULTS_TOP };
const TAB_BAR: Rect = { x: 0, y: FIXED[1][0], w: SW, h: SH - FIXED[1][0] };
const inset = (r: Rect, d: number): Rect => ({ x: r.x + d, y: r.y + d, w: r.w - 2 * d, h: r.h - 2 * d });
const grow = (r: Rect, d: number) => inset(r, -d);

/** The lesson's player in the take (capture px), its «صوتيات | فيديو» switch, and his lesson's video
 *  (public/video/lesson-82586-1374.mp4 starts at YouTube 1374.0 s; YouTube runs 0.035 s ahead of the hosted audio,
 *  whose clock the transcript and the insert keep): the hit's minute, and his first word. */
const PLAYER = { x: 0, y: 348, w: 1206, h: 670 };
const SWITCH = { x: 832, y: 383, w: 338, h: 91 };
const VIDEO_FROM = 1374.0;
const HIT = 1377.0 + 0.035 - VIDEO_FROM;
const INSERT_AT = 1378.9 + 0.035 - VIDEO_FROM;

/** An area of the screen held as it was at take time `src` (or a plain colour) from film time `from`, then dissolved
 *  into what the footage under it shows, from `at` for `dur` s. */
type Veil = { from: number; at: number; dur: number; r: Rect; src?: number; color?: string };
type Tap = { step: string; at: number; hold?: number };
/** The keyboard coming up, drawn: the simulator brings up the bar above the keyboard first and then shows the whole
 *  keyboard in one frame (and moves the page in steps), so the film slides the settled keyboard (take time `over`) up over
 *  the page as it was (`under`), the page moving up by `scroll` px as iOS does. */
type Rise = { at: number; dur: number; under: number; over: number; scroll: number };
/** The keyboard going down as a result kind is tapped, drawn: the keyboard (from `under`) slides away over the page held
 *  blank (the answers before dissolving out; «جارٍ تحميل النتائج…» never shown), and the new results (`over`) fade in. */
type Drop = { at: number; dur: number; under: number; over: number };
/** The row of result kinds swiped to its end, drawn: the simulator records a swipe unevenly (the row jumps as it starts,
 *  frames repeat) and the test's finger, held still before it lifts, stops the row for 0.15 s before it coasts on; the
 *  film moves the row's band (from the settled frames before, `under`, and after, `after`, the row moved `total` px)
 *  under the finger for `drag` px at `v` px/s, then lets it coast to its end, slowing to a stop as iOS does. */
type Swipe = { step: string; at: number; under: number; after: number; total: number; drag: number; v: number };
const ROW: Rect = { x: 0, y: 574, w: SW, h: 146 }; // the row of result kinds (white above and below it)
const SWIPE_ACCEL = 0.06; // the finger getting up to speed
const SWIPE_EASE = 2.5; // the coast: (1 - w)^2.5, leaving at the finger's speed
const swipeParts = (s: Swipe) => {
  const dragT = SWIPE_ACCEL + (s.drag - 0.5 * s.v * SWIPE_ACCEL) / s.v;
  const coastT = (SWIPE_EASE * (s.total - s.drag)) / s.v;
  return { dragT, coastT, dur: dragT + coastT };
};
/** How far the row has moved (capture px) at film time t. */
const swipeAt = (s: Swipe, t: number) => {
  const u = t - s.at;
  const { dragT, coastT } = swipeParts(s);
  if (u <= 0) return 0;
  if (u < SWIPE_ACCEL) return (0.5 * s.v * u * u) / SWIPE_ACCEL;
  if (u < dragT) return 0.5 * s.v * SWIPE_ACCEL + s.v * (u - SWIPE_ACCEL);
  const w = Math.min(1, (u - dragT) / coastT);
  return s.drag + (s.total - s.drag) * (1 - Math.pow(1 - w, SWIPE_EASE));
};
type Edit = {
  beats: Cut[]; K: Record<string, number>; taps: Tap[]; swipes: Swipe[]; keys: { at: number; del: boolean }[]; veils: Veil[]; rises: Rise[]; drops: Drop[];
  LESSON: number; VIDEO: number; BACK: number; UNDER: number; frames: Record<string, number>;
};

/** The text each typing step types (for the pauses between words). */
const TYPED: Record<string, string> = { "type-1": "أيهما أفضل طلب العلم", "type-2": " أم النوافل", "type-name": "الشنكيطي", "type-name-query": "الشنقيطي" };

/** The edit: which moment of the take the phone shows when, timed from the narration. `K` holds the film time each
 *  step is answered on screen (for the touches, the camera and the spotlights). */
const edit = (tl: Timeline): Edit => {
  const { S, E, cue } = tl;
  const beats: Cut[] = [];
  const K: Record<string, number> = {};
  const taps: Tap[] = [];
  const swipes: Swipe[] = [];
  const keys: { at: number; del: boolean }[] = [];
  const veils: Veil[] = [];
  const rises: Rise[] = [];
  const drops: Drop[] = [];
  const frames: Record<string, number> = {}; // take times of the settled frames the spotlights were measured on
  const show = (at: number, from: number, until: number, xf?: number) => beats.push({ at, from, until, xf });
  // a tap: while the finger lands, the screen held as it was (a settled frame from before the touch: a mark can be up to
  // ~0.2 s off, and the step's own first change, often a loading state, must not slip in); then, from the screen's first
  // change, its answer played for `play` s and held. "hold": only the landing; the film goes to the answer itself.
  const tap = (step: string, answer: number, play: number | "hold" = 1.4, opts: { xf?: number; hold?: number; keyboard?: { scroll: number }; to?: number } = {}) => {
    if (!has(step)) return;
    beats.push({ at: answer - LEAD, from: before(step), until: before(step) });
    if (opts.keyboard) {
      // the keyboard drawn rising (see Rise), then the take's own settled frame with it up
      const s0 = start(step);
      const over = rest(lastChange(s0, s0 + 1.2, 9000, s0 + 0.5) + 0.05);
      rises.push({ at: answer, dur: RISE, under: before(step), over, scroll: opts.keyboard.scroll });
      beats.push({ at: answer, from: over, until: over });
    } else if (opts.to !== undefined) beats.push({ at: answer - 0.01, from: opts.to, until: opts.to, xf: opts.xf });
    else if (play !== "hold") beats.push({ at: answer - 0.01, from: start(step) - 0.01, until: start(step) + play, xf: opts.xf });
    K[step] = answer;
    taps.push({ step, at: answer, hold: opts.hold });
  };
  // typing: each letter's own frame (the first after it lands), at a person's pace: a little uneven, a breath after a
  // space; deleting runs faster as the key is held. Returns the film time after the last letter.
  const lettersAt: Record<string, number[]> = {};
  const letters = (group: string, at: number, pace = 0.105) => {
    const L = T.keys[group];
    if (!L?.length) return at;
    lettersAt[group] = [];
    const text = Array.from(TYPED[group] ?? "");
    const del = group.startsWith("erase");
    let f = at;
    L.forEach((lt, i) => {
      const next = L[i + 1];
      // the letter at rest (its neighbours reshaped, the caret moved): a little after it lands, before the next one
      const shown = next !== undefined ? Math.min(lt + 0.15, next - 2 * frame1) : lt + 0.15;
      beats.push({ at: f, from: shown, until: shown });
      keys.push({ at: f, del });
      lettersAt[group].push(f);
      const jitter = [0, 0.018, -0.012, 0.01, -0.016, 0.006, 0.014, -0.008][i % 8];
      f += del ? Math.max(0.028, 0.07 - i * 0.006) : pace + jitter + (text[i + 1] === " " ? 0.02 : 0) + (text[i] === " " ? 0.05 : 0);
    });
    K[group] = at;
    K[`${group}-end`] = f;
    return f;
  };
  const first = (group: string) => T.keys[group][0];
  const lastKey = (group: string) => T.keys[group][T.keys[group].length - 1];

  // the app's home under the feature's name
  const tabAt = S("s1") - 0.75;
  show(0, before("search-tab") - 1.8, before("search-tab"));
  // the search tab, the camera close on the tab bar (owner 2026-12-07: «always zoom on the bottom bar to show the tab»):
  // its page (a tab switch: dissolved, not cut; to the page drawn, past the few blank frames before it)
  tap("search-tab", tabAt, 0, { xf: 0.24, to: rest(arrive(start("search-tab") + 0.05, 3000) + 0.05) });
  // the field: the keyboard rises
  if (has("tap-field")) tap("tap-field", S("s1") + 1.05, 0, { keyboard: { scroll: 0 } });
  // the question's first words, a letter at a time: the field's placeholder gives way to the first letter; the page's
  // suggestions stay for the first two letters (as in the app) and fade as the third starts the search; the page is held
  // blank until the answers come up under the question. (The take shows «اكتب 3 أحرف على الأقل للبحث» from the second
  // letter to the thirteenth: the app cancels its search at each key, and at the take's pace, a letter every half
  // second, no search finished before the next key; the stale message is not shown.)
  const fieldBox = inset(box("type-1"), 6);
  const at1 = S("s1") + 1.72;
  const end1 = letters("type-1", at1);
  const R1 = Math.max(end1 + 0.25, cue("s2", "الإجابات") - 0.05);
  const r1 = rest(arrive(lastKey("type-1") + 0.05) + 0.1);
  show(R1, r1, r1);
  veils.push({ from: at1 - 0.02, at: at1, dur: 0.18, r: fieldBox, src: first("type-1") - 0.05 });
  const L1 = T.keys["type-1"];
  const shownAt = (i: number) => Math.min(L1[i] + 0.15, L1[i + 1] - 2 * frame1); // the take time of letter i's frame
  const third = lettersAt["type-1"][2]; // film time of the third letter
  veils.push({ from: third, at: R1, dur: 0.4, r: CONTENT, color: PAGE });
  veils.push({ from: third, at: R1, dur: 0.4, r: GLASS, src: shownAt(2) });
  veils.push({ from: at1, at: third, dur: 0.3, r: CONTENT_GLASS, src: shownAt(1) });
  K.answers = R1;
  // the rest of the question; the answers change (the first answers held until the new ones are in, then dissolved)
  const at2 = cue("s2", "وأنت");
  const end2 = letters("type-2", at2);
  const R2 = Math.max(end2 + 0.22, cue("s2", "تكتب", "end") + 0.15);
  const r2 = rest(arrive(lastKey("type-2") + 0.05) + 0.1);
  show(R2, r2, r2);
  veils.push({ from: at2, at: R2, dur: 0.4, r: CONTENT_GLASS, src: r1 });
  K.R2 = R2;
  frames.results = r2;
  // (the keyboard stays up: the first answer is read above it; tapping the filter puts it away)

  // the filters; the speakers; his name, with ك for ق; the right man comes up anyway; picked
  tap("open-filters", S("s3") - 0.45, 1.2);
  // the speakers: the section opens on «جارٍ تحميل النتائج…» until its list loads: from the finger, dissolved to the list
  tap("open-speakers", cue("s3", "بالمتحدث") + 0.05, "hold");
  const sp = rest(lastChange(start("open-speakers") - 0.1, mark("tap-speaker-field") - 0.3, 1500, onset("open-speakers") + 0.5) + 0.03);
  show(K["open-speakers"], sp, sp, 0.3);
  // its field: the keyboard rises and the page moves up with it (the finger lifts at once)
  tap("tap-speaker-field", cue("s3", "ولو") - 0.3, 0, { hold: 0.06, keyboard: { scroll: box("tap-speaker-field").y - box("type-name").y } });
  // his name, a letter at a time; the list (held as it was) gives way to the names that match
  const atN = cue("s3", "أخطأت") - 0.05;
  const endN = letters("type-name", atN, 0.11);
  const nameBox = box("type-name");
  const LIST: Rect = { x: 0, y: nameBox.y + nameBox.h + 12, w: SW, h: KB_TOP - (nameBox.y + nameBox.h + 12) };
  const an = rest(lastChange(lastKey("type-name"), mark("pick") - 0.3, 300, lastKey("type-name") + 0.4) + 0.05);
  K.names = Math.max(endN + 0.2, cue("s3", "أخطأت") + 1.0);
  show(K.names, an, an);
  veils.push({ from: atN, at: K.names, dur: 0.4, r: LIST, src: first("type-name") - 0.05 });
  frames.names = an;
  // picked: his row ticked; then the keyboard down and his row on top (the app takes a while to redo the list: from the
  // tick, dissolved to the list at rest)
  // (the keyboard goes down as the list is redone: the take's own motion, a quarter of a second; then the results behind
  // the filters reload for him, blank for two frames: dissolved past, to the screen at rest)
  tap("pick", E("s3") + 0.5, 0.6);
  const picked = rest(lastChange(start("pick") + 0.3, mark("open-duration") - 0.3, 800, start("pick") + 1.2) + 0.05);
  show(K.pick + 0.6, picked, picked, 0.3);
  frames.picked = picked;

  // the duration, then the date: each section opened (opening one closes the one before)
  // (the app opens a section in one frame: dissolved)
  tap("open-duration", S("s4_1") - 0.3, 0, { to: rest(start("open-duration") + 0.02) + 0.05, xf: 0.28 });
  tap("open-date", cue("s4_1", "وتاريخ") + 0.02, 0, { to: rest(start("open-date") + 0.02) + 0.05, xf: 0.28 });
  frames.duration = start("open-duration") + 1.0;
  frames.date = start("open-date") + 1.0;
  // the order: the one tap closes the filters and opens it; the order the results already have, chosen
  tap("open-sort", S("s4_2") + 0.1, 1.1);
  // (the menu closes in two frames: dissolved)
  tap("pick-sort", E("s4_2") + 0.45, 0, { to: rest(start("pick-sort") + 0.02) + 0.05, xf: 0.22 });

  // his answer at 22:57, tapped: the page is pushed in (drawn, from two settled frames)
  const UNDER = before("open-hit");
  K.push = cue("s5", "النتيجة") + 0.12;
  tap("open-hit", K.push, "hold");
  // the lesson's page at rest on its audio with the line at 22:57 lit (the test chose «فيديو» next; the film shows the
  // video in the player and the switch on «فيديو», from the frame after it)
  const LESSON = onset("video") - 0.35;
  const VIDEO = rest(onset("video") + 0.6);
  show(K.push + PUSH, LESSON, LESSON);

  // back: the page popped (drawn), the search as it was left
  K.pop = E("@sheikh") + 0.4;
  taps.push({ step: "back", at: K.pop });
  const BACK = rest(onset("back") + 0.3);
  show(K.pop + POP, BACK, BACK);
  // then his name searched instead: the field tapped at the question's end, the question deleted, his name typed (the
  // answers to the question held until his name's are in)
  tap("tap-field-again", K.pop + POP + 0.6, 0, { keyboard: { scroll: 0 } });
  const atE = K["tap-field-again"] + 0.85;
  const endE = letters("erase", atE);
  const atQ = endE + 0.18;
  const endQ = letters("type-name-query", atQ, 0.1);
  K.named = Math.max(endQ + 0.22, cue("s6_1", "التفريغات") + 0.1);
  const named = rest(arrive(lastKey("type-name-query") + 0.05) + 0.1);
  show(K.named, named, named);
  veils.push({ from: atE - 0.02, at: K.named, dur: 0.4, r: CONTENT, src: BACK });
  veils.push({ from: atE - 0.02, at: K.named, dur: 0.4, r: GLASS, src: first("erase") - 0.05 });
  // the emptied field's placeholder gives way to his name's first letter
  veils.push({ from: atQ - 0.02, at: atQ, dur: 0.18, r: inset(box("type-name-query"), 6), src: first("type-name-query") - 0.05 });
  // each kind of result as it is named (each first shows «جارٍ تحميل النتائج…» for about half a second: from the
  // finger, dissolved to its results). The row of kinds runs past the screen's left edge (right to left): «المواد» is
  // tapped where it is; then the row is swiped to its end, the fingertip riding on it, and the other kinds are tapped
  // whole on screen. (The swipe is a second take, test10FeatureSearchTabs, the same search set up again, joined after
  // the first by scripts/features/join_takes.py: the first's «المواد» drops the keyboard onto the second's «المواد».)
  const TABS = ["المواد", "قوائم التشغيل", "المتحدثون", "القنوات"] as const;
  const settledAfter = (step: string, next: number) => Math.min(rest(lastChange(start(step) - 0.1, next - 0.3, 1500, start(step) + 0.5) + 0.03), next - 0.35);
  const atM = S("s6_2") + 0.1;
  let free = atM + 0.65; // when the screen is free for the next finger
  const track = T.track?.["swipe-kinds"];
  if (has("tab-المواد")) {
    let over = settledAfter("tab-المواد", mark("tab-المواد") + 3);
    if (track) {
      // the swipe (see Swipe), measured on the second take: the frame before the row moves, the row at rest after, how
      // far it went and how far with the finger on it (until it first stood still)
      const dx = track.dx;
      const moving = dx.flatMap((v, i) => (i > 0 && v !== dx[i - 1] ? [i] : []));
      const s0 = track.t0 + (moving[0] - 1) / T.fps;
      const after = rest(track.t0 + moving[moving.length - 1] / T.fps + 0.05);
      const stop = moving.findIndex((i, j) => j > 0 && i - moving[j - 1] > 4);
      const total = dx[dx.length - 1];
      over = s0; // the second take's «المواد» at rest, right before the swipe
      const sw: Swipe = { step: "swipe-kinds", at: atM + 0.62, under: s0, after, total, drag: stop > 0 ? dx[moving[stop - 1]] : total * 0.45, v: 1500 };
      swipes.push(sw);
      // under the drawn row, the page dissolved to the frame after (its text is redrawn, faintly, as the row moves)
      show(sw.at + 0.15, after, after, 0.4);
      K.swipe = sw.at;
      free = sw.at + swipeParts(sw).dur;
    }
    // the first take's «المواد» drops the keyboard (see Drop)
    tap("tab-المواد", atM, 0, { to: over });
    drops.push({ at: atM, dur: 0.3, under: before("tab-المواد"), over });
  }
  TABS.forEach((tab, i) => {
    const step = `tab-${tab}`;
    if (i === 0 || !has(step)) return;
    const at = Math.max(S(`s6_${i + 2}`) + 0.1, free + 0.2);
    const next = i < TABS.length - 1 ? mark(`tab-${TABS[i + 1]}`) : T.frames / T.fps - 0.05;
    const got = settledAfter(step, next);
    // the chips' selection changes at once (a short dissolve); the old results go to the blank page and the new come in
    // from it (two lists dissolved into each other read as a ghosted page)
    tap(step, at, "hold");
    show(at, got, got);
    const was = before(step);
    veils.push({ from: at - 0.02, at: at + 0.14, dur: 0.3, r: RESULTS_AREA, color: PAGE });
    veils.push({ from: at - 0.02, at: at + 0.14, dur: 0.3, r: TAB_BAR, src: was });
    veils.push({ from: at - 0.02, at, dur: 0.14, r: RESULTS_AREA, src: was });
    veils.push({ from: at - 0.02, at, dur: 0.14, r: { x: 0, y: 0, w: SW, h: RESULTS_TOP }, src: was });
    free = at + 0.5;
  });

  beats.sort((a, b) => a.at - b.at);
  return { beats, K, taps, swipes, keys, veils, rises, drops, LESSON, VIDEO, BACK, UNDER, frames };
};

/** A camera that looks at the screen's point (fx, fy) (capture px) and shows it at the frame's point (ax, ay), the
 *  screen at `s` frame px per capture px. */
const aim = (W: number, H: number, fx: number, fy: number, s: number, ax: number, ay: number, extra: Partial<Pose> = {}): Partial<Pose> => ({
  x: fx - SW / 2 - (ax - W / 2) / s, y: fy - SH / 2 - (ay - H / 2) / s, z: 0, s, rx: 0, ry: 0, rz: 0, focus: 0, ...extra,
});

/** The narration's band above the phone (frame px from the top). */
const bandFor = (tall: boolean) => (tall ? 470 : 300);

/** The camera at film time t: shots that show a band of the screen's rows under the narration, never closer than 0.86
 *  frame px per capture px (the screen's whole width always in frame: its lines are never cut), reached between taps
 *  and held while a finger works. */
const useCamera = (tl: Timeline, K: Record<string, number>, W: number, H: number, tall: boolean, t: number): Pose => {
  const { S, E } = tl;
  const top = bandFor(tall);
  const avail = H - top - (tall ? 50 : 30);
  const rows = (y0: number, y1: number, extra: Partial<Pose> = {}) => aim(W, H, SW / 2, (y0 + y1) / 2, Math.min(0.86, avail / (y1 - y0)), W / 2, top + avail / 2, extra);
  const P = <A,>(a: A, b: A) => (tall ? a : b);
  const OPEN = (extra: Partial<Pose> = {}) => rows(-90, SH + 90, extra);
  const SEARCH = P(rows(330, 1980), rows(330, 1520));
  // the floating tab bar (its pill: rows 2376–2560), close, low in the frame under the narration's band
  const TABBAR = P(aim(W, H, SW / 2, 2468, 0.92, W / 2, H * 0.78), aim(W, H, SW / 2, 2468, 0.8, W / 2, H * 0.72));
  // the filters: from the row of result kinds down (the page moves up under the bar when the speaker field takes the
  // keyboard: the bar's top stays above the frame, under the narration)
  const FILTERS = P(rows(540, 2170), rows(560, 1940));
  const RESULTS = P(rows(330, 1970), rows(330, 1520));
  const LESSON = P(rows(160, 1800), rows(330, 1770));
  const SHEIKH = P(rows(250, 1780), rows(330, 1770));
  const k = (time: number, pose: Partial<Pose>, hold = false) => ({ t: time, pose, hold });
  const fieldTap = K["tap-field"] ?? K["search-tab"] + 1.0;
  return path([
    k(0, OPEN({ ry: -7, rx: 2 })),
    k(0.65, OPEN(), true),
    // close on the tab bar for the tab's finger (an unhurried 1.4 s), then out to the search page before the field
    k(K["search-tab"] - 0.2, TABBAR, true),
    k(K["search-tab"] + 0.3, TABBAR, true),
    k(fieldTap - LEAD - 0.12, SEARCH, true),
    // down a little once the answers are in (the first answer read; the field above is not needed again until the end)
    k(K.R2 + 0.45, SEARCH, true),
    k(K.R2 + 1.3, FILTERS, true),
    k(K.push - 0.05, FILTERS, true),
    k(K.push + PUSH + 0.7, LESSON),
    k(S("@sheikh") - 0.4, LESSON, true),
    k(S("@sheikh") + 0.6, SHEIKH),
    k(E("@sheikh") + 0.2, SHEIKH, true),
    k(K.pop + POP + 0.35, RESULTS, true),
    k(S("cta") - 0.8, RESULTS, true),
    k(S("cta") + 0.25, rows(-1400, SH + 1400)),
  ])(t);
};

/** One still of the take, clipped to a box (capture px), at x offset `dx`. */
const Patch: React.FC<{ time: number; r: Rect; dx?: number; radius?: number; opacity?: number }> = ({ time, r, dx = 0, radius = 0, opacity = 1 }) => {
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: r.x + dx, top: r.y, width: r.w, height: r.h, overflow: "hidden", borderRadius: radius, opacity }}>
      <div style={{ position: "absolute", left: -r.x, top: -r.y, width: SW, height: SH }}>
        <Freeze frame={0}>
          <OffthreadVideo src={staticFile(T.file)} trimBefore={Math.round(time * fps)} muted style={{ width: SW, height: SH, display: "block" }} />
        </Freeze>
      </div>
    </div>
  );
};

/** One still of the take over the whole screen, clipped to the rows [top, bottom) and moved down by `dy` px. */
const Still: React.FC<{ time: number; top: number; bottom: number; dy?: number; opacity?: number }> = ({ time, top, bottom, dy = 0, opacity = 1 }) => {
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, clipPath: `inset(${top}px 0 ${SH - bottom}px 0)`, transform: `translateY(${dy.toFixed(2)}px)`, opacity }}>
      <Freeze frame={0}>
        <OffthreadVideo src={staticFile(T.file)} trimBefore={Math.round(time * fps)} muted style={{ width: SW, height: SH, display: "block" }} />
      </Freeze>
    </div>
  );
};

/** The keyboards rising (see Rise): the page as it was (its bar and the floating tab bar fixed, the rest moving up by
 *  `scroll`), the settled page dissolving in over the second half (the field's focus ring, the page's own redraw), and
 *  the settled keyboard sliding up from below the screen. */
const Rises: React.FC<{ list: Rise[]; t: number }> = ({ list, t }) => (
  <>
    {list.map((r, i) => {
      if (t < r.at || t >= r.at + r.dur) return null;
      const p = ease.outQuint(clamp((t - r.at) / r.dur));
      const settle = ease.inOut(clamp((p - 0.45) / 0.55));
      return (
        <div key={i} style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, overflow: "hidden", background: "#fff" }}>
          <Still time={r.under} top={0} bottom={HEADER_BOTTOM} />
          <Still time={r.under} top={HEADER_BOTTOM} bottom={FIXED[1][0]} dy={-r.scroll * p} />
          <Still time={r.over} top={HEADER_BOTTOM} bottom={GLASS_TOP} dy={r.scroll * (1 - p)} opacity={settle} />
          <Still time={r.under} top={FIXED[1][0]} bottom={SH} />
          <Still time={r.over} top={GLASS_TOP} bottom={SH} dy={(SH - GLASS_TOP) * (1 - p)} />
        </div>
      );
    })}
  </>
);

/** The keyboards going down (see Drop). */
const Drops: React.FC<{ list: Drop[]; t: number }> = ({ list, t }) => (
  <>
    {list.map((d, i) => {
      const fade = 0.35;
      // from just before its start: the tap's cut to the page after comes 0.01 s early, which a frame can land in
      if (t < d.at - 0.012 || t >= d.at + d.dur + fade) return null;
      const p = ease.inOut(clamp((t - d.at) / d.dur));
      const old = 1 - ease.inOut(clamp((t - d.at) / 0.18));
      const blank = 1 - ease.inOut(clamp((t - d.at - d.dur) / fade));
      return (
        <div key={i} style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, overflow: "hidden" }}>
          <Still time={d.over} top={0} bottom={SH} />
          <div style={{ position: "absolute", left: 0, top: CONTENT_TOP, width: SW, height: FIXED[1][0] - CONTENT_TOP, background: PAGE, opacity: blank }} />
          {old > 0 && <Still time={d.under} top={0} bottom={GLASS_TOP} opacity={old} />}
          {p < 1 && <Still time={d.under} top={GLASS_TOP} bottom={SH} dy={(SH - GLASS_TOP) * p} />}
        </div>
      );
    })}
  </>
);

/** One still of the take in a band of the row (screen x from `x0` to `x1`), its content moved right by `shift` px. */
const RowLayer: React.FC<{ time: number; shift: number; x0: number; x1: number; opacity?: number }> = ({ time, shift, x0, x1, opacity = 1 }) => {
  const { fps } = useVideoConfig();
  if (x1 <= x0 || opacity <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x0, top: ROW.y, width: x1 - x0, height: ROW.h, overflow: "hidden", opacity }}>
      <div style={{ position: "absolute", left: shift - x0, top: -ROW.y, width: SW, height: SH }}>
        <Freeze frame={0}>
          <OffthreadVideo src={staticFile(T.file)} trimBefore={Math.round(time * fps)} muted style={{ width: SW, height: SH, display: "block" }} />
        </Freeze>
      </div>
    </div>
  );
};

/** The swipes (see Swipe): the row's band from its frame after, moved back by what is left to go, and its frame before,
 *  moved on by what has gone; where both show the same chips the one before gives way to the one after as the row goes,
 *  so the band matches the footage at both ends. */
const Swipes: React.FC<{ list: Swipe[]; t: number }> = ({ list, t }) => (
  <>
    {list.map((s, i) => {
      if (t < s.at || t >= s.at + swipeParts(s).dur) return null;
      const off = swipeAt(s, t);
      // the frame after reaches this far right; the layers overlap there by a few px of the same chips (clipped at the
      // same fractional x, both edges would be antialiased and the page's white would show through as a line)
      const seam = Math.round(off + (SW - s.total));
      const p = ease.inOut(clamp(off / s.total));
      return (
        <div key={i} style={{ position: "absolute", left: 0, top: ROW.y, width: SW, height: ROW.h, overflow: "hidden", background: PAGE }}>
          <div style={{ position: "absolute", left: 0, top: -ROW.y, width: SW, height: SH }}>
            <RowLayer time={s.after} shift={off - s.total} x0={0} x1={Math.min(SW, seam + 3)} />
            <RowLayer time={s.under} shift={off} x0={Math.max(0, seam - 3)} x1={SW} />
            <RowLayer time={s.under} shift={off} x0={Math.ceil(off)} x1={Math.min(SW, seam - 3)} opacity={1 - p} />
          </div>
        </div>
      );
    })}
  </>
);

/** The held areas and their dissolves (see Veil). */
const Veils: React.FC<{ list: Veil[]; t: number }> = ({ list, t }) => (
  <>
    {list.map((v, i) => {
      if (t < v.from || t > v.at + v.dur) return null;
      const o = 1 - ease.inOut(clamp((t - v.at) / v.dur));
      if (v.color) return <div key={i} style={{ position: "absolute", left: v.r.x, top: v.r.y, width: v.r.w, height: v.r.h, background: v.color, opacity: o }} />;
      return <Patch key={i} time={v.src ?? 0} r={v.r} opacity={o} />;
    })}
  </>
);

/** Where the lesson's page is (its x offset, capture px) at film time t, or null where it is not on screen. */
const lessonX = (K: Record<string, number>, t: number): number | null => {
  if (t < K.push || t > K.pop + POP) return null;
  if (t < K.push + PUSH) return -(1 - pushShift(t, K.push, PUSH)) * SW;
  if (t > K.pop) return -pushShift(t, K.pop, POP) * SW;
  return 0;
};

/** His lesson's video in the app's player (paused on the minute until it starts, then in step with his voice) and the
 *  switch on «فيديو», moving with the page. */
const LessonVideo: React.FC<{ tl: Timeline; ed: Edit; t: number }> = ({ tl, ed, t }) => {
  const { fps } = useVideoConfig();
  const dx = lessonX(ed.K, t);
  if (dx === null) return null;
  const begin = tl.S("@sheikh") - (INSERT_AT - HIT);
  const time = t < begin ? HIT : HIT + (t - begin);
  return (
    <>
      <div style={{ position: "absolute", left: PLAYER.x + dx, top: PLAYER.y, width: PLAYER.w, height: PLAYER.h, overflow: "hidden", background: "#000" }}>
        <Freeze frame={0}>
          <OffthreadVideo src={staticFile("video/lesson-82586-1374.mp4")} trimBefore={Math.round(time * fps)} muted style={{ width: PLAYER.w, height: PLAYER.h, objectFit: "cover" }} />
        </Freeze>
      </div>
      <Patch time={ed.VIDEO} r={SWITCH} dx={dx} radius={SWITCH.h / 2} />
    </>
  );
};

/** What a line is about, lifted: the rest of the screen veiled, a soft ring round it (capture px; the screen clips). */
type Spot = { from: number; to: number; rect: Rect; radius?: number };
/** Measured on the take's settled frames (capture px): the first answer's card, his answer's card, the duration's and the
 *  date's opened sections. */
const FIRST: Rect = { x: 24, y: 868, w: SW - 48, h: 440 };
const HIT_CARD_H = 470;
const DURATION: Rect = { x: 261, y: 1222, w: 903, h: 552 };
/** the date's section down to the filters' panel's own bottom edge (rows 1590–1592; owner 2026-12-07: the ring cut off the
 *  panel's last strip), its bottom corners round the panel's (radius 29) */
const DATE: Rect = { x: 261, y: 1332, w: 903, h: 266 };
const DATE_RADIUS = 34;
const spots = (tl: Timeline, K: Record<string, number>): Spot[] => {
  const { S, E, cue } = tl;
  const pick = box("pick");
  const hit = box("open-hit");
  const out: Spot[] = [
    // the first answer, its words lit and its minute
    { from: cue("s2", "كلام") + 0.35, to: S("s3") - 0.75, rect: FIRST },
    // his name in the list
    { from: cue("s3", "اسمه") - 0.05, to: K.pick - 0.12, rect: { x: 285, y: pick.y - 34, w: 860, h: pick.h + 68 } },
    // the duration's section, then the date's (each opened by its tap; the date's header has moved up by then)
    { from: K["open-duration"] + 0.35, to: K["open-date"] - LEAD - 0.1, rect: DURATION },
    { from: K["open-date"] + 0.35, to: E("s4_1") + 0.2, rect: DATE, radius: DATE_RADIUS },
    // his answer at 22:57, before it is tapped
    { from: E("s4_2") + 1.0, to: K.push - 0.2, rect: { x: 24, y: hit.y - 26, w: SW - 48, h: HIT_CARD_H } },
  ];
  return out.filter((s) => s.rect.w > 0 && s.to > s.from);
};

const Spotlight: React.FC<{ list: Spot[]; t: number }> = ({ list, t }) => (
  <>
    {list.map((sp, i) => {
      if (t < sp.from || t > sp.to + 0.8) return null; // transparent well before it leaves the page (see parts.tsx Lines)
      const k = ramp(t, sp.from, 0.4, ease.inOut) * (1 - ramp(t, sp.to, 0.32, ease.inOut));
      const r = sp.rect;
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

/** «الشنكيطي ← الشنقيطي»: the wrong letter and the right one, under the line that says it. */
const Misspelling: React.FC<{ tl: Timeline; K: Record<string, number>; t: number; top: number; u: number }> = ({ tl, K, t, top, u }) => {
  const from = tl.cue("s3", "أخطأت");
  const to = K.pick + 0.6;
  if (t < from - 0.1 || t > to + 0.8) return null; // transparent well before it leaves the page (see parts.tsx Lines)
  const k = ramp(t, from, 0.45, ease.outQuint);
  const fix = ramp(t, tl.cue("s3", "اسمه") - 0.1, 0.4, ease.outQuint);
  const out = ramp(t, to, 0.35, ease.in);
  const mark = (ch: string, color: string, on: number) => (
    <span style={{ color, textDecoration: "underline", textDecorationThickness: 4 * u, textUnderlineOffset: 10 * u, opacity: on }}>{ch}</span>
  );
  return (
    <div dir="rtl" style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", opacity: soft(k) * (1 - out), transform: `translateY(${(1 - k) * 16 * u}px)` }}>
      <div style={{ padding: `${10 * u}px ${34 * u}px`, borderRadius: 999, background: "rgba(255,255,255,0.94)", boxShadow: "0 10px 30px rgba(20,60,50,0.16)", fontFamily: DISPLAY, fontSize: 50 * u, color: C.ink, whiteSpace: "nowrap" }}>
        <span>الشن</span>
        {mark("ك", "#c2410c", 1)}
        <span>يطي</span>
        <span style={{ display: "inline-block", width: 70 * u * fix, overflow: "hidden", verticalAlign: "bottom", color: C.sub, textAlign: "center", opacity: fix }}>←</span>
        <span style={{ opacity: fix }}>الشن</span>
        {mark("ق", C.primary, fix)}
        <span style={{ opacity: fix }}>يطي</span>
      </div>
    </div>
  );
};

/** Every fingertip of the edit, where the test touched (the centre of the element it tapped, or its point); a swipe's
 *  moves with what it pressed, frame by frame as the footage shows it. */
const Touches: React.FC<{ ed: Edit; t: number }> = ({ ed, t }) => (
  <>
    {ed.taps.map(({ step, at, hold }) => {
      if (!(step in T.box)) return null;
      const b = box(step);
      return <Touch key={step} t={t} at={at - 0.05} x={b.x + b.w / 2} y={b.y + b.h / 2} hold={hold} />;
    })}
    {ed.swipes.map((s) => {
      if (!(s.step in T.box)) return null;
      const b = box(s.step);
      const { dragT } = swipeParts(s);
      return <Touch key={s.step} t={t} at={s.at - 0.06} x={b.x + b.w / 2 + Math.min(swipeAt(s, t), s.drag)} y={b.y + b.h / 2} hold={dragT + 0.06} />;
    })}
  </>
);

/** The words on screen: as written (the recordings' own text is the voice's script, fully vowelled, and for the sheikh
 *  the speech recognition's: «متعدد» for what he says, «متعدٍّ»). */
const CAPTIONS: Record<string, string> = {
  s1: "اكتب سؤالك من أيّ صفحة في فقيه…",
  s2: "فتظهر الإجابات وأنت تكتب، من كلام العلماء أنفسهم.",
  s3: "ضيّق النتائج بالمتحدّث، ولو أخطأتَ في كتابة اسمه…",
  s4_1: "وبالمدّة وتاريخ النشر،",
  s4_2: "ورتّبها كما تريد.",
  s5: "ثم اضغط على النتيجة، فيبدأ الدرس من اللحظة نفسها.",
  "@sheikh": "قال الإمام الشافعي رحمه الله تعالى: طلبُ العلم أفضلُ من النافلة، لأنّ نفعَ طلب العلم متعدٍّ.",
  s6_1: "ابحث في التفريغات،",
  s6_2: "والموادّ،",
  s6_3: "وقوائم التشغيل،",
  s6_4: "والمتحدّثين،",
  s6_5: "والقنوات.",
};

const AudioTrack: React.FC<{ tl: Timeline; ed: Edit }> = ({ tl, ed }) => {
  const { fps } = useVideoConfig();
  const at = (s: number) => Math.max(0, Math.round(s * fps));
  const sfx: { t: number; name: string; vol: number }[] = [];
  ed.taps.forEach(({ at }) => sfx.push({ t: at - 0.06, name: "tap", vol: 0.22 }));
  // a key sound on the frame each letter lands (the sounds' own attack is ~10 ms in)
  // (deleting: the letters go faster than a held key clicks, so a click at most every 0.08 s)
  let lastDel = -1;
  ed.keys.forEach((k, i) => {
    if (k.del && k.at - lastDel < 0.08) return;
    if (k.del) lastDel = k.at;
    sfx.push({ t: k.at - 0.01, name: k.del ? "key3" : `key${(i % 3) + 1}`, vol: k.del ? 0.06 : 0.075 + (0.02 * ((i * 7) % 3)) / 2 });
  });
  sfx.push({ t: ed.K.push, name: "whoosh", vol: 0.05 }, { t: ed.K.pop, name: "whoosh", vol: 0.045 });
  const src = (id: string) => (id === "cta" ? "audio/vo/cta/ar/cta.wav" : id.startsWith("@") ? `audio/inserts/f1/${id.slice(1)}.wav` : `audio/vo/f1/ar/${id}.wav`);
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

export const Feature1: React.FC<{ shape: Shape; debug?: boolean }> = ({ shape, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const tl = f1Timeline();
  const tall = shape === "9x16";
  const u = W / 1080;
  const ed = edit(tl);
  const cam = useCamera(tl, ed.K, W, H, tall, t);
  const source = takeTime(ed.beats, t);
  // 4:5: taller while the title is up (its words reach ≈300 px), as the phone rises under it to the tab bar
  const band = tall ? 360 : 230 + 90 * (1 - ramp(t, tl.S("s1") - 0.5, 0.6));
  const phoneOut = ramp(t, tl.S("cta") - 0.5, 0.7, ease.in);
  return (
    <AbsoluteFill style={{ background: "#e6efe9", overflow: "hidden" }}>
      <Wall t={t} wall={1} patch={1} W={W} H={H} drift={-t * 7} />
      <AbsoluteFill style={{ opacity: 1 - phoneOut }}>
        <World cam={cam} W={W} H={H} f={F}>
          <Obj x={0} y={0} z={0} w={SW + FRAME * 2} h={SH + FRAME * 2}>
            <IPhone w={SW} shadow={1.2}>
              <Footage src={T.file} cuts={ed.beats} t={t} w={SW} h={SH} />
              <Rises list={ed.rises} t={t} />
              <Drops list={ed.drops} t={t} />
              <Swipes list={ed.swipes} t={t} />
              <Veils list={ed.veils} t={t} />
              <Spotlight list={spots(tl, ed.K)} t={t} />
              <Push src={T.file} t={t} at={ed.K.push} dur={PUSH} under={ed.UNDER} over={ed.LESSON} w={SW} h={SH} fixed={FIXED} />
              <Push src={T.file} t={t} at={ed.K.pop} dur={POP} under={ed.BACK} over={ed.LESSON} w={SW} h={SH} fixed={FIXED} pop />
              <LessonVideo tl={tl} ed={ed} t={t} />
              <Touches ed={ed} t={t} />
            </IPhone>
          </Obj>
        </World>
      </AbsoluteFill>
      {/* the band comes in with the title, before the camera moves in on the tab bar (0.65 s): the phone's top passes under the title on the way */}
      <TopVeil H={H} band={band} opacity={ramp(t, 0.25, 0.4) * (1 - ramp(t, tl.S("cta") - 0.6, 0.5))} />
      <Title name="البحث في فقيه" t={t} until={tl.S("s1")} top={(tall ? 120 : 60) * u} u={u} />
      <Lines
        tl={tl}
        ids={["s1", "s2", "s3", ["s4_1", "s4_2"], "s5", "@sheikh", ["s6_1", "s6_2", "s6_3", "s6_4", "s6_5"]]}
        t={t}
        top={(tall ? 110 : 44) * u}
        size={(tall ? 62 : 50) * u}
        width={W - 120 * u}
        sheikh="@sheikh"
        captions={CAPTIONS}
        linger={{ "@sheikh": 1.0 }}
      />
      <Misspelling tl={tl} K={ed.K} t={t} top={(tall ? 392 : 232) * u} u={u} />
      <EndCard tl={tl} t={t} shape={shape} u={u} />
      <AudioTrack tl={tl} ed={ed} />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 30, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} cut {cutAt(ed.beats, t)} src {source.toFixed(2)} frame {Math.round(source * T.fps)}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const feature1Duration = () => f1Timeline().duration;

/** The edit as numbers (scripts/f1-times.ts prints it). */
export const feature1Edit = () => edit(f1Timeline());
