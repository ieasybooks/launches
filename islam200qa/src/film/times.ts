import type { Timeline } from "../lib/timeline";

/** The sheikh's words as he says them in lesson 1 (the recording's own seconds, from Scribe): the answer's
 *  first eleven words, «أول ما يجب على العباد معرفة الأمر الذي خلقهم الله له». */
export const SHEIKH_WORDS: [number, number][] = [
  [3.5, 3.78], [3.82, 3.92], [3.96, 4.2], [4.26, 4.38], [4.4, 4.74], [4.78, 5.18], [5.2, 5.46], [5.48, 5.72], [5.76, 6.06], [6.08, 6.4], [6.5, 6.62],
];

export type Times = ReturnType<typeof makeTimes>;

// Every visual beat waits for a spoken word (written here without harakat), or for the sheikh's.
export const makeTimes = (tl: Timeline) => {
  const { S, E, cue, recs, recAt } = tl;
  const T = {
    // 2022
    first: S("first"),
    year: cue("first", "عام"),
    firstApp: cue("first", "أول"),
    name: S("name"),
    nameWord: cue("name", "الإسلام"),
    book: S("book"),
    bookTitle: cue("book", "أعلام"),
    author: cue("book", "حافظ"),
    sheikh: cue("book", "إبراهيم"),
    installs: S("installs"),
    hundred: cue("installs", "مئة"),
    thousand: cue("installs", "ألف"),
    installsEnd: E("installs"),
    post: S("post"),
    always: cue("post", "هناك"),
    postEnd: E("post"),
    step: S("step"),
    firstStep: cue("step", "خطوتنا"),
    followed: cue("step", "وتلتها"),
    many: cue("step", "كثيرة"),
    stepEnd: E("step"),
    back: S("back"),
    today: cue("back", "واليوم"),
    learned: cue("back", "تعلمناه"),
    backEnd: E("back"),
    // the change
    same: S("same"),
    question: cue("same", "السؤال"),
    answer: cue("same", "والجواب"),
    around: cue("same", "وكل"),
    changed: cue("same", "تغير"),
    sameEnd: E("same"),
    video: S("video"),
    top: cue("video", "صار"),
    watch: cue("video", "تشاهده"),
    listen: cue("video", "تسمعه"),
    videoEnd: E("video"),
    play: recs.sheikh.start - 0.34,
    sheikhStart: recs.sheikh.start,
    sheikhEnd: recs.sheikh.end,
    sheikhWords: SHEIKH_WORDS.map(([s, e]) => [recAt("sheikh", s), recAt("sheikh", e)] as const),
    text: S("text"),
    clearer: cue("text", "بخط"),
    textEnd: E("text"),
    night: S("night"),
    nightWord: cue("night", "الليل"),
    nightEnd: E("night"),
    // the tour, at night
    tour: S("tour"),
    download: cue("tour", "نزل"),
    offline: cue("tour", "اتصال"),
    save: cue("tour", "واحفظ"),
    search: cue("tour", "وابحث"),
    questions: cue("tour", "الأسئلة"),
    resume: cue("tour", "وأكمل"),
    stopped: cue("tour", "توقفت"),
    tourEnd: E("tour"),
    free: S("free"),
    freeWord: cue("free", "مجاني"),
    ads: cue("free", "إعلانات"),
    account: cue("free", "حساب"),
    freeEnd: E("free"),
    cta: S("cta"),
    appstore: cue("cta", "آب ستور"),
    play2: cue("cta", "جوجل"),
    gallery: cue("cta", "غاليري"),
    web: cue("cta", "المتصفح"),
    filmEnd: tl.duration,
  };
  return { T };
};
