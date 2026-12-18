import React from "react";
import { AbsoluteFill } from "remotion";
import lessons from "../../data/lessons.json";
import { DISPLAY, KITAB, LATIN, UI } from "../../lib/fonts";
import { clamp, ease, lerp, rand, ramp, soft, useStage } from "../../lib/motion";
import { SpokenWords } from "../../parts/Kinetic";
import { Waveform } from "../../parts/Waveform";
import { C } from "../../theme";
import { useFilm } from "../context";
import type { Times } from "../times";

// Night, front-on and in order. The question at the top; on the right, a list of real hour-long lessons, read like a
// wheel (the centre row sharp, the others receding); on the left, in the lantern light, the note someone kept: what
// stayed with them, and everything they no longer know. Two gestures, each on its own words:
// «في أيّ درس؟» — the list is flicked: lesson after lesson ticks past the line and it settles on one;
// «وفي أيّ دقيقة؟» — that lesson's playhead scrubs back and forth, faster and faster, under a running timecode.
// Then everything stops.

const ROW_H = 128;
const LANDING = 12; // rows travelled by the flick: few enough to read the titles as they slow down
const DRIFT = 0.2; // rows per second before the flick
// every row is a different speaker's lesson (src/data/lessons.json); the flick lands on whichever row it reaches
// (row 14 in Arabic: شرح الأربعين النووية, a plausible place to look, and not the one)
const lessonAt = (i: number) => lessons[((i % lessons.length) + lessons.length) % lessons.length];

