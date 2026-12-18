import React from "react";
import { AbsoluteFill, Freeze, Html5Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import takesData from "../data/mcp-takes.json";
import stillsAr from "../data/mcp-stills-ar.json";
import stillsEn from "../data/mcp-stills-en.json";
import voAr from "../data/vo-mcp-ar.json";
import voEn from "../data/vo-mcp-en.json";
import { type Rect, type Spot, Spotlight } from "../features/phone";
import { DISPLAY, LATIN, loadFonts, MAC, UI } from "../lib/fonts";
import { clamp, ease, lerp, ramp, soft } from "../lib/motion";
import { buildTimeline, type Lang, type Plan, type Timeline, type VoClip } from "../lib/timeline";
import { Cursor } from "../parts/Cursor";
import { Laptop, laptopGeometry } from "../parts/devices";
import { SpokenWords } from "../parts/Kinetic";
import { Logo } from "../parts/Logo";
import { C } from "../theme";
import { Wall } from "../v2/scenes/Room";
import { Obj, path, type Pose, settle, World } from "../v2/world";

// The MCP setup film (docs/script-mcp.md): connecting Faqieh to ChatGPT, Claude and Gemini with one link, step by step,
// then a real question answered from a scholar's lesson, its link opened at the minute, and his own voice. Both films
// answer it the same way (owner 2026-12-09: the English film had ابن باز's opposite ruling, which "could start a
// discussion … away from the main point"): الفوزان, no zakat on worn jewellery.
//
// v2 (owner 2026-12-09: "we need the normal not quick version, and we need to explain the options … I need users to
// understand, not get confused"): the narration names every option as it is set, in the normal delivery, and each
// assistant has a step list beside the laptop with the interface's own labels, the step being spoken lit.
//
// Every assistant's screen is a real recording of the owner's Chrome (its work profile) at 1440 × 900 CSS px
// and 2× (~/faqieh-launch-src/mcp: rec/take_*.py over the DevTools protocol, the account's name, email and chat history
// hidden in the page by rec/clean.js), assembled to 60 fps (public/mcp/<take>.mp4; marks in src/data/mcp-takes.json,
// CSS px, take seconds). faqieh.com is shown as a visitor sees it: stills at 2× (capture/web/stills_mcp.mjs), the
// lesson's own video drawn in its player. The film draws the pointer, the clicks and the camera; each click is pinned
// to the word that asks for it, the recording held before it, sped up or cut where a wait is long.
//
// v4 (owner 2026-12-10): one short line per step in the step list (no arrows, no wrapped lines); no speed badges;
// ChatGPT's Authentication menu shown open and its option clicked (macOS draws that menu outside the page, so the
// recording never had it: the film draws it, see AuthMenu); Gemini's «+ مخصص» → dialog and «التالي» → consent page
// given room (the line is cut at its comma's pause, the consent page shown whole, its jump scroll eased).

type Mark = { kind: string; t: number; what?: string; text?: string; href?: string; x?: number; y?: number; x0?: number; y0?: number; dur?: number };
type TakeInfo = { file: string; duration: number; size: number[]; css: number; changes: number[]; marks: Mark[] };
const TAKES = takesData as unknown as Record<string, TakeInfo>;
type Box = { x: number; y: number; w: number; h: number };
type Stills = {
  lang: string;
  mcp: { endpoint: Box; copy: Box; code: Box; heading: Box; toast: Box };
  setup: { heading: Box; cards: { id: string; card: Box; needs: Box }[] };
  lesson: { url: string; player: Box };
};
const STILLS: Record<Lang, Stills> = { ar: stillsAr as unknown as Stills, en: stillsEn as unknown as Stills };

/** The screen, in take px (CSS px × 2). */
const SW = 2880;
const SH = 1800;
const G = laptopGeometry(SW);
const F = 1800;
/** The frame's band for the narration's words; the picture's centre below it. */
const BAND = 150;
const MID_Y = (BAND + 1080) / 2 + 10;
const XF = 0.32;
/** The step list beside the laptop (frame px): on the right in Arabic, the left in English. */
const PANEL_W = 600;
const PANEL_GAP = 48;
const PANEL_TOP = 178;

// ---------------------------------------------------------------------------------------------------------------------
// the film's languages

type Spec = {
  chatgpt: string; claude: string; gemini: string; ask: string; atPick: string;
  /** The sheikh's clip: the question read out (from `qFrom` s of the lesson's video) and his answer (from `aFrom`). */
  q: string; a: string; lesson: string; qFrom: number; aFrom: number;
  title: string; end: string;
};
const SPEC: Record<Lang, Spec> = {
  ar: {
    chatgpt: "chatgpt-connect-ar-1", claude: "claude-connect-2", gemini: "gemini-connect-ar-1", ask: "claude-ask-ar-4", atPick: "chatgpt-ask-ar-2",
    // الفوزان, «ما حكم زكاة الذهب الملبوس؟» (media 573379): the question read out from 4.30, his answer from 9.90
    q: "@fawzan_q", a: "@fawzan", lesson: "video/lesson-573379.mp4", qFrom: 4.3, aFrom: 9.9,
    title: "اربط فقيه بمساعدك الذكي", end: "اربط مساعدك بفقيه",
  },
  en: {
    chatgpt: "chatgpt-connect-en-6", claude: "claude-connect-2", gemini: "gemini-connect-en-2", ask: "claude-ask-en-6", atPick: "chatgpt-ask-en-2",
    // الفوزان, «هل في الحلي المستعمل للزينة زكاة؟» (media 573438): the presenter's question from 7.45 (cut before «وخصوصًا
    // هذا الحلي من الفضة»), his answer from 21.95, where the clip itself cuts from the presenter to him
    q: "@fawzan438_q", a: "@fawzan438", lesson: "video/lesson-573438.mp4", qFrom: 7.45, aFrom: 21.95,
    title: "Connect Faqieh to your AI assistant", end: "Connect your assistant to Faqieh",
  },
};

/** The pause between the question read out and the sheikh's answer: the Arabic clip's own (its video runs on); the
 *  English clip's 7.8 s wait is cut, on the clip's own cut to the sheikh. */
const INSERT_GAP: Record<Lang, number> = { ar: 9.9 - 8.1, en: 0.6 };

const plan = (lang: Lang): Plan => [
  ["hook", 1.9],
  ["intro", 0.5],
  ["link", 0.7],
  ["gpt_1", 1.4],
  ["gpt_2", 0.6],
  ["gpt_3", 0.9],
  ["gpt_4", 0.7],
  ["gpt_5", 0.6],
  ["gpt_6", 0.6],
  ["gpt_7", 0.8],
  ["claude_1", 1.8],
  ["claude_2", 0.6],
  ["claude_3", 0.6],
  ["claude_4", 1.0],
  ["gemini_1", 1.9],
  ["gemini_2", 0.7],
  // «اضغط «مخصص»، | والصق الرابط …»: the dialog opens and the camera goes to it in the pause
  ["gemini_2b", 0.9],
  // after «التالي»: the consent page comes, shown whole, then its box
  ["gemini_3", 2.1],
  ["gemini_4", 0.9],
  ["tips", 1.6],
  ["ask_1", 0.9],
  ["ask_2", 0.9],
  ["answer_1", 0.6],
  ["answer_2", 0.7],
  ["open", 0.7],
  [SPEC[lang].q, 1.6],
  [SPEC[lang].a, INSERT_GAP[lang]],
  ["cta", 1.4],
];
const END_HOLD = 2.6;

/** Lines cut in two at a comma's pause, the voice untouched: `part` starts at `needle` (diacritics ignored); `cut` is the
 *  quietest point of the pause (s into the line's wav; −69 dB in Arabic, −68 dB in English: tmp/mcp/v4/silence.py). */
const SPLITS: Record<Lang, { id: string; part: string; needle: string; cut: number }[]> = {
  ar: [{ id: "gemini_2", part: "gemini_2b", needle: "والصق", cut: 1.27 }],
  en: [{ id: "gemini_2", part: "gemini_2b", needle: "paste", cut: 1.09 }],
};
const MARKS = /[ً-ْٰـ]/;
const splitVo = (lang: Lang, vo: Record<string, VoClip>) => {
  const out = { ...vo };
  for (const sp of SPLITS[lang]) {
    const c = vo[sp.id];
    const chars = Array.from(c.chars);
    let plain = "";
    const map: number[] = [];
    chars.forEach((ch, i) => {
      if (!MARKS.test(ch)) {
        plain += ch;
        map.push(i);
      }
    });
    const at = plain.indexOf(sp.needle);
    if (at < 0) throw new Error(`split ${sp.id}: "${sp.needle}" not in ${plain}`);
    const k = map[at];
    // (the alignment stretches punctuation over the pause: check the last letter before it)
    let last = k - 1;
    while (last > 0 && !/\p{L}/u.test(chars[last])) last--;
    if (c.starts[k] < sp.cut || c.ends[last] > sp.cut) throw new Error(`split ${sp.id}: the cut ${sp.cut} is not in the pause`);
    const head = chars.slice(0, k).join("").trimEnd();
    const n = Array.from(head).length;
    const words = c.caption.split(/\s+/).filter(Boolean);
    const headWords = head.split(/\s+/).filter(Boolean).length;
    out[sp.id] = { duration: sp.cut, chars: head, starts: c.starts.slice(0, n), ends: c.ends.slice(0, n), caption: words.slice(0, headWords).join(" ") };
    out[sp.part] = {
      duration: c.duration - sp.cut, chars: chars.slice(k).join(""),
      starts: c.starts.slice(k).map((s) => s - sp.cut), ends: c.ends.slice(k).map((s) => s - sp.cut), caption: words.slice(headWords).join(" "),
    };
  }
  return out;
};
const VO: Record<Lang, Record<string, VoClip>> = { ar: splitVo("ar", voAr as Record<string, VoClip>), en: splitVo("en", voEn as Record<string, VoClip>) };
/** A clip's sound: its own wav, or for a cut line its part of the whole line's wav (from `from` s, `dur` s long). */
const voSound = (lang: Lang, id: string): { file: string; from: number; dur?: number } => {
  const head = SPLITS[lang].find((s) => s.id === id);
  if (head) return { file: id, from: 0, dur: head.cut };
  const part = SPLITS[lang].find((s) => s.part === id);
  if (part) return { file: part.id, from: part.cut };
  return { file: id, from: 0 };
};
export const mcpTimeline = (lang: Lang): Timeline => buildTimeline(`mcp2-${lang}`, lang, VO[lang], plan(lang), END_HOLD);

// ---------------------------------------------------------------------------------------------------------------------
// the step lists: the interface's own labels, a line per spoken step

/** A step: one action on one line, lit from its line's start or, for a line's second action, from its word (`at`:
 *  the Arabic needle, the English one). The interface's own label is the chip. */
type Step = { id: string; at?: [string, string]; t?: string; chip?: string; after?: string };
type Steps = { name: string; note?: string; steps: Step[] };
const URL = "https://faqieh.com/mcp";
const STEPS: Record<Lang, Record<"chatgpt" | "claude" | "gemini", Steps>> = {
  ar: {
    chatgpt: {
      name: "ChatGPT",
      steps: [
        { id: "gpt_1", t: "افتح", chip: "المكونات الإضافية" },
        { id: "gpt_2", t: "اضغط", chip: "إضافة" },
        { id: "gpt_2", at: ["اختر", "choose"], t: "اختر", chip: "إضافة خادم MCP مخصص" },
        { id: "gpt_3", t: "الاسم:", chip: "فقيه" },
        { id: "gpt_4", t: "الاتصال:", chip: URL },
        { id: "gpt_5", t: "المصادقة:", chip: "بدون مصادقة" },
        { id: "gpt_6", t: "حدّد", chip: "أفهم ذلك وأريد المتابعة" },
        { id: "gpt_6", at: ["اضغط", "click"], t: "اضغط", chip: "إنشاء كمكوّن إضافي" },
        { id: "gpt_7", t: "اضغط", chip: "ربط فقيه" },
      ],
    },
    claude: {
      name: "Claude",
      note: "واجهته بالإنجليزية",
      steps: [
        { id: "claude_1", t: "افتح", chip: "Plugins" },
        { id: "claude_2", t: "اضغط", chip: "Add" },
        { id: "claude_2", at: ["اختر", "choose"], t: "اختر", chip: "Add custom connector" },
        { id: "claude_3", t: "الصق الرابط في", chip: "Server URL" },
        { id: "claude_3", at: ["ثم", "then"], t: "اضغط", chip: "Continue" },
        { id: "claude_4", t: "اضغط", chip: "Add" },
      ],
    },
    gemini: {
      name: "Gemini",
      steps: [
        { id: "gemini_1", t: "افتح", chip: "تخصيص" },
        { id: "gemini_1", at: ["ثم", "then"], t: "اختر", chip: "التطبيقات المرتبطة" },
        { id: "gemini_2", t: "اضغط", chip: "+ مخصص" },
        { id: "gemini_2b", t: "الصق الرابط" },
        { id: "gemini_2b", at: ["ثم", "then"], t: "اضغط", chip: "التالي" },
        { id: "gemini_3", t: "حدّد مربع الموافقة" },
        { id: "gemini_3", at: ["ثم", "then"], t: "اضغط", chip: "ربط" },
        { id: "gemini_4", t: "اضغط", chip: "ربط", after: "مرة أخرى" },
      ],
    },
  },
  en: {
    chatgpt: {
      name: "ChatGPT",
      steps: [
        { id: "gpt_1", t: "Open", chip: "Plugins" },
        { id: "gpt_2", t: "Click", chip: "Add" },
        { id: "gpt_2", at: ["اختر", "choose"], t: "Choose", chip: "Add custom MCP server" },
        { id: "gpt_3", t: "Name:", chip: "Faqieh" },
        { id: "gpt_4", t: "Connection:", chip: URL },
        { id: "gpt_5", t: "Authentication:", chip: "No authentication" },
        { id: "gpt_6", t: "Tick", chip: "I understand and want to continue" },
        { id: "gpt_6", at: ["اضغط", "click"], t: "Click", chip: "Create as a plugin" },
        { id: "gpt_7", t: "Click", chip: "Connect Faqieh" },
      ],
    },
    claude: {
      name: "Claude",
      steps: [
        { id: "claude_1", t: "Open", chip: "Plugins" },
        { id: "claude_2", t: "Click", chip: "Add" },
        { id: "claude_2", at: ["اختر", "choose"], t: "Choose", chip: "Add custom connector" },
        { id: "claude_3", t: "Paste the link in", chip: "Server URL" },
        { id: "claude_3", at: ["ثم", "then"], t: "Click", chip: "Continue" },
        { id: "claude_4", t: "Click", chip: "Add" },
      ],
    },
    gemini: {
      name: "Gemini",
      steps: [
        { id: "gemini_1", t: "Open", chip: "Customize" },
        { id: "gemini_1", at: ["ثم", "then"], t: "Choose", chip: "Connectors" },
        { id: "gemini_2", t: "Click", chip: "+ Custom" },
        { id: "gemini_2b", t: "Paste the link" },
        { id: "gemini_2b", at: ["ثم", "then"], t: "Click", chip: "Next" },
        { id: "gemini_3", t: "Tick the box to accept" },
        { id: "gemini_3", at: ["ثم", "then"], t: "Click", chip: "Connect" },
        { id: "gemini_4", t: "Click", chip: "Connect", after: "once more" },
      ],
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------------
// a recording laid on the film: pinned events, the take held, played, sped up or cut between them

/** A piece of the shot: film [fa, fb) shows take [va, vb] linearly; `cut`: it starts with a jump in the take, dissolved
 *  over `xf` s (0.22 by default). */
type Seg = { fa: number; fb: number; va: number; vb: number; cut?: boolean; xf?: number };
/** An event of the take (`v`, take s) pinned to film time `f`. `lead`: how much of the take plays into it at real speed
 *  after a hold; `settle`: how long the take's answer to it plays before a cut; `fast`: always speed up to the next one
 *  (typing, a wait the viewer should see pass) rather than cut. */
type Ev = { v: number; f: number; lead?: number; settle?: number; fast?: boolean; x?: number; y?: number; click?: boolean; travel?: number; label?: string; dissolve?: boolean };

const MAX_RATE = 2.6;
const segments = (evs: Ev[], end: number): Seg[] => {
  const segs: Seg[] = [];
  for (let i = 0; i + 1 < evs.length; i++) {
    const a = evs[i];
    const b = evs[i + 1];
    const dv = b.v - a.v;
    const df = b.f - a.f;
    if (df <= 0) throw new Error(`events out of order at ${i} (${b.label ?? ""}): film ${a.f.toFixed(2)} → ${b.f.toFixed(2)}`);
    if (dv < 0) throw new Error(`events out of order at ${i} (${b.label ?? ""}): take ${a.v} → ${b.v}`);
    if (b.dissolve) {
      // a page's own animation the recording caught in two or three frames: the frame before it dissolving to the frame
      // after it over the whole interval
      segs.push({ fa: a.f, fb: b.f, va: b.v, vb: b.v, cut: true, xf: df });
    } else if (dv <= df) {
      // the take plays, holds just before b, and plays the last `lead` into it
      const lead = Math.min(b.lead ?? 0.3, dv);
      const hold = b.v - lead;
      segs.push({ fa: a.f, fb: a.f + (hold - a.v), va: a.v, vb: hold });
      segs.push({ fa: a.f + (hold - a.v), fb: b.f - lead, va: hold, vb: hold });
      segs.push({ fa: b.f - lead, fb: b.f, va: hold, vb: b.v });
    } else if (a.fast || dv / df <= MAX_RATE) {
      segs.push({ fa: a.f, fb: b.f, va: a.v, vb: b.v });
    } else {
      // a long wait: a's answer at real speed, then a cut to the moment that leads into b
      const play = Math.min(a.settle ?? 0.7, df * 0.6);
      const rest = df - play;
      segs.push({ fa: a.f, fb: a.f + play, va: a.v, vb: a.v + play });
      segs.push({ fa: a.f + play, fb: b.f, va: b.v - rest, vb: b.v, cut: true });
    }
  }
  const last = evs[evs.length - 1];
  segs.push({ fa: last.f, fb: last.f + Math.max(0.01, end - last.v), va: last.v, vb: end });
  return segs.filter((s) => s.fb > s.fa + 1e-6);
};
const segAt = (segs: Seg[], t: number) => {
  if (t < segs[0].fa) return { i: -1, s: segs[0] };
  for (let i = 0; i < segs.length; i++) if (t < segs[i].fb) return { i, s: segs[i] };
  return { i: segs.length - 1, s: segs[segs.length - 1] };
};
const vAt = (segs: Seg[], t: number) => {
  const { i, s } = segAt(segs, t);
  if (i < 0) return s.va;
  return s.va + (s.vb - s.va) * clamp((t - s.fa) / (s.fb - s.fa));
};
/** The film time at which the take reaches v (first time). */
const fAt = (segs: Seg[], v: number) => {
  for (const s of segs) {
    if (s.vb > s.va && v >= s.va - 1e-6 && v <= s.vb + 1e-6) return s.fa + ((v - s.va) / (s.vb - s.va)) * (s.fb - s.fa);
  }
  return NaN;
};
const rateAt = (segs: Seg[], t: number) => {
  const { i, s } = segAt(segs, t);
  return i < 0 ? 0 : (s.vb - s.va) / (s.fb - s.fa);
};

/** A mark of a take: its exact name first, then one that starts with it. */
const mk = (take: string, kind: string, what = "", n = 0): Mark => {
  const kinds = TAKES[take].marks.filter((m) => m.kind === kind);
  const exact = kinds.filter((m) => (m.what ?? "") === what);
  const m = (exact.length ? exact : kinds.filter((m) => (m.what ?? "").startsWith(what)))[n];
  if (!m) throw new Error(`no ${kind} "${what}" in ${take}`);
  return m;
};
/** A press of the take as a film event (the pointer clicks where the recording did). */
const press = (take: string, what: string, f: number, extra: Partial<Ev> = {}): Ev => {
  const m = mk(take, "press", what);
  return { v: m.t, f, x: m.x, y: m.y, click: true, label: what, ...extra };
};

/** A jump scroll of a take eased over film time [f, f + dur]: `pre`/`post` take seconds either side of it, the scrolled
 *  box (CSS px) and how far its content moved up (CSS px). */
type Scroll = { f: number; dur: number; pre: number; post: number; box: Rect; dy: number };
type Shot = { take: string; f0: number; f1: number; segs: Seg[]; evs: Ev[]; scrolls: Scroll[] };
type StillShot = { f0: number; f1: number };
/** A camera key: a screen rect (CSS px) fitted to the picture's area, or a given scale; `panel`: the step list is up. */
type Cam = { t: number; r: Rect; s?: number; hold?: boolean; tilt?: Partial<Pose>; ay?: number; panel?: boolean };
/** A click (CSS px); `travel`: how long the pointer takes to get there (default: by distance, 0.28–0.62 s). */
type Click = { f: number; x: number; y: number; travel?: number };
/** A native <select> menu (macOS draws it, so the recording never had it): open from `f0` (the click on the select)
 *  to `f1` (the click on the item), its options, the one checked and the one picked; the select's box (CSS px). */
type Menu = { f0: number; f1: number; box: Rect; items: string[]; checked: number; picked: number; rtl: boolean };

const r = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
/** A rect of w × h CSS px around a point, kept on the screen. */
const around = (x: number, y: number, w: number, h: number): Rect =>
  r(clamp(x - w / 2, 0, 1440 - w), clamp(y - h / 2, 0, 900 - h), w, h);
const SCREEN = r(0, 0, 1440, 900);

/** ChatGPT's Authentication <select> in the connect takes (CSS px, measured on the frames: tmp/mcp/v4/measure_sel*.py),
 *  the take second its new value first shows (the take set it by script: macOS draws the menu, not the page), and its
 *  options as the page lists them (read from the page 2026-12-10, both languages). */
const AUTH: Record<string, { box: Rect; changed: number }> = {
  "chatgpt-connect-ar-1": { box: r(440, 488, 560, 36), changed: 39.567 },
  "chatgpt-connect-en-6": { box: r(440, 472, 560, 36), changed: 26.917 },
};
const AUTH_ITEMS: Record<Lang, string[]> = {
  ar: ["OAuth", "بدون مصادقة", "OAuth أو بدون مصادقة"],
  en: ["OAuth", "No authentication", "OAuth or no authentication"],
};
/** A macOS menu's measures (CSS px): item height, padding above and below, the highlight's inset, the check column,
 *  the type size (the select's own, as Chrome gives its menu), the corner. */
const MENU = { itemH: 24, padY: 5, inset: 5, check: 22, font: 14, radius: 10 };
/** Where the menu opens: like any macOS pop-up, the checked item over the select, its text where the select's is. */
const menuGeo = (m: Menu) => {
  const textInset = 12;
  const lead = MENU.inset + MENU.check;
  const w = m.box.w + lead - textInset + 10;
  const x = m.rtl ? m.box.x + m.box.w - textInset + lead - w : m.box.x + textInset - lead;
  const y = m.box.y + m.box.h / 2 - MENU.padY - MENU.itemH * (m.checked + 0.5);
  const h = MENU.padY * 2 + MENU.itemH * m.items.length;
  return { x, y, w, h, itemY: (i: number) => y + MENU.padY + MENU.itemH * (i + 0.5) };
};

/** Gemini's consent page after «Next»: the take second it has settled, and (Arabic only: its page is taller) the jump
 *  scroll the take made to reach the box, its frames either side, the scrolled box and the distance (CSS px; measured:
 *  tmp/mcp/v4/scroll_dy.py, outside.py: nothing outside the dialog moves). */
const CONSENT: Record<string, { shown: number; scroll?: { pre: number; post: number; box: Rect; dy: number } }> = {
  "gemini-connect-ar-1": { shown: 37.2, scroll: { pre: 39.88, post: 39.97, box: r(464, 58, 512, 721), dy: 31 } },
  "gemini-connect-en-2": { shown: 23.92 },
};
/** Gemini's own dialog animations, which the recording caught in two or three frames (a jump, twice): the dialog
 *  opening after «+ Custom» and the URL page giving way to the consent page after «Next». The last settled frame before
 *  each and the first after (take s; measure_scroll.py). The film dissolves between them over DISSOLVE s instead. */
const GEMINI_ANIM: Record<string, { open: [number, number]; consent: [number, number] }> = {
  "gemini-connect-ar-1": { open: [22.41, 22.55], consent: [36.98, 37.2] },
  "gemini-connect-en-2": { open: [13.18, 13.43], consent: [23.66, 23.92] },
};
const DISSOLVE = 0.28;
/** The consent page whole (both takes: x 464–976, y 50–850). */
const CONSENT_PAGE = r(440, 40, 560, 820);

// ---------------------------------------------------------------------------------------------------------------------
// the edit

const edit = (lang: Lang) => {
  const tl = mcpTimeline(lang);
  const { S, E } = tl;
  const P = SPEC[lang];
  /** When a word of a line is said: the Arabic needle, or the English one. */
  const c = (id: string, ar: string, en: string) => tl.cue(id, lang === "ar" ? ar : en);
  const cams: Cam[] = [];
  const clicks: Click[] = [];
  const spots: Spot[] = [];
  const shots: Shot[] = [];
  const keys: number[] = [];
  const menus: Menu[] = [];
  const shot = (take: string, f0: number, f1: number, evs: Ev[], scrolls: Scroll[] = []) => {
    const s: Shot = { take, f0, f1, evs, scrolls, segs: segments(evs, TAKES[take].duration - 0.05) };
    evs.forEach((e) => e.click && e.x !== undefined && clicks.push({ f: e.f, x: e.x, y: e.y!, travel: e.travel }));
    // a key's sound for every letter the take types, at the film time it shows
    TAKES[take].marks.forEach((m, i, all) => {
      if (m.kind !== "type-start") return;
      const endMark = all.slice(i).find((x) => x.kind === "type-end");
      const n = Array.from(m.text ?? "").length;
      if (!endMark || !n) return;
      let last = -1;
      for (let k = 0; k < n; k++) {
        const f = fAt(s.segs, m.t + ((endMark.t - m.t) * k) / n);
        if (Number.isFinite(f) && f > last + 0.075 && f >= f0 && f <= f1) {
          keys.push(f);
          last = f;
        }
      }
    });
    shots.push(s);
    return s;
  };

  // hook and intro: what you get. Claude's answer, the link to the minute (the ask take's last frame)
  const ask = P.ask;
  const done = mk(ask, "answer-done").t;
  // the answer's ruling and its link line (ink bounds measured on the takes' frames, which hold still from answer-done;
  // Claude's closing note on the other view stays outside), and the link where the take's pointer went to it
  const ANSWER = lang === "ar" ? r(570, 203, 658, 106) : r(500, 289.5, 666, 111.5);
  const LINK = lang === "ar" ? r(692.5, 291, 531.5, 18) : r(500.5, 384.5, 527.5, 16.5);
  const toLink = TAKES[ask].marks.filter((m) => m.kind === "glide").pop()!;
  const hookEnd = S("link") - 0.3;
  shot(ask, 0, hookEnd, [{ v: done + 1.6, f: 0 }]);
  // (under the title: further out and lower, then up to the frame's middle as the narration starts)
  cams.push({ t: 0, r: SCREEN, s: 0.33, tilt: { ry: 9, rx: 4 }, ay: 760 }, { t: 1.2, r: SCREEN, s: 0.35, ay: 750, hold: true });
  cams.push({ t: S("hook") - 0.35, r: SCREEN, s: 0.35, ay: 750, hold: true }, { t: S("hook") + 1.6, r: ANSWER, hold: true });
  cams.push({ t: c("hook", "الدقيقة", "minute") - 0.4, r: ANSWER, hold: true }, { t: c("hook", "الدقيقة", "minute") + 0.3, r: around(LINK.x + LINK.w / 2, LINK.y + 10, 720, 300), hold: true });
  spots.push({ from: c("hook", "الدقيقة", "minute") - 0.15, to: E("hook") + 0.2, rect: px(LINK, 10), radius: 14 });
  // «… step by step»: back to the whole laptop
  cams.push({ t: E("hook") + 0.3, r: around(LINK.x + LINK.w / 2, LINK.y + 10, 720, 300), hold: true }, { t: S("intro") + 1.6, r: SCREEN, s: 0.47, hold: true });

  // the link: faqieh.com/mcp as a visitor sees it, «نسخ» clicked
  const st = STILLS[lang];
  const copyAt = c("link", "وانسخ", "copy") + 0.55;
  const ep = st.mcp.endpoint;
  const tst = st.mcp.toast;
  const mcpShot: StillShot = { f0: S("link") - 0.3, f1: S("gpt_1") - 0.3 };
  const COPY = r(Math.min(ep.x, tst.x) - 30, 0, Math.max(ep.x + ep.w, tst.x + tst.w) - Math.min(ep.x, tst.x) + 60, ep.y + ep.h + 30);
  cams.push({ t: S("link") + 0.6, r: SCREEN, s: 0.47, hold: true }, { t: c("link", "افتح", "Open") + 0.9, r: COPY, hold: true }, { t: copyAt + 0.8, r: COPY, hold: true });
  clicks.push({ f: copyAt, x: st.mcp.copy.x + st.mcp.copy.w / 2, y: st.mcp.copy.y + st.mcp.copy.h / 2 });
  spots.push({ from: c("link", "افتح", "Open") + 0.6, to: mcpShot.f1 - 0.25, rect: px(r(ep.x, ep.y, ep.w, ep.h), 0), radius: 32 });

  // ChatGPT: Plugins → Add → Add custom MCP server → the name (and the optional description) → the link → No
  // authentication → the risk box → Create → Connect
  {
    const T = P.chatgpt;
    const f0 = S("gpt_1") - 0.45;
    const fPlugins = c("gpt_1", "المكونات", "Plugins") + 0.2;
    const fAdd = c("gpt_2", "إضافة", "Add") + 0.15;
    const fCustom = Math.max(fAdd + 0.8, c("gpt_2", "خادم", "custom") + 0.15);
    const fName = S("gpt_3") + 0.1;
    const fNameEnd = Math.max(fName + 0.6, c("gpt_3", "فقيه", "فقيه") + 0.45);
    const fDesc = Math.max(fNameEnd + 0.5, c("gpt_3", "الوصف", "description") - 0.1);
    const fDescEnd = Math.max(fDesc + 0.8, E("gpt_3") + 0.3);
    const fUrl = c("gpt_4", "الاتصال", "Connection") + 0.1;
    const fPaste = Math.max(fUrl + 0.5, c("gpt_4", "الصق", "paste") + 0.15);
    // Authentication: the select clicked and its menu open as «المصادقة» is said, «بدون مصادقة» clicked in it
    const fMenu = c("gpt_5", "المصادقة", "Authentication") + 0.1;
    const fSelect = Math.max(fMenu + 1.0, c("gpt_5", "بدون", "No") + 0.15);
    const fTick = c("gpt_6", "أفهم", "understand") + 0.05;
    const fCreate = Math.max(fTick + 0.7, c("gpt_6", "إنشاء", "Create") + 0.15);
    const fConnect = Math.max(fCreate + 1.2, c("gpt_7", "ربط", "Connect") + 0.15);
    const sel = mk(T, "select");
    const glideSel = TAKES[T].marks.filter((m) => m.kind === "glide" && m.t < sel.t).pop()!;
    const menu: Menu = { f0: fMenu, f1: fSelect, box: AUTH[T].box, items: AUTH_ITEMS[lang], checked: 0, picked: 1, rtl: lang === "ar" };
    menus.push(menu);
    clicks.push({ f: fSelect, x: glideSel.x!, y: menuGeo(menu).itemY(menu.picked) });
    shot(T, f0, S("claude_1") - 0.3, [
      { v: mk(T, "press", "Plugins").t - 1.0, f: f0 },
      press(T, "Plugins", fPlugins),
      press(T, "Add", fAdd, { settle: 0.9 }),
      press(T, "Add custom MCP server", fCustom),
      press(T, "name", fName, { fast: true }),
      { v: mk(T, "type-end", "name").t + 0.1, f: fNameEnd, label: "name typed" },
      press(T, "description", fDesc, { fast: true, lead: 0.25 }),
      { v: mk(T, "type-end", "description").t + 0.1, f: fDescEnd, label: "description typed", settle: 0.3 },
      press(T, "url", fUrl, { lead: 0.2 }),
      { v: mk(T, "paste").t, f: fPaste, settle: 0.5, label: "paste" },
      { v: sel.t - 0.3, f: fMenu, x: glideSel.x, y: glideSel.y, click: true, label: "Authentication menu" },
      // the click on «No authentication»; the page takes the new value once the menu has gone, as Chrome does
      { v: AUTH[T].changed + 0.02, f: fSelect + 0.31, lead: 0.07, label: "No authentication" },
      press(T, "I understand", fTick),
      press(T, "Create as a plugin", fCreate, { settle: 0.5 }),
      press(T, "Connect Faqieh", fConnect, { lead: 0.25, fast: true }),
      { v: TAKES[T].duration - 0.1, f: fConnect + 1.2, label: "end" },
    ]);
    const plug = mk(T, "press", "Plugins");
    const add = mk(T, "press", "Add custom MCP server");
    const DIALOG = r(410, 84, 620, 682);
    const TOP = r(410, 84, 620, 400);
    const LOW = r(410, 380, 620, 390);
    cams.push({ t: f0 + 0.5, r: SCREEN, s: 0.4, panel: true, hold: true });
    cams.push({ t: fPlugins - 0.25, r: around(plug.x!, plug.y! + 120, 820, 520), panel: true, hold: true });
    cams.push({ t: fAdd - 0.35, r: around(add.x!, add.y! + 60, 760, 480), panel: true, hold: true });
    cams.push({ t: fCustom + 0.05, r: around(add.x!, add.y! + 60, 760, 480), panel: true, hold: true }, { t: fName - 0.05, r: TOP, panel: true, hold: true });
    cams.push({ t: fDescEnd + 0.1, r: TOP, panel: true, hold: true }, { t: fUrl - 0.15, r: r(410, 300, 620, 330), panel: true, hold: true });
    cams.push({ t: fSelect + 0.3, r: r(410, 300, 620, 330), panel: true, hold: true }, { t: fTick - 0.3, r: LOW, panel: true, hold: true });
    cams.push({ t: fCreate + 0.3, r: LOW, panel: true, hold: true }, { t: fConnect - 0.4, r: r(420, 220, 600, 470), panel: true, hold: true });
    cams.push({ t: fConnect + 0.9, r: r(380, 0, 680, 560), panel: true, hold: true });
    void DIALOG;
  }

  // Claude: Plugins → Add → Add custom connector → the link → Continue → (the name and No sign-in, found) → Add
  {
    const T = P.claude;
    const f0 = S("claude_1") - 0.45;
    const fPlugins = c("claude_1", "الإضافات", "Plugins") + 0.2;
    const fAdd = c("claude_2", "إضافة", "Add") + 0.15;
    const fCustom = Math.max(fAdd + 0.7, c("claude_2", "موصل", "connector") + 0.1);
    const fPaste = c("claude_3", "الصق", "Paste") + 0.15;
    const fContinue = Math.max(fPaste + 0.8, c("claude_3", "متابعة", "Continue") + 0.15);
    const fAddDialog = c("claude_4", "اضغط", "Click") + 0.35;
    shot(T, f0, S("gemini_1") - 0.3, [
      { v: mk(T, "press", "Plugins").t - 0.9, f: f0 },
      press(T, "Plugins", fPlugins),
      press(T, "Add", fAdd, { settle: 0.8 }),
      press(T, "Add custom connector", fCustom),
      { v: mk(T, "paste").t, f: fPaste, label: "paste" },
      press(T, "Continue", fContinue, { settle: 0.5 }),
      press(T, "Add (dialog)", fAddDialog, { fast: true }),
      { v: TAKES[T].duration - 0.1, f: fAddDialog + 1.3, label: "end" },
    ]);
    const plug = mk(T, "press", "Plugins");
    const add = mk(T, "press", "Add custom connector");
    const DIALOG = r(350, 300, 740, 380);
    cams.push({ t: f0 + 0.4, r: SCREEN, s: 0.4, panel: true, hold: true });
    cams.push({ t: fPlugins - 0.2, r: around(plug.x! + 300, plug.y!, 900, 560), panel: true, hold: true });
    cams.push({ t: fAdd - 0.3, r: around(add.x! - 150, add.y! + 40, 760, 470), panel: true, hold: true });
    cams.push({ t: fCustom + 0.1, r: around(add.x! - 150, add.y! + 40, 760, 470), panel: true, hold: true }, { t: fPaste - 0.35, r: DIALOG, panel: true, hold: true });
    cams.push({ t: fAddDialog + 0.25, r: DIALOG, panel: true, hold: true }, { t: fAddDialog + 1.4, r: r(200, 20, 1240, 760), panel: true, hold: true });
    // «يملأ Claude الاسم … ولا حاجة إلى تسجيل دخول»: the name row (the name it filled in and its note «The server
    // supplied this name»), then the sign-in row («No sign-in · Detected»); measured on the take's frame at 17.47 s
    spots.push({
      from: c("claude_4", "الاسم", "name") - 0.1, to: fAddDialog - 0.15, rect: px(r(380, 378, 496, 56), 6), radius: 14,
      moves: [{ at: c("claude_4", "تسجيل", "sign-in") - 0.15, rect: px(r(380, 461, 496, 32), 6) }],
    });
  }

  // Gemini: Customize → Connectors → + Custom → the link → Next → the risk box → Connect → Connect
  {
    const T = P.gemini;
    const f0 = S("gemini_1") - 0.45;
    const fCustomize = c("gemini_1", "تخصيص", "Customize") + 0.15;
    const fConnectors = Math.max(fCustomize + 0.8, c("gemini_1", "التطبيقات", "Connectors") + 0.15);
    const fCustom = c("gemini_2", "مخصص", "Custom") + 0.15;
    // the dialog opens 0.63 s after the click; the camera goes to it, and the pointer, unhurried, to its field
    const fUrl = Math.max(fCustom + 1.45, c("gemini_2b", "والصق", "paste") - 0.2);
    const fPaste = Math.max(fUrl + 0.45, c("gemini_2b", "والصق", "paste") + 0.25);
    const fNext = Math.max(fPaste + 0.6, c("gemini_2b", "التالي", "Next") + 0.15);
    const fTick = c("gemini_3", "الموافقة", "accept") + 0.05;
    // «التالي»: the consent page comes at real speed (0.7 s), shown whole; the Arabic one's jump to its box eased
    const consent = CONSENT[T];
    const anim = GEMINI_ANIM[T];
    const vCustom = mk(T, "press", "+ Custom").t;
    const vNext = mk(T, "press", "Next").t;
    const fOpenAnim = fCustom + (anim.open[0] - vCustom);
    const fSwap = fNext + (anim.consent[0] - vNext);
    const fShown = fSwap + DISSOLVE;
    const sc = consent.scroll;
    const fScroll = fShown + 0.6;
    const scrolls: Scroll[] = sc ? [{ f: fScroll, dur: 0.5, ...sc }] : [];
    const fConnect = Math.max(fTick + 0.6, c("gemini_3", "ربط", "Connect") + 0.15);
    const fSave = Math.max(fConnect + 1.2, c("gemini_4", "ربط", "Connect") + 0.15);
    shot(T, f0, S("tips") - 0.3, [
      { v: mk(T, "press", "Customize").t - 0.9, f: f0 },
      press(T, "Customize", fCustomize, { settle: 0.8 }),
      press(T, "Connectors", fConnectors, { settle: 0.8 }),
      press(T, "+ Custom", fCustom),
      { v: anim.open[0], f: fOpenAnim, label: "dialog opening" },
      { v: anim.open[1], f: fOpenAnim + DISSOLVE, dissolve: true, settle: 0.5, label: "dialog open" },
      press(T, "url", fUrl, { lead: 0.2, travel: 0.6 }),
      { v: mk(T, "paste").t, f: fPaste, settle: 0.5, label: "paste" },
      press(T, "Next", fNext),
      { v: anim.consent[0], f: fSwap, label: "consent page coming" },
      { v: consent.shown, f: fShown, dissolve: true, label: "consent page" },
      ...(sc ? [{ v: sc.pre, f: fScroll, label: "scroll" }, { v: sc.post, f: fScroll + 0.5, lead: sc.post - sc.pre, label: "scrolled" }] : []),
      press(T, "I understand", fTick),
      press(T, "Connect", fConnect, { settle: 0.6 }),
      press(T, "Connect (save)", fSave, { lead: 0.25, settle: 0.6 }),
      { v: TAKES[T].duration - 0.1, f: fSave + 1.2, label: "end" },
    ], scrolls);
    const cz = mk(T, "press", "Customize");
    const cn = mk(T, "press", "Connectors");
    const cu = mk(T, "press", "+ Custom");
    const tick = mk(T, "press", "I understand");
    const save = mk(T, "press", "Connect (save)");
    cams.push({ t: f0 + 0.4, r: SCREEN, s: 0.4, panel: true, hold: true });
    cams.push({ t: fCustomize - 0.25, r: around(cz.x!, cz.y! + 80, 820, 520), panel: true, hold: true });
    cams.push({ t: fConnectors - 0.3, r: around(cn.x!, cn.y! + 200, 900, 560), panel: true, hold: true });
    const URL_DIALOG = r(460, 225, 520, 450);
    const BOX = around(720, tick.y! - 40, 560, 260);
    cams.push({ t: fCustom - 0.3, r: around(cu.x!, cu.y! + 150, 900, 560), panel: true, hold: true });
    cams.push({ t: fCustom + 0.3, r: around(cu.x!, cu.y! + 150, 900, 560), panel: true, hold: true }, { t: fCustom + 1.35, r: URL_DIALOG, panel: true, hold: true });
    // out to the whole consent page as it comes, held (through the eased scroll), then in to its box
    cams.push({ t: fNext + 0.2, r: URL_DIALOG, panel: true, hold: true }, { t: fShown + 0.25, r: CONSENT_PAGE, panel: true, hold: true });
    const fLook = sc ? fScroll + 0.6 : fTick - 1.2;
    cams.push({ t: Math.min(fLook, fTick - 1.2), r: CONSENT_PAGE, panel: true, hold: true }, { t: fTick - 0.3, r: BOX, panel: true, hold: true });
    cams.push({ t: fConnect + 0.3, r: around(720, tick.y! - 40, 560, 260), panel: true, hold: true }, { t: fSave - 1.0, r: around(720, save.y! - 140, 880, 420), panel: true, hold: true });
    cams.push({ t: fSave + 0.9, r: r(250, 60, 940, 700), panel: true, hold: true });
  }

  // «if you can't find these options»: /mcp's setup section, each assistant's requirements
  const setupShot: StillShot = { f0: S("tips") - 0.3, f1: S("ask_1") - 0.3 };
  const cards = st.setup.cards;
  const tipsAt = c("tips", "فراجع", "page") - 0.2;
  const tipsStep = Math.min(1.8, (setupShot.f1 - 0.6 - tipsAt) / 3);
  // each card closer: its name, its requirements (lit) and the line under them, kept on the screen
  const cardCam = (k: number) => {
    const n = cards[k].needs;
    return around(lang === "ar" ? n.x + n.w - 450 : n.x + 450, n.y + n.h / 2 + 60, 900, 448);
  };
  cams.push({ t: S("tips") + 0.3, r: SCREEN, s: 0.47, hold: true }, { t: tipsAt - 0.3, r: SCREEN, s: 0.47, hold: true });
  [0, 1, 2].forEach((k) => {
    const at = tipsAt + k * tipsStep;
    cams.push({ t: at + 0.45, r: cardCam(k), hold: true }, { t: at + tipsStep - 0.2, r: cardCam(k), hold: true });
  });
  spots.push({
    from: tipsAt, to: setupShot.f1 - 0.2, rect: px(cards[0].needs, 10), radius: 18,
    moves: [{ at: tipsAt + tipsStep, rect: px(cards[1].needs, 10) }, { at: tipsAt + 2 * tipsStep, rect: px(cards[2].needs, 10) }],
  });

  // «type @ and pick Faqieh»: ChatGPT's mention picker
  {
    const T = P.atPick;
    const f0 = S("ask_1") - 0.3;
    const mention = mk(T, "type-start", "mention");
    const pick = mk(T, "key", "pick Faqieh");
    const fType = c("ask_1", "علامة", "type") + 0.15;
    const fComposer = fType - 0.55;
    const fPick = Math.max(fType + 1.2, c("ask_1", "القائمة", "list") + 0.25);
    const comp = mk(T, "press", "composer");
    shot(T, f0, S("ask_2") - 0.3, [
      { v: comp.t - 0.6, f: f0 },
      press(T, "composer", fComposer, { fast: true }),
      { v: mention.t, f: fType, label: "type @" },
      { v: pick.t, f: fPick, lead: 0.4, label: "pick" },
      { v: pick.t + 0.9, f: fPick + 0.9, label: "picked" },
    ]);
    cams.push({ t: f0 + 0.1, r: SCREEN, s: 0.47, hold: true }, { t: fComposer - 0.1, r: around(comp.x!, comp.y! - 120, 760, 420), hold: true });
  }

  // the question, typed (sped up) and sent; the answer comes (sped up); its link opened
  const fAsk = S("ask_2");
  const typeStart = mk(ask, "type-start");
  const typeEnd = mk(ask, "type-end");
  const send = mk(ask, "key", "send");
  const fSend = E("ask_2") + 0.25;
  const fDone = S("answer_2") + 0.15;
  const fOpen = c("open", "افتح", "Open") + 0.3;
  const askShot = shot(ask, fAsk - 0.35, fOpen + 0.16, [
    { v: mk(ask, "press", "composer").t - 0.6, f: fAsk - 0.35 },
    press(ask, "composer", fAsk + 0.15, { fast: true }),
    { v: typeStart.t, f: fAsk + 0.45, fast: true },
    { v: typeEnd.t, f: E("ask_2") - 0.05, fast: true },
    { v: send.t, f: fSend, fast: true, label: "send" },
    { v: done, f: fDone },
  ]);
  const composer = mk(ask, "press", "composer");
  cams.push({ t: askShot.f0 + 0.3, r: around(composer.x!, composer.y! - 60, 820, 420), hold: true });
  cams.push({ t: fSend + 0.1, r: around(composer.x!, composer.y! - 60, 820, 420), hold: true }, { t: fSend + 0.9, r: r(400, 40, 980, 620), hold: true });
  cams.push({ t: fDone - 0.1, r: r(400, 40, 980, 620), hold: true }, { t: fDone + 0.6, r: ANSWER, hold: true });
  const linkCue = c("answer_2", "رابط", "link");
  cams.push({ t: linkCue - 0.3, r: ANSWER, hold: true }, { t: linkCue + 0.4, r: around(LINK.x + LINK.w / 2, LINK.y + 10, 760, 320), hold: true });
  // one box: the answer, then (as the camera goes there) its link line, until the click
  spots.push({ from: fDone + 0.35, to: fOpen + 0.05, rect: px(ANSWER, 10), radius: 16, moves: [{ at: linkCue - 0.1, rect: px(LINK, 8), dur: 0.5 }] });
  clicks.push({ f: fOpen, x: toLink.x!, y: toLink.y! });

  // the lesson's page, opened at the minute: ▶, his video and voice
  const pl = st.lesson.player;
  const lessonShot: StillShot = { f0: fOpen + 0.15, f1: tl.duration };
  const fPlay = S(P.q) - 0.45;
  clicks.push({ f: fPlay, x: pl.x + pl.w / 2, y: pl.y + pl.h / 2 });
  cams.push({ t: fOpen + 0.05, r: around(LINK.x + LINK.w / 2, LINK.y + 10, 760, 320), hold: true });
  cams.push({ t: fPlay - 0.1, r: r(pl.x - 20, pl.y - 20, pl.w + 40, pl.h + 120), hold: true }, { t: S("cta") - 0.6, r: r(pl.x - 20, pl.y - 20, pl.w + 40, pl.h + 120), hold: true });
  const video = (t: number) => (t < fPlay + 0.1 ? null : t < S(P.a) ? Math.max(0, P.qFrom + (t - S(P.q))) : P.aFrom + (t - S(P.a)));

  // the step list: up from ChatGPT's first line to Gemini's last
  const panel = {
    from: S("gpt_1") - 0.5, to: E("gemini_4") + 0.8,
    sections: [
      { key: "chatgpt" as const, from: S("gpt_1") - 0.5 },
      { key: "claude" as const, from: S("claude_1") - 0.4 },
      { key: "gemini" as const, from: S("gemini_1") - 0.4 },
    ],
  };

  clicks.sort((a, b) => a.f - b.f);
  return { tl, P, shots, mcpShot, setupShot, lessonShot, cams, clicks, spots, keys, copyAt, fPlay, video, hookEnd, fOpen, panel, menus };
};
type Ed = ReturnType<typeof edit>;

/** A rect in CSS px as take px (the screen's units), grown by `pad` CSS px, kept inside the screen. */
function px(rc: Rect, pad: number): Rect {
  const x0 = Math.max(2, (rc.x - pad) * 2);
  const y0 = Math.max(2, (rc.y - pad) * 2);
  const x1 = Math.min(SW - 2, (rc.x + rc.w + pad) * 2);
  const y1 = Math.min(SH - 2, (rc.y + rc.h + pad) * 2);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** Where the picture sits in the frame: the whole width, or beside the step list. */
const area = (lang: Lang, W: number, panel: boolean) => {
  if (!panel) return { cx: W / 2, w: W * 0.9 };
  const w = W - PANEL_W - PANEL_GAP * 3;
  return { cx: lang === "ar" ? PANEL_GAP + w / 2 : W - PANEL_GAP - w / 2, w };
};

/** The camera: the laptop at the world's origin; a screen rect (CSS px) fitted to the picture's area, or a given scale. */
const aimRect = (lang: Lang, W: number, H: number, c: Cam): Partial<Pose> => {
  const a = area(lang, W, !!c.panel);
  const scale = c.s ?? Math.min(1.25, a.w / (c.r.w * 2), (H - BAND - 70) / (c.r.h * 2));
  const sx = (c.r.x + c.r.w / 2) * 2;
  const sy = (c.r.y + c.r.h / 2) * 2;
  return {
    x: -G.lidW / 2 + G.bezel + sx - (a.cx - W / 2) / scale,
    y: -G.totalH / 2 + G.bezel + sy - ((c.ay ?? MID_Y) - H / 2) / scale,
    z: 0, s: scale, rx: 0, ry: 0, rz: 0, focus: 0, ...(c.tilt ?? {}),
  };
};
const useCamera = (ed: Ed, lang: Lang, W: number, H: number, t: number) => {
  const keys = [...ed.cams].sort((a, b) => a.t - b.t).map((c) => ({ t: c.t, pose: aimRect(lang, W, H, c), hold: c.hold }));
  // the end: back out as the card comes
  const S = ed.tl.S;
  keys.push({ t: S("cta") - 0.4, pose: keys[keys.length - 1].pose, hold: true }, { t: S("cta") + 0.6, pose: aimRect(lang, W, H, { t: 0, r: SCREEN, s: 0.3 }), hold: true });
  return path(keys)(t);
};

// ---------------------------------------------------------------------------------------------------------------------
// the screen

const Frame: React.FC<{ file: string; v: number; opacity?: number }> = ({ file, v, opacity = 1 }) => {
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, opacity }}>
      <Freeze frame={0}>
        <OffthreadVideo src={staticFile(file)} trimBefore={Math.max(0, Math.round(v * fps))} muted style={{ width: SW, height: SH, display: "block" }} />
      </Freeze>
    </div>
  );
};

/** What a recording shows that the film paints out (take seconds, CSS px): ChatGPT's English home greets the account
 *  by name, and clean.js left it as «Good to see you, .» (the page is plain #fbfbfb there; the Plugins page replaces
 *  it at 3.07 s). */
const PATCHES: Record<string, { from: number; to: number; r: Rect; color: string }[]> = {
  "chatgpt-connect-en-6": [{ from: 0, to: 3.06, r: { x: 786, y: 352, w: 210, h: 48 }, color: "#fbfbfb" }],
};

/** A take's jump scroll eased: the box's content from before the jump moved up `s` CSS px, and the rows the jump
 *  brought in (the frame after it, moved down by what is left) filling the box's foot. */
const EasedScroll: React.FC<{ file: string; sc: Scroll; s: number }> = ({ file, sc, s }) => {
  const b = px(sc.box, 0);
  const band = (s + 1) * 2;
  return (
    <>
      <Frame file={file} v={sc.pre} />
      <div style={{ position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h, overflow: "hidden", background: "#fff" }}>
        <div style={{ position: "absolute", left: -b.x, top: -b.y - s * 2 }}>
          <Frame file={file} v={sc.pre} />
        </div>
        <div style={{ position: "absolute", left: 0, top: b.h - band, width: b.w, height: band, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: -b.x, top: -b.y - (b.h - band) + (sc.dy - s) * 2 }}>
            <Frame file={file} v={sc.post} />
          </div>
        </div>
      </div>
    </>
  );
};

/** A recorded shot at film time t: its frame, and across a cut the frame before it dissolving out. */
const ShotView: React.FC<{ s: Shot; t: number }> = ({ s, t }) => {
  const file = TAKES[s.take].file;
  const { i, s: seg } = segAt(s.segs, t);
  const v = vAt(s.segs, t);
  const k = seg.cut && i >= 0 ? ease.inOut(clamp((t - seg.fa) / (seg.xf ?? 0.22))) : 1;
  const patches = (PATCHES[s.take] ?? []).filter((p) => v >= p.from && v < p.to);
  const sc = s.scrolls.find((x) => t >= x.f && t < x.f + x.dur);
  if (sc) return <EasedScroll file={file} sc={sc} s={sc.dy * ease.inOut(clamp((t - sc.f) / sc.dur))} />;
  return (
    <>
      {k < 1 && <Frame file={file} v={s.segs[i - 1]?.vb ?? v} />}
      <Frame file={file} v={v} opacity={k < 1 ? k : 1} />
      {patches.map((p, j) => (
        <div key={j} style={{ position: "absolute", left: p.r.x * 2, top: p.r.y * 2, width: p.r.w * 2, height: p.r.h * 2, background: p.color }} />
      ))}
    </>
  );
};

const Still: React.FC<{ src: string; opacity?: number }> = ({ src, opacity = 1 }) => (
  <Img src={staticFile(src)} style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, opacity }} />
);

