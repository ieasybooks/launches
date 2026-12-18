import voAr from "../data/vo-main-ar.json";
import voEn from "../data/vo-main-en.json";
import { buildTimeline, type Lang, type Plan, type VoClip } from "../lib/timeline";

/** Narration order and the extra silence (seconds) before each line. "@sheikh" is the real lesson audio. */
export const PLAN: Plan = [
  ["hook1", 0.7],
  ["hook2", 0.55],
  ["turn", 1.05], // the hard stop after the hook, then the mark
  ["search1", 0.9], // the laptop rises
  ["search2", 2.0], // typing, Enter, results arrive
  ["search3", 0.6],
  ["@sheikh", 1.1], // the click, the page, the line lifts
  ["scale", 1.0], // from one sheikh to the wall
  ["study", 0.55],
  ["devices", 0.55],
  ["free", 0.65],
  ["cta", 0.5],
];
const END_HOLD = 3.2;

const VO: Record<Lang, Record<string, VoClip>> = {
  ar: voAr as Record<string, VoClip>,
  en: voEn as Record<string, VoClip>,
};

export const mainTimeline = (lang: Lang) => buildTimeline(`main-${lang}`, lang, VO[lang], PLAN, END_HOLD);