const fmt = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = Math.floor(s % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}` : `${m}:${String(ss).padStart(2, "0")}`;
};

/** A flicked list: a fast start (the finger), then a long, even deceleration onto a whole row. */
const flickEase = (k: number) => {
  const a = 0.12; // the finger's push
  if (k <= 0) return 0;
  if (k >= 1) return 1;
  // velocity rises linearly over `a`, then decays as (1-x)^2.4: integrate, normalised so f(1) = 1
  const peak = 1;
  const push = (x: number) => (peak * x * x) / (2 * a);
  const pushEnd = push(a);
  const coast = (x: number) => {
    const y = (x - a) / (1 - a);
    return pushEnd + (peak * (1 - a) * (1 - Math.pow(1 - y, 3.4))) / 3.4;
  };
  const total = coast(1);
  return (k < a ? push(k) : coast(k)) / total;
};

/** Everything the night does, from time alone: shared by the picture and the sound. */
export const nightMotion = (T: Times) => {
  const flickFrom = T.lesson - 0.28;
  const flickTo = T.minute - 0.12;
  const target = Math.ceil(DRIFT * flickFrom + LANDING); // a whole row, so the lesson lands exactly on the centre line
  const pos = (t: number) => {
    const drift = DRIFT * Math.min(t, flickFrom);
    return drift + (target - DRIFT * flickFrom) * flickEase((t - flickFrom) / (flickTo - flickFrom));
  };
  // the playhead: still, then sweeping back and forth with a rising frequency until the stop
  const scrubFrom = T.minute - 0.02;
  const f0 = 0.9;
  const acc = 3.4;
  const cycles = (t: number) => {
    const x = Math.max(0, t - scrubFrom);
    return f0 * x + 0.5 * acc * x * x;
  };
  const scrub = (t: number) => {
    const amp = 0.3 * ease.out(ramp(t, scrubFrom, 0.3, ease.linear));
    return 0.42 + amp * Math.sin(2 * Math.PI * cycles(t));
  };
  // when a row crosses the line (the list's ticks) and when the playhead turns (the scrub's ticks)
  const rowTicks: number[] = [];
  for (let t = flickFrom, last = Math.floor(pos(flickFrom)); t < flickTo + 0.05; t += 1 / 240) {
    const r = Math.floor(pos(t) + 0.5);
    if (r !== last) rowTicks.push(t);
    last = r;
  }
  const turns: number[] = [];
  for (let k = 0; k < 20; k++) {
    const c = 0.25 + k / 2;
    const x = (-f0 + Math.sqrt(f0 * f0 + 2 * acc * c)) / acc;
    if (scrubFrom + x < T.stop - 0.02) turns.push(scrubFrom + x);
  }
  // the note: what stayed, then the four questions at an even pace, the last two as they are asked aloud
  const q3 = T.lesson - 0.12;
  const q4 = T.minute - 0.1;
  const noteAt = [T.stayed + 0.05, q3 - 2 * (q4 - q3), q3 - (q4 - q3), q3, q4];
  return { flickFrom, flickTo, target, pos, scrubFrom, scrub, rowTicks, turns, noteAt };
};

/** The note someone kept: what stayed, then only questions, each written as it is asked. In the English film it is
 *  written in English, left to right, in the display serif, on a wider card (the title needs it). */
export const NOTE_W = { ar: 540, en: 620 }; // the card's width less its padding (50 each side)
const NOTE_TEXT = {
  ar: ["بِرّ الوالدين بعد موتهما", "— أيّ شيخ؟", "— أيّ سلسلة؟", "— أيّ درس؟", "— أيّ دقيقة؟"],
  en: ["Honouring parents after death", "— Which sheikh?", "— Which series?", "— Which lesson?", "— What minute?"],
};
// Each language's sizes and where its baselines fall, so the rules (one every 62) sit just under them. A line's
// baseline is half its leading plus the font's ascent into the 62 line; a rule belongs 3 below the first baseline
// (40 padding in), and the pattern draws its rule at 61.5 of each 62, hence `rules` = that point − 61.5 (mod 62).
//   Kitab at 40 (hhea ascent 1.011, descent 0.677 em): baseline 37.7, rule at 80.7 ≡ 18.7, offset 19.2; its title at
//   48 sits 1.35 lower in the same line and is raised onto its rule.
//   Thmanyah Serif Display (ascent 1.0, descent 0.25): at 31 the baseline is 31 + 0.375 × 31 = 42.6, rule at 85.6 ≡
//   23.6, offset 24.1; its title at 34 sits 1.1 lower.
const NOTE_TYPE = {
  ar: { font: KITAB, head: 48, line: 40, raise: 1.35, rules: 19.2 },
  en: { font: DISPLAY, head: 34, line: 31, raise: 1.1, rules: 24.1 },
};
export const Note: React.FC<{ t: number; T: Times; u: number; rtl: boolean }> = ({ t, T, u, rtl }) => {
  const at = nightMotion(T).noteAt;
  const lang = rtl ? "ar" : "en";
  const type = NOTE_TYPE[lang];
  const texts = NOTE_TEXT[lang];
  const lines = [
    { at: at[0], len: 0.7, text: texts[0], head: true },
    { at: at[1], len: 0.45, text: texts[1] },
    { at: at[2], len: 0.45, text: texts[2] },
    { at: at[3], len: 0.45, text: texts[3], asked: [at[3], at[4] - 0.05] },
    { at: at[4], len: 0.45, text: texts[4], asked: [at[4], T.stop] },
  ];
  // each line is written from where its language starts
  const write = (k: number): React.CSSProperties => {
    const p = k * 120 - 10;
    const m = `linear-gradient(to ${rtl ? "left" : "right"}, #000 ${p}%, transparent ${p + 10}%)`;
    return { WebkitMaskImage: m, maskImage: m };
  };
  return (
    <div
      dir={rtl ? "rtl" : "ltr"}
      style={{
        width: NOTE_W[lang] * u, padding: `${40 * u}px ${50 * u}px ${44 * u}px`, borderRadius: 10 * u, fontFamily: type.font, color: "#1d3a36",
        background: "#fbf6ea", boxShadow: `0 ${40 * u}px ${80 * u}px rgba(0,0,0,0.55)`,
        backgroundImage: `repeating-linear-gradient(180deg, rgba(0,82,83,0) 0px, rgba(0,82,83,0) ${61 * u}px, rgba(0,82,83,0.12) ${62 * u}px)`,
        backgroundPosition: `0 ${type.rules * u}px`,
      }}
    >
      {lines.map((l, i) => {
        const k = ease.out(ramp(t, l.at, l.len, ease.linear));
        const asking = l.asked ? ramp(t, l.asked[0], 0.25) * (1 - ramp(t, l.asked[1], 0.3)) : 0;
        return (
          <div
            key={i}
            style={{
              fontSize: (l.head ? type.head : type.line) * u, lineHeight: `${62 * u}px`, whiteSpace: "nowrap", ...write(k),
              // the title, larger, sits lower in the same line: raised onto its rule
              ...(l.head ? { position: "relative" as const, top: -type.raise * u } : {}),
              color: l.head ? "#1d3a36" : `rgb(${lerp(54, 180, asking)}, ${lerp(90, 83, asking)}, ${lerp(85, 42, asking)})`,
            }}
          >
            {!rtl && l.text.startsWith("— ") ? (
              // in the English note the dash is drawn: the display serif's em dash came out on the baseline, like a rule
              // under the words; this one sits at the middle of the x-height
              <>
                <span style={{ display: "inline-block", width: "0.62em", height: 1.5 * u, background: "currentColor", verticalAlign: "0.27em", marginRight: "0.32em", borderRadius: u }} />
                {l.text.slice(2)}
              </>
            ) : (
              l.text
            )}
          </div>
        );
      })}
    </div>
  );
};

