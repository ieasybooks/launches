import { rand } from "../lib/motion";
import { useFilm } from "./context";
import { nightMotion } from "./scenes/Night";
import { studyBeats } from "./scenes/Study";
import { keyTimes } from "./times";

// Non-musical sound design: air, paper, ink, wood, keys and a quiet room. No bells, chimes or tones.
export type Sfx = { t: number; name: string; vol: number; fadeIn?: number; fadeOut?: number; loop?: boolean };
export const SFX_LEN: Record<string, number> = {
  flick: 0.5, swipe: 0.8, tap: 0.5, breath: 1.5, room: 22, cards: 2.5, card: 0.5, tick: 0.5, wind: 3, paper: 0.6, whoosh: 1.6, thud: 0.8, zip: 0.6, rush: 1.5,
  key1: 0.5, key2: 0.5, key3: 0.5, enter: 0.5, trackpad: 0.5, page: 0.6, lift: 1.0, night: 10, "night-soft": 10, pen: 1.6, strike: 0.6,
};

export const useSoundEvents = (): Sfx[] => {
  const { T, tl } = useFilm();
  const ev: Sfx[] = [];
  const add = (t: number, name: string, vol: number) => ev.push({ t, name, vol });

  // Night: still air; the note written line by line; the list flicked (a tick per lesson, slowing, then it settles);
  // the playhead scrubbing (a tick at every turn, faster and faster); then nothing at all.
  // the night's air is barely there: band-limited, ~13 dB under the last cut, rising out of silence (no wind)
  ev.push({ t: 0, name: "night-soft", vol: 0.065, fadeIn: 1.6, fadeOut: T.stop, loop: true });
  add(T.stayed - 0.35, "paper", 0.28);
  const night = nightMotion(T);
  add(night.noteAt[0], "pen", 0.2);
  night.noteAt.slice(1).forEach((x) => add(x, "pen", 0.14));
  add(night.flickFrom - 0.02, "flick", 0.16);
  night.rowTicks.forEach((x, i) => add(x, "tick", 0.05 + 0.03 * rand(i * 4.1)));
  add(night.flickTo - 0.04, "card", 0.14);
  night.turns.forEach((x, i, all) => add(x, "tick", 0.08 + (0.08 * i) / Math.max(1, all.length - 1)));

  // Light through the lattice; the mark lands; a quiet room from here on.
  add(T.light - 0.05, "whoosh", 0.09);
  add(T.light + 0.25, "breath", 0.3);
  add(T.name - 0.04, "thud", 0.36);
  ev.push({ t: T.light + 0.3, name: "room", vol: 0.13, fadeOut: tl.duration - T.light - 0.3, loop: true });

  // The search: the page comes down, every key, Enter, results, the hit pulled out, the timeline, the page,
  // the scroll landing, the line lifted.
  add(T.searchIn + 0.1, "whoosh", 0.05);
  keyTimes(T, rand).forEach((k, i) => add(k, `key${1 + (Math.floor(rand(i * 5.7) * 3) % 3)}`, 0.2 + 0.08 * rand(i * 2.3)));
  add(T.enter, "enter", 0.28);
  add(T.results + 0.02, "cards", 0.14);
  add(T.here - 0.05, "lift", 0.4);
  add(T.minuteN - 0.3, "card", 0.18);
  add(T.minuteN + 0.75, "tick", 0.16);
  add(T.toMedia + 0.1, "whoosh", 0.06);
  add(T.toMedia + 0.45, "card", 0.12);
  add(T.lineLift, "lift", 0.38);

  // From the sheikh to every speaker; the numbers land.
  add(T.sheikhEnd + 0.1, "cards", 0.26);
  [T.speakers, T.million, T.hours].forEach((x) => add(x - 0.08, "card", 0.24));
  // Studying, all on the lesson's page: «ابدأ الدراسة» and the switch, every click, the dialog opening and closing, the note and the notebook typed,
  // the tab changes, مساحتي coming into the window and the lesson coming back.
  const b = studyBeats(T);
  add(b.from + 0.1, "whoosh", 0.05); // the lesson's page rises, playing
  [b.W.entry, b.A.line, b.A.item, b.A.save, b.A.notesClick, b.N.tabClick, b.N.focus, b.B.backClick, b.B.line, b.B.item, b.B.marksClick, b.C.navClick, b.C.click].forEach((x) => add(x - 0.01, "trackpad", 0.36));
  add(b.W.morph + 0.05, "page", 0.1); // the page turns into studying
  add(b.A.modal, "lift", 0.18);
  const typing = (from: number, to: number, seed: number) => {
    for (let k = from, i = 0; k < to; k += 0.075 + 0.03 * rand(seed + i * 1.7), i++) {
      add(k, `key${1 + (Math.floor(rand(seed + i * 3.3) * 3) % 3)}`, 0.11 + 0.05 * rand(seed + i * 2.9));
    }
  };
  typing(b.A.typeFrom, b.A.typeTo, 0);
  typing(b.N.typeFrom, b.N.typeTo, 50);
  add(b.A.modalClose + 0.05, "paper", 0.14);
  [b.A.notes, b.N.tab, b.B.back, b.B.marks].forEach((x) => add(x, "page", 0.1));
  add(b.N.saved, "tick", 0.1);
  [b.C.nav, b.C.back].forEach((x) => add(x + 0.02, "page", 0.12));
  // The same lesson on every device; free; the end card.
  [T.web, T.iphone, T.android].forEach((x) => add(x - 0.35, "card", 0.2));
  add(T.free - 0.05, "thud", 0.38);
  add(T.ads - 0.05, "thud", 0.34);
  add(T.cta - 0.35, "breath", 0.32);
  [0, 1, 2].forEach((i) => add(T.download - 0.15 + i * 0.14, "card", 0.18));
  return ev.sort((a, b) => a.t - b.t);
};