/** faqieh.com/mcp: idle, the «نسخ» button hovered as the pointer arrives, then the site's toast coming down. */
const McpPage: React.FC<{ ed: Ed; t: number; lang: Lang }> = ({ ed, t, lang }) => {
  const st = STILLS[lang].mcp;
  const dir = `mcp/stills/${lang}`;
  const hover = ramp(t, ed.copyAt - 0.2, 0.12);
  const toastK = ease.outQuint(clamp((t - ed.copyAt - 0.05) / 0.4));
  const tb = px(r(st.toast.x, st.toast.y, st.toast.w, st.toast.h), 4);
  return (
    <>
      <Still src={`${dir}/mcp-idle.png`} />
      {hover > 0 && <Still src={`${dir}/mcp-hover.png`} opacity={hover} />}
      {toastK > 0 && (
        <div style={{ position: "absolute", left: tb.x, top: tb.y, width: tb.w, height: tb.h, overflow: "hidden", opacity: soft(toastK), transform: `translateY(${(-(1 - toastK) * 60).toFixed(2)}px)` }}>
          <Img src={staticFile(`${dir}/mcp-copied.png`)} style={{ position: "absolute", left: -tb.x, top: -tb.y, width: SW, height: SH }} />
        </div>
      )}
    </>
  );
};

