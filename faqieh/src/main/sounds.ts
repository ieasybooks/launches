import { rand } from "../lib/motion";
import { useMain } from "./context";
import { keyTimes } from "./scenes/Search";

// Non-musical sound design: air, paper, wood, keys and a quiet room. No bells, chimes or tones.
export type Sfx = { t: number; name: string; vol: number; fadeOut?: number; loop?: boolean };
export const SFX_LEN: Record<string, number> = {
  flick: 0.5, swipe: 0.8, tap: 0.5, breath: 1.5, room: 22, cards: 2.5, card: 0.5, tick: 0.5, wind: 3, paper: 0.6, whoosh: 1.6, thud: 0.8, zip: 0.6, rush: 1.5,
  key1: 0.5, key2: 0.5, key3: 0.5, enter: 0.5, trackpad: 0.5, page: 0.6, lift: 1.0, night: 10,
};

export const useSoundEvents = (): Sfx[] => {
  const { T, W, tl } = useMain();
  const ev: Sfx[] = [];
  const add = (t: number, name: string, vol: number) => ev.push({ t, name, vol });

  // Night: wind under the lesson, cards flicking past faster and faster, the playhead's jumps; then nothing.
  ev.push({ t: 0, name: "night", vol: 0.55, fadeOut: T.stop, loop: true });
  ev.push({ t: 0.1, name: "wind", vol: 0.12, fadeOut: T.stop - 0.1 });
  let spawn = T.lesson - 0.45;
  let gap = 0.3;
  for (let n = 0; spawn < T.stop && n < 60; n++) {
    if (n % 2 === 0) add(spawn, "flick", 0.05 + 0.08 * Math.min(1, (spawn - T.lesson) / 2));
    spawn += gap;
    gap = Math.max(0.09, gap * 0.88);
  }
  let jump = T.minute - 0.1;
  let jg = 0.24;
  for (let i = 0; jump < T.stop && i < 40; i++) {
    jump += jg;
    if (jump < T.stop) add(jump, "tick", 0.07 + 0.04 * rand(i));
    jg = Math.max(0.085, jg * 0.86);
  }

  // Light, the mark lands, a quiet room from here on.
  add(T.turn - 0.12, "whoosh", 0.08);
  add(T.turn - 0.02, "thud", 0.42);
  add(T.name + 0.05, "breath", 0.3);
  ev.push({ t: T.turn + 0.4, name: "room", vol: 0.14, fadeOut: tl.duration - T.turn - 0.4, loop: true });

  // The search: the laptop, every key, Enter, the results, the hit, the click, the page, the lifted line.
  add(T.laptop + 0.05, "swipe", 0.12);
  keyTimes(T).forEach((k, i) => add(k, `key${1 + (Math.floor(rand(i * 5.7) * 3) % 3)}`, 0.2 + 0.08 * rand(i * 2.3)));
  add(T.enter, "enter", 0.28);
  add(T.results, "zip", 0.08);
  add(T.results + 0.08, "cards", 0.12);
  add(T.here, "card", 0.2);
  add(T.click - 0.01, "trackpad", 0.42);
  add(T.click + 0.08, "page", 0.12);
  add(T.search3End - 0.75, "whoosh", 0.05);
  add(T.sheikh - 0.55, "lift", 0.42);

  // From one sheikh to all of them; the numbers land.
  add(T.sheikhEnd + 0.05, "cards", 0.26);
  [T.speakers, T.million, T.hours].forEach((x) => add(x - 0.08, "card", 0.24));

  // Study, devices, free, the end card.
  add(T.note - 0.3, "paper", 0.32);
  add(T.save - 0.25, "paper", 0.26);
  add(T.resume - 0.3, "card", 0.22);
  [T.web, T.iphone, T.android].forEach((x) => add(x - 0.3, "card", 0.2));
  add(T.free - 0.05, "thud", 0.4);
  add(T.ads - 0.05, "thud", 0.36);
  add(W.outro[0] + 0.02, "breath", 0.34);
  [0, 1, 2].forEach((i) => add(T.download - 0.15 + i * 0.14, "card", 0.18));
  return ev.sort((a, b) => a.t - b.t);
};
