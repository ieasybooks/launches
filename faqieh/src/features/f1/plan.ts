import voF1 from "../../data/vo-f1-ar.json";
import voCta from "../../data/vo-cta-ar.json";
import { buildTimeline, type Plan, type Timeline, type VoClip } from "../../lib/timeline";

// Feature film 1, البحث في فقيه (docs/script-features.md), on the new UI (2026-12-06): Mazen's lines (data/f1/script-ar.json),
// s4 and s6 cut at their own pauses (data/f1/splits.json) so each tap gets its own beat, the sheikh's own answer, and
// «فقيه… حمِّله الآن، وأنشئ حسابك المجاني» over the end card (data/cta, 2026-12-07: the owner asked for «فقيه» before it).

/** The order of the narration and the silence (seconds) before each part: the room each action needs. */
export const F1_PLAN: Plan = [
  ["s1", 3.0], // the feature's name over the app's home; close on the tab bar, the search tab; its field, the keyboard; the question typed
  ["s2", 1.2], // its answers arrive under it; the rest of it typed; the answers change; the first answer read
  ["s3", 1.5], // the filter (the keyboard goes down with it), the speakers, his name typed wrong; the right man comes up
  ["s4_1", 2.2], // picked (the list redone); the duration's section opened, then the date's
  ["s4_2", 1.0], // the order opened (the filters closed by the same tap), chosen
  ["s5", 1.3], // his answer at 22:57, tapped: the lesson opens on the minute, the line lit
  ["@sheikh", 0.45], // his own voice, his video in the app's player
  ["s6_1", 3.3], // back; the field; the question deleted; his name typed (the line starts as it is typed)
  ["s6_2", 0.6], // each kind of result as it is named
  ["s6_3", 0.6],
  ["s6_4", 0.6],
  ["s6_5", 0.6],
  ["cta", 1.1], // the end card
];
const END_HOLD = 2.4;

export const f1Timeline = (): Timeline =>
  buildTimeline("feature-1-ar-newui", "ar", { ...(voF1 as Record<string, VoClip>), cta: (voCta as Record<string, VoClip>).cta }, F1_PLAN, END_HOLD);
