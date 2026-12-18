import voAr from "../data/vo-main-ar.json";
import voEn from "../data/vo-main-en.json";
import { buildTimeline, type Lang, type Plan, type VoClip } from "../lib/timeline";
import { PACE } from "./pace";

/** The launch film's narration order and the silence (seconds) before each line: more room than the first cut,
 *  so the picture can tell the story between the lines. "@sheikh" is the lesson's own audio. */
export const PLAN: Plan = [
  ["hook1", 1.8], // darkness, the shelves of lessons, the camera starts moving
  ["hook2", 1.4], // the note, the guess crossed out
  ["turn", 1.5], // the hard stop, silence, then light through the lattice
  ["search1", 1.5], // the camera leaves the logo only once the tagline has landed, then comes down to the page
  ["search2", 2.3], // typing, Enter, the results arrive
  ["search3", 1.1], // the highlights
  ["@sheikh", 2.9], // the hit lifts, becomes the lesson's timeline, the page opens, the transcript runs to 47:48
  ["scale", 1.2], // from the sheikh to every speaker
  ["study_1", 2.0], // a lesson playing in Faqieh's player, its transcript following
  ["study_2", 2.7], // the camera comes in to the transcript; the line's menu, «إضافة ملاحظة», the dialog: the note is typed as it is said
  ["study_3", 2.5], // the note saved and kept in its tab; «ولخِّص…» as the notebook opens
  ["study_4", 4.3], // the summary typed and saved; then the menu again, «إضافة إشارة مرجعية»
  ["study_5", 2.6], // the bookmarks tab, then مساحتي in the same window
  ["devices", 1.5],
  ["free", 0.8],
  ["cta", 0.7],
];
const END_HOLD = 3.6;

/** The narration plays at its natural speed while the picture runs PACE times faster (pace.ts). So in picture time
 *  each line, and every word in it, takes PACE times as long, and on screen it comes back to its real length. The
 *  sheikh's recording ("@") already plays at real speed there. */
const inPicture = (vo: Record<string, VoClip>): Record<string, VoClip> =>
  Object.fromEntries(
    Object.entries(vo).map(([id, c]) => [
      id,
      id.startsWith("@") ? c : { ...c, duration: c.duration * PACE, starts: c.starts.map((s) => s * PACE), ends: c.ends.map((e) => e * PACE) },
    ]),
  );
const VO: Record<Lang, Record<string, VoClip>> = { ar: inPicture(voAr as Record<string, VoClip>), en: inPicture(voEn as Record<string, VoClip>) };

export const filmTimeline = (lang: Lang) => buildTimeline(`film-${lang}`, lang, VO[lang], PLAN, END_HOLD);
