import { rand } from "../lib/motion";
import { buildTimeline, type Plan, type Timeline } from "../lib/timeline";
import type { RoomSpec } from "../v2/context";
import type { Warp } from "../v2/pace";
import { keyTimes, type Times } from "../v2/times";
import { GENERIC, type MSpec } from "./spec";

// The مشايخ film, draft 2 (docs/script-mashayikh.md; owner approved building it 2026-11-14). Arabic, 9:16, Hijazi's
// voice at its own calm pace (no pace warp: picture time is output time). One lesson the whole way (spec.ts): the
// generic film, addressed to «أصحاب الفضيلة», follows سعد الخثلان's «(147) التعليق على كتاب لطائف الفوائد» (media 352762);
// each personal film follows one of its speaker's own lessons, opens on his name, portrait and numbers and ends on
// his page. The student's question lands on the lesson's line and he is seen and heard giving the answer; the lesson
// keeps playing while the student reads, searches, notes and keeps it, finds its series and comes back to it; then the
// same minute on three devices, the phone in the pocket, and a clip of his words sent on.

/** The order of the narration and the silence (seconds) before each part: the room each action needs. */
export const PLAN: Plan = [
  ["open", 1.6], // the wall of speakers comes up out of the light
  ["numbers", 0.7],
  ["what_1", 1.7], // the wall gives way to the light and the mark
  ["what_2", 0.25],
  ["what_3", 0.3],
  ["search_1", 1.7], // the camera comes down to the search page; the question typed as it is said
  ["search_2", 3.2], // the typing (a long question), the results, the camera reading along the hit before «فيصل»
  ["search_3", 1.0], // the hit lifted, its timeline at 3:57 of 23:21; the lesson's page rises, his video playing
  ["@sheikh", 0.5], // his own voice: the answer, watched in the lesson's player, his words beneath it
  ["read", 0.7], // across to the transcript beside it: the line he just said
  ["ai", 0.5], // the transcript running on with the lesson
  ["find_1", 1.3], // «يفقهه» typed into the panel's search
  ["find_2", 0.7], // a tap on the 2:27 line: the lesson jumps there
  ["study_1", 1.5], // the line's menu, «إضافة ملاحظة», the note typed and saved, kept in its tab
  ["study_2", 3.2], // back to the transcript, the menu again, the bookmark, kept in its tab
  ["series", 2.0], // the series tab: the book's lessons in order, this one in its place, the next below it
  ["resume_1", 2.0], // مساحتي, «متابعة», the lesson again where it was left
  ["resume_2", 0.6], // the same lesson, the same minute, on the web, an iPhone and an Android phone
  ["listen", 1.2], // into the Android phone: «صوتيات», the screen off, the lock screen still playing it
  ["share", 1.3], // قص الصوت: his answer cut, «تنزيل الاختيار», the share sheet
  ["ask", 1.2],
  ["close", 0.8],
];
const END_HOLD = 3.2;

/** How long a question takes to type (keyTimes from 0). */
const typing = (query: string) => {
  const keys = keyTimes(times({ typeStart: 0 }), rand, query);
  return keys[keys.length - 1];
};
/** A film's plan: a longer question gets the time it takes to type before the results land; a personal film holds
 *  his numbers a little longer and says «وهذه صفحتكم فيه…» between the ask and the close, over his page. */
export const planFor = (spec: MSpec): Plan => {
  const extra = Math.max(0, typing(spec.query) - typing(GENERIC.query));
  const plan = PLAN.map(([id, gap]): [string, number] => [id, id === "search_2" ? gap + extra : gap]);
  if (spec.speaker) {
    // his second number lands at the end of its line: the wall holds it a little longer before the light
    plan[plan.findIndex(([id]) => id === "what_1")][1] += 0.6;
    plan.splice(plan.findIndex(([id]) => id === "close"), 0, ["page", 0.8]);
  }
  return plan;
};

export const mashayikhTimeline = (spec: MSpec = GENERIC): Timeline => buildTimeline(`mashayikh-${spec.key}`, "ar", spec.vo, planFor(spec), END_HOLD);

/** No pace: the film plays at the narrator's own speed. */
export const sameTime = (tl: Timeline): Warp => ({ pic: (t) => t, out: (p) => p, duration: tl.duration, pace: 1 });

/** A timing table for one of the main film's scenes: only what it reads, the rest undefined (NaN). */
export const times = (t: Partial<Times>): Times => new Proxy(t, { get: (o, k) => (k in o ? o[k as keyof Times] : NaN) }) as Times;

// ── The lesson's search ───────────────────────────────────────────────────────────────────────────────────────
/** The search scene's room: the question, the hit (its row, read along and lifted, laid out `liftWidth` wide so the
 *  whole answer fits the 9:16 frame), its timeline. */
export const roomOf = (spec: MSpec): RoomSpec => ({
  search: `${spec.prefix}search`, query: spec.query, hitAt: spec.lesson.hitLine, duration: spec.lesson.duration, durationLabel: spec.lesson.durationLabel,
  read: "hit", opensLesson: false, liftWidth: spec.liftWidth,
});

