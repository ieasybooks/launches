import type { Lang, Timeline } from "../lib/timeline";

// The words each action waits for, per language (diacritics ignored). Every visual beat follows the narration.
const NEEDLES: Record<Lang, Record<string, string>> = {
  ar: {
    heart: "قلبك", lesson: "درس", minute: "دقيقة", name: "فقيه", search: "ابحث", type: "اكتب", inside: "كلام", titles: "العناوين",
    here: "وهنا", answer: "الجواب", minuteN: "السابعة", hour: "الساعة", speakers: "مئتي", million: "مليون", hours: "مئة ألف",
    note: "فوائدك", save: "واحفظ", resume: "وتابع", web: "الويب", iphone: "آيفون", android: "أندرويد", free: "مجاني", ads: "إعلانات",
    download: "حمله", account: "حسابك",
  },
  en: {
    heart: "stayed", lesson: "lesson", minute: "minute", name: "فقيه", search: "Search", type: "Type", inside: "inside", titles: "titles",
    here: "here's", answer: "answer", minuteN: "forty", hour: "hour", speakers: "two hundred", million: "million", hours: "hundred thousand",
    note: "Write", save: "save", resume: "pick up", web: "web", iphone: "iPhone", android: "Android", free: "free", ads: "ads",
    download: "Download", account: "account",
  },
};

export const QUERY = "بر الوالدين بعد موتهما";
/** Seconds per typed character (a calm, real typing pace with small irregularities added per key). */
export const KEY_GAP = 0.085;

export const makeTimes = (tl: Timeline) => {
  const n = NEEDLES[tl.lang];
  const { S, E, cue } = tl;
  const typeStart = S("search1") + 0.55;
  const typeEnd = typeStart + Array.from(QUERY).length * KEY_GAP + 0.25;
  const T = {
    hook2: S("hook2"),
    lesson: cue("hook2", n.lesson),
    minute: cue("hook2", n.minute),
    stop: E("hook2") + 0.12,
    turn: S("turn"),
    name: cue("turn", n.name),
    tagline: cue("turn", n.search),
    turnEnd: E("turn"),
    laptop: S("search1") - 0.55,
    typeStart,
    typeEnd,
    enter: typeEnd + 0.3,
    results: typeEnd + 0.48,
    inside: cue("search2", n.inside),
    titles: cue("search2", n.titles),
    here: cue("search3", n.here),
    answer: cue("search3", n.answer),
    click: cue("search3", n.minuteN) - 0.05,
    hour: cue("search3", n.hour),
    search3End: E("search3"),
    sheikh: S("@sheikh"),
    sheikhEnd: E("@sheikh"),
    scale: S("scale"),
    speakers: cue("scale", n.speakers),
    million: cue("scale", n.million),
    hours: cue("scale", n.hours),
    scaleEnd: E("scale"),
    note: cue("study", n.note),
    save: cue("study", n.save),
    resume: cue("study", n.resume),
    studyEnd: E("study"),
    web: cue("devices", n.web),
    iphone: cue("devices", n.iphone),
    android: cue("devices", n.android),
    devicesEnd: E("devices"),
    free: cue("free", n.free),
    ads: cue("free", n.ads),
    freeEnd: E("free"),
    cta: S("cta"),
    download: cue("cta", n.download),
    account: cue("cta", n.account),
    end: tl.duration,
  };
  // Scene windows [in, out] in seconds; each scene fades over the one before it.
  const W = {
    hook: [0, T.stop] as const,
    turn: [T.turn - 0.15, T.laptop + 0.9] as const,
    search: [T.laptop, T.sheikhEnd + 0.5] as const,
    wall: [T.sheikhEnd - 0.05, S("study") - 0.25] as const,
    study: [S("study") - 0.45, S("devices") - 0.2] as const,
    devices: [S("devices") - 0.4, S("free") - 0.25] as const,
    free: [S("free") - 0.45, T.cta - 0.3] as const,
    outro: [T.cta - 0.3, T.end] as const,
  };
  return { T, W };
};
export type Times = ReturnType<typeof makeTimes>;