const LessonPage: React.FC<{ ed: Ed; t: number; lang: Lang }> = ({ ed, t, lang }) => {
  const { fps } = useVideoConfig();
  const pl = px(STILLS[lang].lesson.player, 0);
  const v = ed.video(t);
  return (
    <>
      <Still src={`mcp/stills/${lang}/lesson.png`} />
      {v !== null && (
        <div style={{ position: "absolute", left: pl.x, top: pl.y, width: pl.w, height: pl.h, borderRadius: 36, overflow: "hidden", background: "#000", opacity: ramp(t, ed.fPlay + 0.1, 0.25) }}>
          <Freeze frame={0}>
            <OffthreadVideo src={staticFile(ed.P.lesson)} trimBefore={Math.max(0, Math.round(v * fps))} muted style={{ width: pl.w, height: pl.h, objectFit: "cover" }} />
          </Freeze>
        </div>
      )}
    </>
  );
};

/** The pointer at film time t: still at its last click until the next stroke, which lands 0.12 s before that click. */
const pointerAt = (ed: Ed, t: number) => {
  const cs = ed.clicks;
  let prev = { x: 720, y: 560 };
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    const travel = c.travel ?? Math.min(0.62, Math.max(0.28, Math.hypot(c.x - prev.x, c.y - prev.y) / 1500));
    const arrive = c.f - 0.12;
    if (t < arrive - travel) return prev;
    if (t < arrive) {
      const u = settle((t - (arrive - travel)) / travel);
      return { x: lerp(prev.x, c.x, u), y: lerp(prev.y, c.y, u) };
    }
    prev = c;
  }
  return prev;
};

