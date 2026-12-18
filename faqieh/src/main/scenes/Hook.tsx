import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import lessons from "../../data/lessons.json";
import { DISPLAY, LATIN, UI } from "../../lib/fonts";
import { clamp, ease, lerp, rand, ramp, useStage } from "../../lib/motion";
import { SpokenWords } from "../../parts/Kinetic";
import { C } from "../../theme";
import { useMain } from "../context";

// Night. One lesson an hour long, as a waveform with its playhead; the question of which lesson brings real
// lessons streaming past, the question of which minute sends the playhead hunting; then a hard stop.
const LESSON = 4040; // 1:07:20, the lesson the film later finds
const BARS = 200;

const fmt = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = Math.floor(s % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}` : `${m}:${String(ss).padStart(2, "0")}`;
};

/** The playhead's place in the lesson (0–1) at time t. */
const playhead = (t: number, T: { hook2: number; minute: number; stop: number }) => {
  if (t < T.minute - 0.1) return lerp(0.03, 0.24, ease.inOut(clamp(t / T.minute)));
  // hunting: jumps that come faster and faster
  let at = T.minute - 0.1;
  let gap = 0.24;
  let from = 0.24;
  let to = 0.24;
  let i = 0;
  while (at + gap < t && i < 40) {
    at += gap;
    from = to;
    to = 0.06 + 0.9 * rand(i * 7.3 + 1);
    gap = Math.max(0.085, gap * 0.86);
    i++;
  }
  return lerp(from, to, ease.out(clamp((t - at) / 0.07)));
};

const LessonCard: React.FC<{ l: (typeof lessons)[number]; w: number; u: number }> = ({ l, w, u }) => (
  <div style={{ width: w, borderRadius: 18 * u, overflow: "hidden", background: C.night2, border: `${1.5 * u}px solid rgba(255,255,255,0.08)`, boxShadow: "0 20px 50px rgba(0,0,0,0.45)" }}>
    <div style={{ position: "relative", width: w, height: (w * 9) / 16 }}>
      <Img src={staticFile(l.image)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <div style={{ position: "absolute", bottom: 8 * u, left: 8 * u, padding: `${2 * u}px ${8 * u}px`, borderRadius: 6 * u, background: "rgba(0,0,0,0.72)", color: "#fff", fontFamily: LATIN, fontSize: 15 * u, fontWeight: 500 }}>
        {l.duration_label}
      </div>
    </div>
    <div dir="rtl" style={{ padding: `${10 * u}px ${14 * u}px ${14 * u}px`, color: "rgba(255,255,255,0.86)", fontFamily: UI, fontSize: 18 * u, lineHeight: 1.5, height: 3.1 * 18 * u, overflow: "hidden" }}>
      {l.title}
    </div>
  </div>
);

export const Hook: React.FC = () => {
  const { t } = useStage();
  const { T, L, tl, text } = useMain();
  if (t > T.turn) return null;
  const { W, H, u, rtl } = L;
  const cut = t >= T.stop ? 0 : 1; // the hard stop: everything goes at once

  // the waveform strip
  const stripW = W * (L.P ? 0.86 : 0.78);
  const stripX = (W - stripW) / 2;
  const stripY = L.P ? H * 0.56 : H * 0.6;
  const p = playhead(t, T);
  const headX = rtl ? stripX + stripW * (1 - p) : stripX + stripW * p;
  const hunting = clamp((t - T.minute + 0.1) / 0.2);
  const intro = ramp(t, 0.15, 1.2, ease.inOut);

  // lessons streaming past, faster and faster, from "which lesson"
  const cards: React.ReactNode[] = [];
  if (t > T.lesson - 0.5) {
    let spawn = T.lesson - 0.45;
    let gap = 0.3;
    let n = 0;
    while (spawn < Math.min(t, T.stop) && n < 60) {
      const age = t - spawn;
      const lane = n % 3;
      const depth = [0.78, 1, 0.62][lane];
      const speed = (W * 1.5) / lerp(2.2, 1.0, clamp((spawn - T.lesson) / 2.2));
      const cw = 330 * u * depth;
      const dir = rtl ? 1 : -1; // moving the way the language reads, toward the end of the line
      const x0 = rtl ? -cw - 40 : W + 40;
      const x = x0 + dir * age * speed * depth;
      const laneY = L.P ? [H * 0.72, H * 0.83, H * 0.3][lane] : [H * 0.33, H * 0.73, H * 0.3][lane];
      const lesson = lessons[(n * 7) % lessons.length];
      cards.push(
        <div key={n} style={{ position: "absolute", left: x, top: laneY, opacity: (lane === 2 ? 0.35 : 0.9) * clamp(age / 0.15), filter: lane === 2 ? `blur(${3 * u}px)` : undefined, zIndex: lane === 1 ? 3 : 1 }}>
          <LessonCard l={lesson} w={cw} u={u * depth} />
        </div>,
      );
      spawn += gap;
      gap = Math.max(0.09, gap * 0.88);
      n++;
    }
  }

  const bars = Array.from({ length: BARS }, (_, i) => {
    const phrase = Math.sin(i * 0.11 + 1.3) * 0.5 + 0.5;
    const pause = rand(Math.floor(i / 9) + 50) < 0.16 ? 0.12 : 1;
    const h = (0.18 + 0.82 * rand(i + 3) * (0.45 + 0.55 * phrase)) * pause;
    const frac = rtl ? 1 - (i + 0.5) / BARS : (i + 0.5) / BARS;
    const played = rtl ? (i + 0.5) / BARS > 1 - p : (i + 0.5) / BARS < p;
    const shimmer = hunting ? 0.7 + 0.3 * Math.sin(t * 40 + i) : 1;
    return { h: h * shimmer, played, frac };
  });
  const barW = stripW / BARS;
  const words1 = tl.words("hook1");
  const words2 = tl.words("hook2");

  return (
    <AbsoluteFill style={{ background: C.night, opacity: cut }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 62%, ${C.nightGlow} 0%, rgba(7,17,15,0) 62%)`, opacity: 0.55 + 0.25 * hunting }} />
      {cards}
      {/* the lesson */}
      <div style={{ position: "absolute", left: stripX, top: stripY - 70 * u, width: stripW, height: 140 * u, opacity: intro, zIndex: 2 }}>
        {bars.map((b, i) => (
          <div
            key={i}
            style={{
              position: "absolute", left: i * barW + barW * 0.2, top: 70 * u - (b.h * 62 * u) / 2, width: barW * 0.6, height: b.h * 62 * u,
              borderRadius: barW, background: b.played ? "rgba(71,214,207,0.85)" : "rgba(71,214,207,0.2)",
            }}
          />
        ))}
        <div style={{ position: "absolute", top: 120 * u, [rtl ? "right" : "left"]: 0, fontFamily: LATIN, fontSize: 22 * u, color: "rgba(255,255,255,0.45)" }}>0:00</div>
        <div style={{ position: "absolute", top: 120 * u, [rtl ? "left" : "right"]: 0, fontFamily: LATIN, fontSize: 22 * u, color: "rgba(255,255,255,0.45)" }}>{fmt(LESSON)}</div>
      </div>
      {/* playhead */}
      <div style={{ position: "absolute", left: headX - 1.5 * u, top: stripY - 82 * u, width: 3 * u, height: 164 * u, borderRadius: 3 * u, background: "#fff", opacity: intro, boxShadow: `0 0 ${18 * u}px rgba(71,214,207,0.9)`, zIndex: 2 }} />
      <div
        style={{
          position: "absolute", left: headX - 70 * u, top: stripY - 140 * u, width: 140 * u, textAlign: "center", opacity: intro, zIndex: 2,
          fontFamily: LATIN, fontWeight: 700, fontSize: 30 * u, color: "#fff", letterSpacing: 0.5,
        }}
      >
        {fmt(p * LESSON)}
      </div>
      {text && (
        <div style={{ position: "absolute", left: W * 0.08, right: W * 0.08, top: L.P ? H * 0.33 : H * 0.17, zIndex: 4, fontFamily: DISPLAY, fontSize: (L.P ? 84 : 78) * u, lineHeight: 1.45, color: "#fff", textShadow: "0 4px 30px rgba(0,0,0,0.6)" }}>
          {t < T.hook2 - 0.05 ? (
            <div style={{ opacity: 1 - ramp(t, T.hook2 - 0.35, 0.3) }}>
              <SpokenWords words={words1} t={t} rtl={rtl} />
            </div>
          ) : (
            <SpokenWords words={words2} t={t} rtl={rtl} accent={(i) => (i >= 1 ? C.accentDark : undefined)} />
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};