const Row: React.FC<{ lesson: (typeof lessons)[number]; w: number; u: number; seed: number; bright: number; played: number; rtl: boolean }> = ({ lesson, w, u, seed, bright, played, rtl }) => (
  <div style={{ width: w }}>
    <div dir="rtl" style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 28 * u, marginBottom: 12 * u, whiteSpace: "nowrap" }}>
      <span style={{ fontFamily: UI, fontWeight: 500, fontSize: 30 * u, color: `rgba(255,255,255,${lerp(0.78, 0.98, bright)})`, overflow: "hidden", textOverflow: "ellipsis" }}>{lesson.title}</span>
      <span style={{ display: "flex", alignItems: "baseline", gap: 18 * u, flexShrink: 0 }}>
        <span style={{ fontFamily: UI, fontSize: 22 * u, color: `rgba(255,255,255,${lerp(0.5, 0.75, bright)})` }}>{lesson.speaker}</span>
        <span style={{ fontFamily: LATIN, fontWeight: 500, fontSize: 23 * u, color: `rgba(71,214,207,${lerp(0.7, 1, bright)})` }}>{lesson.duration_label}</span>
      </span>
    </div>
    <Waveform w={w} h={56 * u} bars={170} seed={seed} played={played} rtl={rtl} color={`rgba(71,214,207,${lerp(0.42, 0.5, bright)})`} playedColor="rgba(71,214,207,0.95)" />
  </div>
);