/** A native <select>'s menu as macOS draws it (light appearance): open on the click, the item under the pointer lit,
 *  the picked one blinking once as it is chosen, then gone. In take px (CSS × 2), on the screen. */
const AuthMenu: React.FC<{ m: Menu; t: number; pointer: { x: number; y: number } }> = ({ m, t, pointer }) => {
  if (t < m.f0 + 0.04 || t > m.f1 + 0.28) return null;
  const g = menuGeo(m);
  const fade = 1 - ramp(t, m.f1 + 0.14, 0.12);
  const inside = pointer.x >= g.x && pointer.x <= g.x + g.w;
  const under = Math.floor((pointer.y - g.y - MENU.padY) / MENU.itemH);
  // after the click: the picked item off for a beat and back on (the system's confirming blink), then the fade
  const lit = t >= m.f1 ? (t < m.f1 + 0.07 ? -1 : m.picked) : inside && under >= 0 && under < m.items.length ? under : -1;
  const S = 2;
  return (
    <div
      dir={m.rtl ? "rtl" : "ltr"}
      style={{
        position: "absolute", left: g.x * S, top: g.y * S, width: g.w * S, height: g.h * S, opacity: fade, boxSizing: "border-box",
        borderRadius: MENU.radius * S, background: "#f6f6f6", padding: `${MENU.padY * S}px 0`,
        boxShadow: `0 ${10 * S}px ${30 * S}px rgba(0,0,0,0.20), 0 ${2 * S}px ${6 * S}px rgba(0,0,0,0.10), 0 0 0 ${S}px rgba(0,0,0,0.09)`,
      }}
    >
      {m.items.map((label, i) => {
        const on = i === lit;
        return (
          <div key={i} style={{ position: "relative", height: MENU.itemH * S, margin: `0 ${MENU.inset * S}px`, borderRadius: 6 * S, background: on ? "#0064e1" : "transparent", display: "flex", alignItems: "center" }}>
            <div style={{ width: MENU.check * S, flex: "0 0 auto", display: "flex", justifyContent: "center" }}>
              {i === m.checked && (
                <svg width={12 * S} height={12 * S} viewBox="0 0 12 12">
                  <path d="M2 6.4 L4.9 9.2 L10 2.8" fill="none" stroke={on ? "#fff" : "rgba(0,0,0,0.85)"} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
            <span style={{ fontFamily: MAC, fontSize: MENU.font * S, lineHeight: 1, whiteSpace: "nowrap", color: on ? "#fff" : "rgba(0,0,0,0.86)" }}>{label}</span>
          </div>
        );
      })}
    </div>
  );
};

const Screen: React.FC<{ ed: Ed; t: number; lang: Lang }> = ({ ed, t, lang }) => {
  const layers: React.ReactNode[] = [];
  const all: { f0: number; f1: number; node: () => React.ReactNode }[] = [
    ...ed.shots.map((s) => ({ f0: s.f0, f1: s.f1, node: () => <ShotView s={s} t={t} /> })),
    { f0: ed.mcpShot.f0, f1: ed.mcpShot.f1, node: () => <McpPage ed={ed} t={t} lang={lang} /> },
    { f0: ed.setupShot.f0, f1: ed.setupShot.f1, node: () => <Still src={`mcp/stills/${lang}/mcp-setup.png`} /> },
    { f0: ed.lessonShot.f0, f1: ed.lessonShot.f1, node: () => <LessonPage ed={ed} t={t} lang={lang} /> },
  ].sort((a, b) => a.f0 - b.f0);
  all.forEach((l, i) => {
    const next = all[i + 1];
    const until = next ? next.f0 + XF : l.f1;
    if (t < l.f0 || t > until + 0.02) return;
    const k = i === 0 ? 1 : ease.inOut(clamp((t - l.f0) / XF));
    layers.push(
      <div key={i} style={{ position: "absolute", inset: 0, opacity: k }}>
        {l.node()}
      </div>,
    );
  });
  const p = pointerAt(ed, t);
  const press = ed.clicks.reduce((m, c) => Math.max(m, 1 - Math.abs(t - c.f) / 0.12), 0);
  const ripple = ed.clicks.find((c) => t >= c.f && t < c.f + 0.5);
  // the pointer: hidden over the opening's answer, gone while the sheikh speaks
  const pointerIn = ramp(t, ed.hookEnd - 0.1, 0.3) * (1 - ramp(t, ed.fPlay + 0.4, 0.35));
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#fff" }}>
      {layers}
      {ed.menus.map((m, i) => (
        <AuthMenu key={i} m={m} t={t} pointer={p} />
      ))}
      <Spotlight list={ed.spots} t={t} />
      {ripple && (
        <div
          style={{
            position: "absolute", left: ripple.x * 2 - 46, top: ripple.y * 2 - 46, width: 92, height: 92, borderRadius: "50%",
            border: `6px solid rgba(50,185,180,${(0.6 * (1 - ease.out(clamp((t - ripple.f) / 0.5)))).toFixed(3)})`,
            transform: `scale(${lerp(0.4, 1.5, ease.outQuint(clamp((t - ripple.f) / 0.5))).toFixed(3)})`,
          }}
        />
      )}
      <Cursor x={p.x * 2} y={p.y * 2} size={64} press={Math.max(0, press)} opacity={pointerIn} />
    </div>
  );
};

// ---------------------------------------------------------------------------------------------------------------------
// the step list, words, badge, title and end card

const isLatin = (s: string) => /^[\x20-\x7e]+$/.test(s);

const Chip: React.FC<{ text: string; on: boolean }> = ({ text, on }) => (
  <span
    dir={isLatin(text) ? "ltr" : "rtl"}
    style={{
      display: "inline-block", padding: "3px 14px 5px", borderRadius: 12, whiteSpace: "nowrap",
      fontFamily: isLatin(text) ? LATIN : UI, fontWeight: 500, fontSize: isLatin(text) ? 25 : 26, lineHeight: 1.45,
      color: on ? C.primary : C.ink, background: on ? "#ffffff" : "#f2f6f4",
      border: `1.5px solid ${on ? "rgba(0,82,83,0.35)" : "#d8e1de"}`,
    }}
  >
    {text}
  </span>
);

const StepPanel: React.FC<{ ed: Ed; t: number; lang: Lang }> = ({ ed, t, lang }) => {
  const { width: W } = useVideoConfig();
  const { panel, tl } = ed;
  if (t < panel.from - 0.1 || t > panel.to + 0.7) return null;
  const rtl = lang === "ar";
  const k = ease.outQuint(clamp((t - panel.from) / 0.6)) * (1 - ease.in(clamp((t - panel.to) / 0.5)));
  const left = rtl ? W - PANEL_GAP - PANEL_W : PANEL_GAP;
  const slide = (1 - k) * 80 * (rtl ? 1 : -1);
  const secs = panel.sections;
  return (
    <div style={{ position: "absolute", left, top: PANEL_TOP, width: PANEL_W, opacity: soft(k), transform: `translateX(${slide.toFixed(2)}px)` }}>
      {secs.map((sec, si) => {
        const next = secs[si + 1];
        const inK = si === 0 ? 1 : ease.inOut(clamp((t - sec.from) / 0.4));
        const outK = next ? ease.inOut(clamp((t - next.from) / 0.4)) : 0;
        const o = inK * (1 - outK);
        if (o <= 0.001) return null;
        const S = STEPS[lang][sec.key];
        // each step lights from its line's start, or from its own word
        const froms = S.steps.map((s) => (s.at ? tl.cue(s.id, s.at[lang === "ar" ? 0 : 1]) : tl.S(s.id)) - 0.15);
        return (
          <div
            key={sec.key}
            dir={rtl ? "rtl" : "ltr"}
            style={{
              position: "absolute", left: 0, top: 0, width: PANEL_W, opacity: o, transform: `translateY(${((1 - inK) * 18 - outK * 12).toFixed(2)}px)`,
              boxSizing: "border-box", padding: "30px 30px 26px", borderRadius: 30, background: "#ffffff",
              boxShadow: "0 24px 60px rgba(7,30,27,0.16), 0 0 0 1px rgba(0,82,83,0.08)",
            }}
          >
            <div style={{ display: "flex", alignItems: "baseline", gap: 16, marginBottom: 18 }}>
              <span dir="ltr" style={{ fontFamily: LATIN, fontWeight: 700, fontSize: 40, color: C.primary }}>{S.name}</span>
              {S.note && <span style={{ fontFamily: UI, fontSize: 24, color: C.sub }}>{S.note}</span>}
            </div>
            {S.steps.map((step, i) => {
              const from = froms[i];
              const nextFrom = i + 1 < froms.length ? froms[i + 1] : Infinity;
              const on = t >= from && t < nextFrom;
              const doneK = ramp(t, nextFrom, 0.3);
              const onK = ramp(t, from, 0.3) * (1 - doneK);
              return (
                <div
                  key={i}
                  style={{
                    display: "flex", alignItems: "center", gap: 14, padding: "10px 12px", marginInline: -12, borderRadius: 16,
                    background: `rgba(50,185,180,${(0.13 * onK).toFixed(3)})`, opacity: lerp(0.5, 1, Math.max(onK, doneK * 0.85)),
                  }}
                >
                  <div
                    style={{
                      flex: "0 0 auto", width: 38, height: 38, borderRadius: 19, display: "flex", alignItems: "center", justifyContent: "center",
                      background: doneK > 0.5 ? C.accent : on ? C.primary : "#e3ebe8", color: doneK > 0.5 || on ? "#fff" : C.sub,
                      fontFamily: LATIN, fontWeight: 700, fontSize: 21,
                    }}
                  >
                    {doneK > 0.5 ? (
                      <svg width="20" height="20" viewBox="0 0 20 20">
                        <path d="M4 10.5 L8.2 14.5 L16 6" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      i + 1
                    )}
                  </div>
                  <div style={{ display: "flex", flexWrap: "nowrap", alignItems: "center", gap: 10, whiteSpace: "nowrap", fontFamily: rtl ? UI : LATIN, fontSize: 27, lineHeight: 1.45, color: C.ink }}>
                    {step.t && <span>{step.t}</span>}
                    {step.chip && <Chip text={step.chip} on={on} />}
                    {step.after && <span>{step.after}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

/** The sheikhs' words as shown (word for word with what the speech recognition heard). */
const SHEIKH_WORDS: Record<string, string> = {
  "@fawzan_q": "سؤالها الآخر تقول: ما حكم زكاة الذهب الملبوس؟",
  "@fawzan": "الذي يُلبَس ويُعَدّ للُّبس، الصحيح، وهو قول جمهور أهل العلم أنه لا زكاة فيه.",
  "@fawzan438_q": "الراجح في نظركم وفي أقوال العلماء في زكاة الحلي المستعمل؟",
  "@fawzan438": "الراجح الذي عليه الفتوى في هذه البلاد أنه لا زكاة في الحلي الذي يُعَدّ للاستعمال والزينة.",
};
const STRIP = /[ً-ِْٰ]/g;

const Words: React.FC<{ ed: Ed; t: number; lang: Lang }> = ({ ed, t, lang }) => {
  const { tl, P } = ed;
  const { width: W } = useVideoConfig();
  const ids = tl.order.map((c) => c.id).filter((id) => id !== "cta");
  return (
    <>
      {ids.map((id, i) => {
        const next = ids[i + 1];
        const from = tl.S(id) - 0.1;
        const to = next ? Math.min(tl.S(next) - 0.15, tl.E(id) + 2.2) : tl.E(id) + 0.9;
        if (t < from - 0.05 || t > to + 0.6) return null;
        const out = ramp(t, to, 0.28, ease.in);
        const his = id.startsWith("@");
        const spoken = tl.words(id);
        // the line as shown: the sheikh's words, or the narration's caption (the voice's vowelled text, word for word)
        const shown = (his ? SHEIKH_WORDS[id] : VO[lang][id]?.caption)?.split(/\s+/).filter(Boolean);
        if (his && shown && shown.length !== spoken.length) throw new Error(`${id}: ${shown.length} words shown, ${spoken.length} heard`);
        const use = shown && shown.length === spoken.length ? shown : null;
        let words = spoken.map((w, j) => ({ ...w, word: use ? use[j] : w.word.replace(STRIP, "") }));
        if (his) words = words.map((w, j) => ({ ...w, word: `${j === 0 && id === P.a ? "«" : ""}${w.word}${j === words.length - 1 && id === P.a ? "»" : ""}` }));
        const arabic = lang === "ar" || his;
        // the English film: the sheikh's words in Arabic, the meaning under them
        const meaning = his && lang === "en" ? (VO.en[id]?.caption ?? "") : "";
        const size = his && lang === "en" ? 40 : 46;
        return (
          <div key={id} style={{ position: "absolute", left: 110, width: W - 220, top: his && lang === "en" ? 22 : 38, opacity: 1 - out, transform: `translateY(${-out * 12}px)` }}>
            <SpokenWords
              words={words}
              t={t}
              rtl={arabic}
              balance
              dur={0.36}
              style={{ fontFamily: arabic ? DISPLAY : LATIN, fontWeight: arabic ? undefined : 500, fontSize: size, lineHeight: 1.35, color: his ? C.ink : C.primary }}
            />
            {meaning && (
              <div style={{ marginTop: 6, textAlign: "center", fontFamily: LATIN, fontSize: 30, lineHeight: 1.3, color: C.primary, opacity: ramp(t, tl.S(id) + 0.2, 0.5) }}>{meaning}</div>
            )}
          </div>
        );
      })}
    </>
  );
};

const TitleCard: React.FC<{ ed: Ed; t: number; lang: Lang }> = ({ ed, t, lang }) => {
  const until = ed.tl.S("hook") - 0.1;
  if (t > until + 0.6) return null;
  const k = ramp(t, 0.15, 0.7, ease.outQuint);
  const out = ramp(t, until - 0.3, 0.4, ease.in);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 70, opacity: soft(k) * (1 - out), transform: `translateY(${(1 - k) * 20 - out * 12}px)`, textAlign: "center" }}>
      <div style={{ display: "inline-block" }}>
        <Logo width={220} />
      </div>
      <div dir={lang === "ar" ? "rtl" : "ltr"} style={{ marginTop: 18, fontFamily: lang === "ar" ? DISPLAY : LATIN, fontWeight: lang === "ar" ? undefined : 500, fontSize: 64, color: C.primary }}>
        {SPEC[lang].title}
      </div>
      <div style={{ marginTop: 10, fontFamily: LATIN, fontWeight: 500, fontSize: 32, color: C.sub, letterSpacing: 0.5 }}>ChatGPT · Claude · Gemini</div>
    </div>
  );
};

const EndCard: React.FC<{ ed: Ed; t: number; lang: Lang }> = ({ ed, t, lang }) => {
  const from = ed.tl.S("cta") - 0.3;
  if (t < from) return null;
  const k = ramp(t, from, 0.6);
  const rise = ease.outQuint(clamp((t - from) / 1.4));
  const P = SPEC[lang];
  return (
    <AbsoluteFill style={{ background: `rgba(237,243,239,${(0.94 * k).toFixed(3)})`, alignItems: "center", justifyContent: "center" }}>
      <div style={{ opacity: k, transform: `translateY(${(1 - rise) * 26}px)`, textAlign: "center" }}>
        <div style={{ display: "inline-block" }}>
          <Logo width={300} />
        </div>
        <div dir={lang === "ar" ? "rtl" : "ltr"} style={{ marginTop: 26, fontFamily: lang === "ar" ? DISPLAY : LATIN, fontWeight: lang === "ar" ? undefined : 500, fontSize: 62, color: C.primary }}>
          {P.end}
        </div>
        <div style={{ marginTop: 30, opacity: ramp(t, from + 0.5, 0.5), fontFamily: LATIN, fontWeight: 700, fontSize: 56, color: C.primary, letterSpacing: 0.5 }}>faqieh.com/mcp</div>
        <div style={{ marginTop: 18, opacity: ramp(t, from + 0.8, 0.5), fontFamily: LATIN, fontWeight: 500, fontSize: 30, color: C.sub }}>ChatGPT · Claude · Gemini</div>
      </div>
    </AbsoluteFill>
  );
};

/** The narration, the sheikh, the room, the clicks and the keys. */
const Audio: React.FC<{ ed: Ed }> = ({ ed }) => {
  const { fps } = useVideoConfig();
  const at = (s: number) => Math.max(0, Math.round(s * fps));
  const { tl } = ed;
  const sound = (id: string) => (id.startsWith("@") ? { file: `audio/inserts/mcp/${id.slice(1)}.wav`, from: 0, dur: undefined } : (() => {
    const s = voSound(tl.lang, id);
    return { ...s, file: `audio/vo/mcp/${tl.lang}/${s.file}.wav` };
  })());
  const sfx = [
    ...ed.clicks.map((c) => ({ t: c.f - 0.02, name: "trackpad", vol: 0.22 })),
    ...ed.keys.map((k, i) => ({ t: k - 0.01, name: `key${(i % 3) + 1}`, vol: 0.06 })),
  ];
  return (
    <>
      {tl.order.map((c) => {
        // a cut line's first part stops exactly at its cut (in the pause), so the rest is not heard twice
        const s = sound(c.id);
        return (
          <Sequence key={c.id} from={at(c.start)} durationInFrames={s.dur !== undefined ? Math.round(s.dur * fps) : Math.ceil((c.dur + 0.2) * fps)}>
            <Html5Audio src={staticFile(s.file)} trimBefore={Math.round(s.from * fps)} />
          </Sequence>
        );
      })}
      <Sequence from={0} durationInFrames={Math.ceil(tl.duration * fps)}>
        <Html5Audio src={staticFile("audio/sfx/room.wav")} loop volume={(f) => 0.1 * Math.min(1, f / (1.2 * fps)) * Math.min(1, (tl.duration * fps - f) / (1.5 * fps))} />
      </Sequence>
      {sfx.map((e, i) => (
        <Sequence key={i} from={at(e.t)} durationInFrames={Math.ceil(0.6 * fps)}>
          <Html5Audio src={staticFile(`audio/sfx/${e.name}.wav`)} volume={e.vol} />
        </Sequence>
      ))}
    </>
  );
};

export const McpFilm: React.FC<{ lang: Lang; debug?: boolean }> = ({ lang, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const ed = edit(lang);
  const cam = useCamera(ed, lang, W, H, t);
  const out = ramp(t, ed.tl.S("cta") - 0.3, 0.6, ease.in);
  return (
    <AbsoluteFill style={{ background: "#e6efe9", overflow: "hidden" }}>
      <Wall t={t} wall={1} patch={1} W={W} H={H} drift={-t * 7} />
      <AbsoluteFill style={{ opacity: 1 - out * 0.85 }}>
        <World cam={cam} W={W} H={H} f={F}>
          <Obj x={0} y={0} z={0} w={G.lidW} h={G.totalH}>
            <Laptop screenW={SW} shadow={1.1}>
              <Screen ed={ed} t={t} lang={lang} />
            </Laptop>
          </Obj>
        </World>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute", left: 0, right: 0, top: 0, height: BAND + 40, opacity: ramp(t, 0.6, 0.5),
          background: "linear-gradient(180deg, rgba(232,240,235,0.97) 0%, rgba(232,240,235,0.92) 72%, rgba(232,240,235,0) 100%)",
        }}
      />
      <StepPanel ed={ed} t={t} lang={lang} />
      <TitleCard ed={ed} t={t} lang={lang} />
      <Words ed={ed} t={t} lang={lang} />
      <EndCard ed={ed} t={t} lang={lang} />
      <Audio ed={ed} />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 26, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} {ed.shots.filter((s) => t >= s.f0 && t <= s.f1).map((s) => `${s.take} v${vAt(s.segs, t).toFixed(2)} ×${rateAt(s.segs, t).toFixed(1)}`).join(" ")}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const mcpDuration = (lang: Lang) => mcpTimeline(lang).duration;
export const mcpEdit = (lang: Lang) => edit(lang);