export const makeMashayikh = (tl: Timeline, spec: MSpec = GENERIC) => {
  const { S, E, cue } = tl;
  const LESSON = spec.lesson;
  // ── the search: typing begins just after «يكتب», the results, the camera along the hit, the hit lifted on «الموضع»,
  //    the timeline on «تكلمتم»; the room gives way to the lesson's page as «ويشاهدكم» begins
  const typeStart = S("search_1") + 0.25;
  const keys = keyTimes(times({ typeStart }), rand, spec.query);
  const typeEnd = keys[keys.length - 1] + 0.2;
  const results = typeEnd + 0.36;
  const here = cue("search_2", "الموضع");
  const windowFrom = S("search_3") - 0.35;
  const room = times({
    light: S("what_1") - 0.85,
    turnEnd: E("what_3"),
    searchIn: S("search_1") - 0.95,
    typeStart,
    typeEnd,
    enter: typeEnd + 0.22,
    results,
    inside: results + 0.75,
    titles: results + 1.45,
    here,
    minuteN: cue("search_2", "تكلمتم"),
    hour: cue("search_2", "تكلمتم") + 0.7,
    search3End: windowFrom + 0.6, // the camera's last hold (the room has no lesson page of its own)
    sheikhEnd: windowFrom + 0.05, // the room fades from here
  });

  // ── the lesson's window: every beat, from the narration ──────────────────────────────────────────────────
  const sh = S("@sheikh");
  const F1 = S("find_1");
  const F2 = S("find_2");
  const S1 = S("study_1");
  const S2 = S("study_2");
  const SP = S("series");
  const R1 = S("resume_1");
  const tap = cue("find_2", "موضع") + 0.05;
  const lesson = {
    from: windowFrom,
    sheikh: sh,
    sheikhEnd: E("@sheikh"),
    read: S("read"),
    ai: S("ai"),
    // the panel's search: the field clicked, «يفقهه» typed as «ويبحث فيه» is said; the 2:27 line tapped on «موضع»
    X: { cursorIn: F1 - 1.15, focus: F1 - 0.45, typeFrom: F1 - 0.3, typeTo: F1 + 0.3, results: F1 + 0.45, tap, jump: tap + 0.05, back: tap + 0.15 },
    // the note: the line's menu, «إضافة ملاحظة», the dialog, typed, saved, its tab
    A: {
      cursorIn: S1 - 1.6, trig: S1 - 1.0, menu: S1 - 0.93, item: S1 - 0.5, menuClose: S1 - 0.42, modal: S1 - 0.36,
      typeFrom: S1 + 0.0, typeTo: S1 + 1.75, save: S1 + 2.05, modalClose: S1 + 2.15, notesClick: S1 + 2.7, notes: S1 + 2.77,
    },
    // the bookmark: back to the transcript, the menu, «إضافة إشارة مرجعية», its tab
    B: {
      backClick: S2 - 1.55, back: S2 - 1.48, trig: S2 - 0.95, menu: S2 - 0.88, item: S2 - 0.4, menuClose: S2 - 0.3,
      marksClick: S2 + 0.75, marks: S2 + 0.82,
    },
    // the series: its tab, the list moving on from this lesson to the next
    P: { click: SP - 0.6, open: SP - 0.53, scrollFrom: cue("series", "فيتابع") - 0.2, scrollTo: E("series") - 0.2 },
    // مساحتي: its link in the side menu after the series, «متابعة» as «من حيث توقّف» is said, the lesson again
    C: { navClick: R1 - 0.75, nav: R1 - 0.68, click: cue("resume_1", "توقف") + 0.05, back: cue("resume_1", "توقف") + 0.23 },
    to: S("resume_2") - 0.2,
  };

  /** Where the lesson is (its hosted-audio time, as the transcript counts it) at film time t: playing on toward his
   *  answer, from 2:27 after the tap, held while مساحتي is shown, then on through the devices and the phone. */
  const clock = (t: number) => {
    const L = lesson;
    const left = LESSON.noteLine + (L.C.nav - L.X.jump);
    if (t < L.X.jump) return LESSON.voiceFrom + (t - sh);
    if (t < L.C.nav) return LESSON.noteLine + (t - L.X.jump);
    if (t < L.C.back) return left;
    return left + (t - L.C.back);
  };

  // ── the devices, then the Android phone alone ─────────────────────────────────────────────────────────
  const L2 = S("listen");
  const SH = S("share");
  const phone = {
    from: S("resume_2") - 0.5,
    web: cue("resume_2", "الويب"),
    iphone: cue("resume_2", "آيفون"),
    android: cue("resume_2", "أندرويد"),
    solo: E("resume_2") + 0.15, // the browser and the iPhone leave, the Android phone comes forward
    audio: L2 + 0.35, // «صوتيات» tapped as «ويستمع» is said
    off: cue("listen", "أغلق") - 0.1, // the screen off
    lock: cue("listen", "أغلق") + 0.55, // the lock screen, still playing it
    clip: SH - 0.55, // unlocked: قص الصوت, his answer set (3:59 to 4:08)
    download: cue("share", "قصها") + 0.1,
    sheet: cue("share", "وأرسلها") - 0.15,
    to: S("ask") - 0.45,
  };

  // the numbers land on their words: the generic film's speakers and media; a personal film's own (spec.speaker)
  const counts = spec.speaker ? spec.speaker.numbers.map((n) => cue("numbers", n.cue)) : [cue("numbers", "مئتي"), cue("numbers", "مليون")];
  const page = spec.speaker ? { from: S("page") - 0.6, to: S("close") - 0.5 } : null;

  return {
    tl,
    spec,
    roomSpec: roomOf(spec),
    // the wall from the first frame; the light and the mark later (Room)
    backdrop: times({ light: 0.05 }),
    room,
    wall: { from: 0, to: S("what_1") - 1.0, greeting: S("open"), numbers: S("numbers"), counts },
    lesson,
    clock,
    phone,
    ask: { from: S("ask") - 0.6, to: (page ? page.from : S("close")) - (page ? 0.1 : 0.5) },
    page,
    end: times({ cta: S("close") - 0.1, download: S("close") + 0.55, account: S("close") + 1.2 }),
  };
};
export type Mashayikh = ReturnType<typeof makeMashayikh>;
