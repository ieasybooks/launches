import type { Lang, Timeline } from "../lib/timeline";

/** Every word that moves something on screen outside the phone, per language: [clip, needle]. The phone's own
 *  moments (taps, the window, the screen going off) are anchored in src/film/edit.ts. */
const CUES: Record<Lang, Record<string, [string, string]>> = {
  en: {
    music: ["hook1", "music"], voices: ["hook1", "voices"], phone: ["hook2", "Android"], extras: ["hook3", "two"],
    ads: ["hook3", "ads"], screen: ["hook3", "screen"], window: ["hook3b", "window"],
    ctaMusicless: ["cta", "Musicless"], ctaPhone: ["cta", "Android"], ctaSet: ["cta", "Set"],
  },
  ar: {
    music: ["hook1", "الموسيقى"], voices: ["hook1", "الأصوات"], phone: ["hook2", "هاتفك"], extras: ["hook3", "إضافتان"],
    ads: ["hook3", "الإعلانات"], screen: ["hook3", "والشاشة"], window: ["hook3b", "نافذة"],
    ctaMusicless: ["cta", "بلا"], ctaPhone: ["cta", "هاتفك"], ctaSet: ["cta", "جهزها"],
  },
};

export const makeTimes = (tl: Timeline, perks: { cue: string; line: string }[]) => {
  const c = (k: string) => tl.cue(...CUES[tl.lang][k]);
  const T = {
    perks: perks.map((p) => tl.cue(p.line, p.cue)),
    music: c("music"),
    voices: c("voices"),
    phone: c("phone"),
    extras: c("extras"),
    ads: c("ads"),
    window: c("window"),
    screen: c("screen"),
    // paper rises with the phone on it, just before the first step is spoken
    paper: tl.S("ff") - 0.85,
    outro: tl.S("cta") - 0.5,
    ctaMusicless: c("ctaMusicless"),
    ctaPhone: c("ctaPhone"),
    ctaSet: c("ctaSet"),
  };
  // scene windows: [start, end]
  const W = {
    hook: [0, T.paper + 0.7],
    phone: [T.paper, T.outro + 0.7],
    outro: [T.outro, tl.duration],
  } as Record<string, [number, number]>;
  return { T, W };
};
export type Times = ReturnType<typeof makeTimes>;