export const Night: React.FC = () => {
  const { t } = useStage();
  const { T, W, H, u, P, shape, tl, text, rtl } = useFilm();
  if (t >= T.stop) return null; // the hard stop: silence and black until the light

  const m = nightMotion(T);
  const pos = m.pos(t);
  // speed in rows per second, for the motion blur (sampled, so it matches the curve exactly)
  const speed = Math.abs(m.pos(t + 1 / 120) - m.pos(t - 1 / 120)) * 60;
  const landed = ramp(t, m.flickTo - 0.06, 0.35);
  const p = t < m.scrubFrom ? 0.42 : m.scrub(t);
  const scrubbing = ramp(t, m.scrubFrom, 0.25);
  const grow = ease.inOut(ramp(t, m.flickTo - 0.05, 0.5, ease.linear)); // the landed lesson comes forward
  const shake = Math.sin(t * 61) * 1.6 * ramp(t, T.stop - 0.4, 0.4, ease.linear);
  const intro = ramp(t, 0, 1.0);
  const noteIn = ramp(t, T.stayed - 0.45, 1.0);

  // layout: the list on the right (where Arabic begins), the note on the left; stacked in portrait
  // landscape: the note keeps the left third, the list the rest, with clear air between them
  const listW = (P ? 900 : 880) * u;
  const listCx = P ? W / 2 : rtl ? W - 120 * u - listW / 2 : 120 * u + listW / 2;
  // portrait: the words at the top, the note a clear gap below them, then the list's reading line. 4:5 has the least
  // height: smaller words, a smaller note, the reading line lower. Each line's size and how many lines it takes there
  // (English runs longer: its first line takes three); the note clears the taller of the two.
  const tight = shape === "4x5";
  const headTop = (tight ? 110 : P ? 150 : 92) * u;
  // [size, lines] of the first and the second line; Arabic 4:5 keeps 70 for the first (smaller, it broke after «فبقيت»)
  // English's second line breaks after its first question in portrait («…was it? / And at what minute?») and is on one
  // line in 16:9, as the Arabic is (on two it ran into the note)
  const [h1, h2]: [number, number][] = !P ? [[64, 2], [rtl ? 96 : 70, rtl ? 2 : 1]] : rtl ? [[70, 2], [tight ? 80 : 90, 2]] : tight ? [[58, 3], [70, 2]] : [[64, 3], [70, 2]];
  const size1 = h1[0] * u;
  const size2 = h2[0] * u;
  const headH = Math.max(h1[0] * h1[1], h2[0] * h2[1]) * 1.35 * u;
  const noteScale = tight ? 0.82 : 1;
  const NOTE_H = 394 * u; // five lines of 62 and the padding (Note)
  const noteTop = headTop + headH + (tight ? 44 : 50) * u - ((1 - noteScale) * NOTE_H) / 2; // it scales about its centre
  const focusY = tight ? H * 0.7 : P ? H * 0.64 : H * 0.6;
  const rows: React.ReactNode[] = [];
  const first = Math.floor(pos) - 4;
  for (let i = first; i <= first + 9; i++) {
    const d = i - pos;
    const isFocus = m.target === i;
    const lesson = lessonAt(i);
    const k = Math.abs(d);
    const bright = isFocus ? landed : clamp(1 - k * 1.6) * 0.6; // the row on the line is read as it passes
    rows.push(
      <div
        key={i}
        style={{
          position: "absolute", left: listCx - listW / 2, top: focusY + d * ROW_H * u - 50 * u, width: listW,
          opacity: intro * clamp(1 - k * 0.22) * (isFocus ? 1 : lerp(1, 0.4, landed)),
          transform: `scale(${(1 - Math.min(k, 3) * 0.045) * (isFocus ? lerp(1, 1.08, grow) : 1)})`,
          filter: `blur(${(k * 0.9 + Math.min(2.6, speed * 0.16)).toFixed(2)}px)`,
        }}
      >
        <Row lesson={lesson} w={listW} u={u} seed={i + 40} bright={bright} played={isFocus ? p * landed : 0} rtl={rtl} />
        {isFocus && landed > 0 && (
          <>
            <div style={{ position: "absolute", left: listW * (rtl ? 1 - p : p) - 2 * u, top: 40 * u, width: 4 * u, height: 76 * u, borderRadius: 2 * u, background: "#fff", opacity: landed, boxShadow: `0 0 ${22 * u}px rgba(71,214,207,1)` }} />
            <div
              style={{
                position: "absolute", left: listW * (rtl ? 1 - p : p) - 100 * u, top: -66 * u, width: 200 * u, textAlign: "center", fontFamily: LATIN, fontWeight: 700,
                fontSize: lerp(30, 42, scrubbing) * u, color: "#fff", opacity: landed * scrubbing, textShadow: "0 0 24px rgba(71,214,207,0.6)", fontVariantNumeric: "tabular-nums",
              }}
            >
              {fmt(p * lessonAt(m.target).duration)}
            </div>
          </>
        )}
      </div>,
    );
  }

  return (
    <AbsoluteFill style={{ background: "#030807", transform: `translate(${shake}px, ${shake * 0.4}px)` }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 58% 56%, #12302b 0%, #081614 50%, #030807 100%)", opacity: intro }} />
      {/* the list fades out toward its top and bottom edges; a hairline marks the reading line */}
      <AbsoluteFill style={{ WebkitMaskImage: "linear-gradient(180deg, transparent 18%, #000 38%, #000 82%, transparent 98%)", maskImage: "linear-gradient(180deg, transparent 18%, #000 38%, #000 82%, transparent 98%)" }}>
        {rows}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 16% 72%, rgba(243,181,98,0.16) 0%, rgba(243,181,98,0) 42%)", opacity: intro }} />
      {Array.from({ length: 50 }, (_, i) => {
        const s = 1.4 + rand(i * 3.1) * 4;
        const x = (rand(i * 7.7) * W + t * (8 + rand(i) * 14)) % W;
        const y = (rand(i * 5.3) * H - t * (4 + rand(i * 2) * 8) + H) % H;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: "#ffe2b0", opacity: (0.08 + rand(i * 1.9) * 0.3) * intro, filter: `blur(${rand(i * 2.7) * 2.2}px)` }} />;
      })}
      <div
        style={{
          position: "absolute", ...(P ? { left: (W - (NOTE_W[rtl ? "ar" : "en"] + 100) * u) / 2, top: noteTop } : { [rtl ? "left" : "right"]: 110 * u, top: 290 * u }),
          opacity: soft(noteIn * 1.8),
          transform: `translateY(${(1 - noteIn) * 220 * u}px) rotate(${-3 - (1 - noteIn) * 4 + Math.sin(t * 0.7) * 0.35}deg) scale(${lerp(0.96, 1, noteIn) * noteScale})`,
        }}
      >
        <Note t={t} T={T} u={u} rtl={rtl} />
      </div>
      {text && (
        <div style={{ position: "absolute", left: W * 0.07, right: W * 0.07, top: headTop, fontFamily: DISPLAY, color: "#fff", textShadow: "0 6px 40px rgba(0,0,0,0.6)", lineHeight: 1.35 }}>
          {t < T.hook2 - 0.1 ? (
            <div style={{ fontSize: size1, opacity: 1 - ramp(t, T.hook2 - 0.45, 0.35) }}>
              <SpokenWords words={tl.words("hook1")} t={t} rtl={rtl} balance={!rtl} />
            </div>
          ) : (
            <div style={{ fontSize: size2 }}>
              <SpokenWords words={tl.words("hook2")} t={t} rtl={rtl} balance={!rtl} breakAfter={P ? 4 : undefined} accent={(i) => (i >= (rtl ? 4 : 5) ? C.accentDark : undefined)} />
            </div>
          )}
        </div>
      )}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" }} />
    </AbsoluteFill>
  );
};
