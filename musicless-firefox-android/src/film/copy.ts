import type { Lang } from "../lib/timeline";

/** The film's own words, per language. Button labels on the phone are the apps' own, recorded; these are the
 *  headings and chips the film adds around the phone. */
export const COPY = {
  en: {
    dir: "ltr" as const,
    title: ["Musicless on", "your Android phone"],
    // the four promises, each landing on its word: the music in the first line, the two extras' in the third, the
    // small window (Firefox's own) in the fourth
    perks: [
      { text: "No music", icon: "note", cue: "music", line: "hook1" },
      { text: "No ads", icon: "shield", cue: "ads", line: "hook3" },
      { text: "Screen off", icon: "moon", cue: "screen", line: "hook3" },
      { text: "Small window", icon: "pip", cue: "window", line: "hook3b" },
    ],
    voices: "Voices stay",
    steps: {
      play: "Install Firefox",
      musicless: "Add Musicless",
      extras: "Two free extras",
      watch: "Watch YouTube",
      pip: "Small window",
      off: "Screen off",
    },
    // who does it, over the last two steps
    by: { pip: "Built into Firefox", off: "With Video Background Play Fix" },
    stepOf: (n: number) => `Step ${n}`,
    home: "Home",
    outro: { sub: "on your Android phone", with: "in Firefox, with two free extras" },
    names: ["uBlock Origin", "Video Background Play Fix"],
  },
  ar: {
    dir: "rtl" as const,
    title: ["«بلا موسيقى» على", "هاتفك الأندرويد"],
    perks: [
      { text: "بلا موسيقى", icon: "note", cue: "الموسيقى", line: "hook1" },
      { text: "بلا إعلانات", icon: "shield", cue: "الإعلانات", line: "hook3" },
      { text: "والشاشة مطفأة", icon: "moon", cue: "والشاشة", line: "hook3" },
      { text: "نافذة صغيرة", icon: "pip", cue: "نافذة", line: "hook3b" },
    ],
    voices: "تبقى الأصوات",
    steps: {
      play: "ثبّت Firefox",
      musicless: "أضف «بلا موسيقى»",
      extras: "إضافتان مجانيتان",
      watch: "شاهد YouTube",
      pip: "نافذة صغيرة",
      off: "والشاشة مطفأة",
    },
    by: { pip: "ميزة في Firefox نفسه", off: "مع Video Background Play Fix" },
    stepOf: (n: number) => `الخطوة ${n}`,
    home: "الرئيسية",
    outro: { sub: "على هاتفك الأندرويد", with: "في Firefox، مع إضافتين مجانيتين" },
    names: ["uBlock Origin", "Video Background Play Fix"],
  },
} satisfies Record<Lang, unknown>;
export type Copy = (typeof COPY)["en"] | (typeof COPY)["ar"];
