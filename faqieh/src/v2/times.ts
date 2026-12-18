import type { Lang, Timeline } from "../lib/timeline";

// The words each beat waits for, per language (diacritics ignored).
const NEEDLES: Record<Lang, Record<string, string>> = {
  ar: {
    explain: "يشرح", stayed: "فبقيت", lesson: "درس", minute: "دقيقة", name: "فقيه", search: "ابحث", scholars: "العلماء", type: "اكتب",
    inside: "كلام", titles: "العناوين", here: "وهنا", answer: "الجواب", minuteN: "السابعة", hour: "الساعة",
    speakers: "مئتي", million: "مليون", hours: "مئة ألف", note: "فوائدك", save: "واحفظ", resume: "وتابع",
    web: "الويب", iphone: "آيفون", android: "أندرويد", free: "مجاني", ads: "إعلانات", download: "حمله", account: "حسابك",
  },
  en: {
    explain: "explain", stayed: "stayed", lesson: "lesson", minute: "minute", name: "فقيه", search: "Search", scholars: "scholars", type: "Type",
    inside: "inside", titles: "titles", here: "here's", answer: "answer", minuteN: "forty", hour: "hour",
    speakers: "two hundred", million: "million", hours: "hundred thousand", note: "write", save: "save", resume: "pick up",
    web: "web", iphone: "iPhone", android: "Android", free: "free", ads: "ads", download: "Download", account: "account",
  },
};

export const QUERY = "بر الوالدين بعد موتهما";
export const KEY_GAP = 0.085;

export const makeTimes = (tl: Timeline) => {
  const n = NEEDLES[tl.lang];
  const { S, E, cue } = tl;
  const typeStart = S("search1") + 0.55;
  const typeEnd = typeStart + Array.from(QUERY).length * KEY_GAP + 0.2;
  const toMedia = E("search3") + 0.35;
  const T = {
    hook1: S("hook1"),
    explain: cue("hook1", n.explain),
    stayed: cue("hook1", n.stayed),
    hook2: S("hook2"),
    lesson: cue("hook2", n.lesson),
    minute: cue("hook2", n.minute),
    stop: E("hook2") + 0.15,
    light: S("turn") - 0.85,
    turn: S("turn"),
    name: cue("turn", n.name),
    tagline: cue("turn", n.search),
    turnEnd: E("turn"),
    searchIn: S("search1") - 0.95,
    typeStart,
    typeEnd,
    enter: typeEnd + 0.22,
    results: typeEnd + 0.36,
    inside: cue("search2", n.inside),
    titles: cue("search2", n.titles),
    here: cue("search3", n.here),
    answer: cue("search3", n.answer),
    minuteN: cue("search3", n.minuteN),
    hour: cue("search3", n.hour),
    search3End: E("search3"),
    toMedia,
    land: toMedia + 1.5,
    lineLift: S("@sheikh") - 0.7,
    sheikh: S("@sheikh"),
    sheikhEnd: E("@sheikh"),
    scale: S("scale"),
    speakers: cue("scale", n.speakers),
    million: cue("scale", n.million),
    hours: cue("scale", n.hours),
    scaleEnd: E("scale"),
    watch: S("study_1"),
    watchEnd: E("study_1"),
    study: S("study_2"),
    notebook: S("study_3"),
    study2: S("study_4"),
    study3: S("study_5"),
    note: cue("study_2", n.note),
    save: cue("study_4", n.save),
    resume: cue("study_5", n.resume),
    studyEnd: E("study_5"),
    devices: S("devices"),
    web: cue("devices", n.web),
    iphone: cue("devices", n.iphone),
    android: cue("devices", n.android),
    free: cue("free", n.free),
    ads: cue("free", n.ads),
    freeEnd: E("free"),
    cta: S("cta"),
    download: cue("cta", n.download),
    account: cue("cta", n.account),
    end: tl.duration,
  };
  return T;
};
export type Times = ReturnType<typeof makeTimes>;

/** When each key of the query is pressed (a real, slightly uneven pace). */
export const keyTimes = (T: Times, rand: (s: number) => number, query = QUERY) => {
  const out: number[] = [];
  let at = T.typeStart;
  Array.from(query).forEach((ch, i) => {
    out.push(at);
    at += KEY_GAP * (0.7 + 0.6 * rand(i * 3.1 + 0.4)) * (ch === " " ? 1.35 : 1);
  });
  return out;
};
