import React from "react";
import { AbsoluteFill, Html5Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { loadFonts } from "../lib/fonts";
import { rand } from "../lib/motion";
import type { Timeline } from "../lib/timeline";
import { type FilmProps, type FilmValue, FilmValueProvider } from "../v2/context";
import { Backdrop } from "../v2/scenes/Backdrop";
import { End } from "../v2/scenes/Finale";
import { Room } from "../v2/scenes/Room";
import { type Sfx, SFX_LEN } from "../v2/sounds";
import { keyTimes } from "../v2/times";
import { type Mashayikh, makeMashayikh, mashayikhTimeline, sameTime, times } from "./plan";
import { AskM, GreetingWall, PageM, PhoneM } from "./scenes";
import { specOf } from "./spec";
import { LessonM } from "./Study";

/** Non-musical sound, as in the main film: a quiet room, keys, clicks, paper and air; taps on the phone. */
const soundEvents = (m: Mashayikh): Sfx[] => {
  const { tl, room: T, lesson: L, phone: P } = m;
  const ev: Sfx[] = [];
  const add = (t: number, name: string, vol: number) => ev.push({ t, name, vol });
  ev.push({ t: 0, name: "room", vol: 0.11, fadeIn: 1.5, fadeOut: tl.duration - 0.2, loop: true });
  add(0.25, "cards", 0.16); // the speakers come up
  if (m.spec.speaker) add(0.4, "breath", 0.2); // his portrait
  m.wall.counts.forEach((c) => add(c - 0.08, "card", 0.2));
  // the light and the mark; the search
  add(T.light - 0.05, "whoosh", 0.08);
  add(T.light + 0.25, "breath", 0.26);
  add(T.searchIn + 0.1, "whoosh", 0.05);
  keyTimes(T, rand, m.spec.query).forEach((k, i) => add(k, `key${1 + (Math.floor(rand(i * 5.7) * 3) % 3)}`, 0.2 + 0.08 * rand(i * 2.3)));
  add(T.enter, "enter", 0.28);
  add(T.results + 0.02, "cards", 0.14);
  add(T.here - 0.05, "lift", 0.4);
  add(T.minuteN - 0.3, "card", 0.18);
  // the lesson's window: every click, the search and the note typed, tabs and pages
  add(L.from + 0.1, "whoosh", 0.06);
  [L.X.focus, L.X.tap, L.A.trig, L.A.item, L.A.save, L.A.notesClick, L.B.backClick, L.B.trig, L.B.item, L.B.marksClick, L.P.click, L.C.navClick, L.C.click].forEach((x) =>
    add(x - 0.01, "trackpad", 0.36),
  );
  const typing = (from: number, to: number, seed: number) => {
    for (let k = from, i = 0; k < to; k += 0.075 + 0.03 * rand(seed + i * 1.7), i++) add(k, `key${1 + (Math.floor(rand(seed + i * 3.3) * 3) % 3)}`, 0.11 + 0.05 * rand(seed + i * 2.9));
  };
  typing(L.X.typeFrom, L.X.typeTo, 20);
  typing(L.A.typeFrom, L.A.typeTo, 0);
  add(L.X.results, "cards", 0.1);
  add(L.A.modal, "lift", 0.18);
  add(L.A.modalClose + 0.05, "paper", 0.14);
  [L.A.notes, L.B.back, L.B.marks, L.P.open].forEach((x) => add(x, "page", 0.1));
  add(L.P.scrollFrom + 0.1, "swipe", 0.08);
  [L.C.nav, L.C.back].forEach((x) => add(x + 0.02, "page", 0.12));
  // the devices; the Android phone alone: «صوتيات», the screen off and on, unlocked, «تنزيل الاختيار», the share sheet
  [P.web, P.iphone, P.android].forEach((x) => add(x - 0.35, "card", 0.2));
  add(P.solo + 0.1, "whoosh", 0.05);
  add(P.audio - 0.01, "tap", 0.3);
  add(P.off - 0.03, "tap", 0.26);
  add(P.lock - 0.15, "tick", 0.12);
  add(P.clip - 0.1, "swipe", 0.12);
  add(P.download - 0.01, "tap", 0.3);
  add(P.sheet, "swipe", 0.1);
  // the mark again; his page; the end card
  add(m.ask.from + 0.1, "breath", 0.22);
  if (m.page) add(m.page.from + 0.05, "whoosh", 0.06);
  add(m.end.cta - 0.35, "breath", 0.28);
  [0, 1, 2].forEach((i) => add(m.end.download - 0.15 + i * 0.14, "card", 0.18));
  return ev.sort((x, y) => x.t - y.t);
};

const AudioM: React.FC<{ m: Mashayikh }> = ({ m }) => {
  const { fps } = useVideoConfig();
  const film = m.spec.film;
  return (
    <>
      {m.tl.order.map((c) => (
        <Sequence key={c.id} from={Math.round(c.start * fps)} durationInFrames={Math.ceil((c.end - c.start + 0.2) * fps)}>
          <Html5Audio src={staticFile(c.id.startsWith("@") ? `audio/inserts/${film}/${c.id.slice(1)}.wav` : `audio/vo/${film}/ar/${c.id}.wav`)} />
        </Sequence>
      ))}
      {soundEvents(m).map((e, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(e.t * fps))} durationInFrames={Math.ceil(((e.fadeOut ?? SFX_LEN[e.name] ?? 1) + 0.1) * fps)}>
          <Html5Audio src={staticFile(`audio/sfx/${e.name}.wav`)} volume={e.fadeIn ? (f) => e.vol * Math.min(1, f / (e.fadeIn! * fps)) : e.vol} loop={e.loop} />
        </Sequence>
      ))}
    </>
  );
};

/** The film for the مشايخ: generic («أصحاب الفضيلة», spec "ar") or one speaker's own (spec "<speaker id>"). */
export const MashayikhFilm: React.FC<FilmProps & { spec?: string }> = ({ spec: key = "ar", ...props }) => {
  loadFonts();
  const { width: W, height: H } = useVideoConfig();
  const spec = specOf(key);
  const tl = mashayikhTimeline(spec);
  const m = makeMashayikh(tl, spec);
  const base: FilmValue = { ...props, tl, T: times({}), warp: sameTime(tl), W, H, u: Math.min(W, H) / 1080, P: H > W * 1.05, rtl: true };
  // the search scene's line under the mark is «منصةٌ مجانية بلا إعلانات» (what_1 without «فقيه»), its second «من مبادرةٍ…»
  const roomTl: Timeline = { ...tl, words: (id: string) => tl.words(id === "turn" ? "what_1" : id) };
  return (
    <FilmValueProvider value={base}>
      <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
        <FilmValueProvider value={{ ...base, T: m.backdrop }}>
          <Backdrop />
        </FilmValueProvider>
        <FilmValueProvider value={{ ...base, T: m.end }}>
          <End />
        </FilmValueProvider>
        <PageM m={m} />
        <AskM m={m} />
        <PhoneM m={m} />
        <LessonM m={m} />
        <FilmValueProvider value={{ ...base, T: m.room, tl: roomTl, room: m.roomSpec }}>
          <Room />
        </FilmValueProvider>
        <GreetingWall m={m} />
        <AudioM m={m} />
      </AbsoluteFill>
    </FilmValueProvider>
  );
};
