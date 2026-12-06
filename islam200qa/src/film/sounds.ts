import { RECS } from "../lib/timeline";
import { useFilm } from "./context";

// Non-musical sound design (the Shawared film's effects: taps, paper, cards, air, a page, a quiet room and the
// night). The only voice besides the narrator is the sheikh's, from lesson 1's own recording.
export type Sfx = { t: number; name: string; vol: number; fadeOut?: number; loop?: boolean; file?: string; from?: number; dur?: number; fadeIn?: number; tail?: number };
export const SFX_LEN: Record<string, number> = {
  tap: 0.5, swipe: 0.8, paper: 0.6, breath: 1.5, thud: 0.8, whoosh: 1.6, card: 0.5, page: 1.2, air: 22, night: 22,
};
/** The file a sound event plays, relative to public/. */
export const sfxFile = (e: Sfx) => e.file ?? `audio/sfx/${e.name}.wav`;

export const useSoundEvents = (): Sfx[] => {
  const { T, tl } = useFilm();
  const ev: Sfx[] = [];
  const add = (t: number, name: string, vol: number) => ev.push({ t, name, vol });
  // a quiet room under the day, the night air under the night
  ev.push({ t: 0, name: "air", vol: 0.14, fadeOut: T.nightWord, loop: true });
  ev.push({ t: T.nightWord - 0.9, name: "night", vol: 0.18, fadeOut: tl.duration - T.nightWord + 0.9, loop: true });
  // the sheikh
  const r = tl.recs.sheikh;
  const cut = RECS.sheikh;
  ev.push({ t: r.start, name: "rec-sheikh", vol: 1, file: cut.file, from: r.from, dur: r.to - r.from, fadeIn: cut.fadeIn, tail: cut.tail });

  // 2022
  add(0.05, "paper", 0.3);
  add(T.year - 0.05, "card", 0.26);
  add(T.name - 0.45, "whoosh", 0.16);
  add(T.bookTitle - 0.1, "card", 0.22);
  add(T.sheikh - 0.25, "swipe", 0.16);
  add(T.installs - 0.1, "card", 0.22);
  // the post, and what came after
  add(T.post - 0.8, "whoosh", 0.16);
  add(T.post + 0.55, "swipe", 0.14);
  add(T.always - 0.08, "paper", 0.2);
  add(T.firstStep - 0.12, "card", 0.26);
  for (let i = 1; i <= 9; i++) add(T.followed - 0.32 + (i * Math.max(1.4, T.many + 0.25 - T.followed)) / 9, "card", 0.13);
  add(T.back - 0.25, "whoosh", 0.18);
  // the change
  add(T.question - 0.05, "card", 0.18);
  add(T.answer - 0.05, "card", 0.18);
  add(T.around - 0.05, "swipe", 0.2);
  add(T.video - 0.1, "whoosh", 0.16);
  add(T.play - 0.03, "tap", 0.5);
  add(T.text - 0.05, "page", 0.3);
  add(T.nightWord - 0.35, "breath", 0.42);
  // the tour
  add(T.download + 0.02, "tap", 0.5);
  add(T.save - 0.01, "tap", 0.5);
  add(T.search - 0.3, "swipe", 0.2);
  add(T.resume - 0.2, "tap", 0.35);
  add(T.stopped + 0.02, "tap", 0.45);
  // free, and the end card
  [T.freeWord, T.ads, T.account].forEach((x) => add(x - 0.12, "card", 0.3));
  add(T.cta - 0.4, "whoosh", 0.16);
  add(T.cta - 0.2, "thud", 0.34);
  [T.appstore, T.play2, T.gallery].forEach((x) => add(x - 0.12, "card", 0.32));
  return ev.sort((a, b) => a.t - b.t);
};
