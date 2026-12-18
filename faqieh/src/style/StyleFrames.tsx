import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import lessons from "../data/lessons.json";
import { DISPLAY, KITAB, LATIN, UI } from "../lib/fonts";
import { loadFonts } from "../lib/fonts";
import { rand } from "../lib/motion";
import { LatticeLight, StarOutline } from "../parts/Lattice";
import { domBox, PagePlane } from "../parts/Panel";
import { Waveform } from "../parts/Waveform";
import { C } from "../theme";

// Style frames: three art directions for the main film, two frames each (the hook, and the 47:48 result lifting off
// the real search page). Stills for choosing a look before production; every UI here is the live faqieh.com page.
export type Direction = "night" | "sunlit" | "geometry";
export type FrameProps = { dir: Direction; shot: "hook" | "hero" };

const W = 1920;
const H = 1080;

const Dust: React.FC<{ n: number; color: string; seed?: number }> = ({ n, color, seed = 1 }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const s = 1.5 + rand(i * 3.1 + seed) * 4.5;
      return (
        <div
          key={i}
          style={{
            position: "absolute", left: rand(i * 7.7 + seed) * W, top: rand(i * 5.3 + seed * 2) * H, width: s, height: s, borderRadius: "50%",
            background: color, opacity: 0.12 + rand(i * 1.9 + seed) * 0.4, filter: `blur(${rand(i * 2.7) * 2.5}px)`,
          }}
        />
      );
    })}
  </>
);

/** The 47:48 result: the whole page on one plane, the hit row lifted toward the lens on its own plane. */
const LiftedHit: React.FC<{
  page: string;
  width: number;
  lift: number;
  transform: string;
  panel: React.CSSProperties;
  row: React.CSSProperties;
  overlay?: React.ReactNode;
}> = ({ page, width, lift, transform, panel, row, overlay }) => {
  const hit = domBox(page, "hit");
  const k = width / 1440;
  return (
    <div style={{ position: "absolute", left: (W - width) / 2, top: (H - 900 * k) / 2, width, height: 900 * k, transformStyle: "preserve-3d", transform }}>
      <div style={{ position: "absolute", inset: 0, ...panel }}>
        <PagePlane id={page} width={width} radius={22} />
        {overlay}
      </div>
      <div style={{ position: "absolute", left: hit.x * k, top: hit.y * k, transform: `translateZ(${lift}px)`, ...row }}>
        <PagePlane id={page} width={width} clip={hit} radius={16} />
      </div>
    </div>
  );
};

// ── A · Night ────────────────────────────────────────────────────────────────────────────────────────────────
const NightHook: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 40% 30%, #12302b 0%, #081614 48%, #030807 100%)" }}>
    <AbsoluteFill style={{ background: "radial-gradient(circle at 86% 88%, rgba(243,181,98,0.16) 0%, rgba(243,181,98,0) 38%)" }} />
    {/* shelves of hour-long lessons, receding into the dark */}
    <div style={{ position: "absolute", left: -360, top: 390, width: 2640, height: 1500, perspective: 1100, perspectiveOrigin: "50% -10%" }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 0%", transform: "rotateX(54deg) translateZ(40px)", transformStyle: "preserve-3d" }}>
        {Array.from({ length: 9 }, (_, r) => {
          const lesson = lessons[(r * 5 + 2) % lessons.length];
          const near = r === 5;
          return (
            <div key={r} style={{ position: "absolute", left: 120, top: r * 175, width: 2400, opacity: near ? 1 : 0.32 + (r / 9) * 0.5 }}>
              <div dir="rtl" style={{ fontFamily: UI, fontSize: 30, color: near ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.5)", marginBottom: 12, display: "flex", gap: 24 }}>
                <span>{lesson.title.slice(0, 64)}</span>
                <span style={{ fontFamily: LATIN, color: "rgba(71,214,207,0.8)" }}>{lesson.duration_label}</span>
              </div>
              <Waveform w={2400} h={70} bars={260} seed={r + 2} played={near ? 0.31 : 0} color={near ? "rgba(71,214,207,0.28)" : "rgba(71,214,207,0.16)"} playedColor="rgba(71,214,207,0.95)" />
              {near && (
                <div style={{ position: "absolute", left: 2400 * 0.69, top: 30, width: 4, height: 110, background: "#fff", boxShadow: "0 0 24px rgba(71,214,207,1)" }} />
              )}
            </div>
          );
        })}
      </div>
    </div>
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(3,8,7,0) 70%, rgba(3,8,7,0.7) 100%)" }} />
    <Dust n={70} color="#ffe2b0" />
    <div dir="rtl" style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center", fontFamily: DISPLAY, color: "#fff", textShadow: "0 6px 40px rgba(0,0,0,0.6)" }}>
      <div style={{ fontSize: 76, color: "rgba(255,255,255,0.72)", lineHeight: 1.3 }}>لكن… في أيّ درس؟</div>
      <div style={{ fontSize: 124, lineHeight: 1.25, color: "#ffffff" }}>
        وفي أيّ <span style={{ color: C.accentDark, textShadow: "0 0 50px rgba(71,214,207,0.55)" }}>دقيقة</span>؟
      </div>
    </div>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" }} />
  </AbsoluteFill>
);

const NightHero: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 55% 40%, #10302b 0%, #071311 50%, #020605 100%)", perspective: 2000, perspectiveOrigin: "55% 45%" }}>
    <AbsoluteFill style={{ background: "conic-gradient(from 200deg at 62% -10%, rgba(71,214,207,0) 0deg, rgba(71,214,207,0.09) 14deg, rgba(71,214,207,0) 30deg)" }} />
    <LiftedHit
      page="search-results-dark"
      width={1540}
      lift={240}
      transform="translateX(60px) translateY(10px) rotateY(-17deg) rotateX(9deg) rotateZ(-1deg)"
      panel={{ filter: "blur(2.6px) brightness(0.62) saturate(0.9)", borderRadius: 22, boxShadow: "0 0 0 1px rgba(71,214,207,0.18), 0 80px 160px rgba(0,0,0,0.7)" }}
      row={{ borderRadius: 16, boxShadow: "0 0 0 1.5px rgba(71,214,207,0.85), 0 0 70px rgba(71,214,207,0.38), 0 50px 90px rgba(0,0,0,0.75)" }}
    />
    <Dust n={40} color="#bff7f2" seed={4} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.6) 100%)" }} />
  </AbsoluteFill>
);

// ── B · Sunlit study ─────────────────────────────────────────────────────────────────────────────────────────
const SunlitHook: React.FC = () => (
  <AbsoluteFill style={{ background: "#dfe9e3", overflow: "hidden" }}>
    <Img src={staticFile("images/hero/08-writing-desk.webp")} style={{ position: "absolute", left: -120, top: 0, height: H, width: (H * 2048) / 768, filter: "blur(1.2px) saturate(1.05)" }} />
    <div style={{ position: "absolute", left: 900, top: -120, width: 1500, height: 1400, transform: "perspective(1400px) rotateY(-30deg) skewY(-6deg)", filter: "blur(7px)", mixBlendMode: "soft-light", opacity: 0.7 }}>
      <LatticeLight w={1500} h={1400} cell={170} color="#fff8e6" />
    </div>
    {/* the note someone kept, trying to find it again */}
    <div
      dir="rtl"
      style={{
        position: "absolute", left: 1010, top: 330, width: 680, padding: "46px 56px 50px", background: "#fffdf8", borderRadius: 10,
        transform: "rotate(-3.5deg)", boxShadow: "0 2px 0 rgba(0,0,0,0.04), 0 40px 70px rgba(30,60,50,0.28)", fontFamily: KITAB, color: "#1d3a36",
        backgroundImage: "repeating-linear-gradient(180deg, rgba(0,82,83,0) 0px, rgba(0,82,83,0) 63px, rgba(0,82,83,0.12) 64px)",
      }}
    >
      <div style={{ fontSize: 50, lineHeight: "64px", fontWeight: 400 }}>بِرّ الوالدين بعد موتهما</div>
      <div style={{ fontSize: 40, lineHeight: "64px", color: "#365a55" }}>— الشيخ عبد الرزاق البدر؟</div>
      <div style={{ fontSize: 40, lineHeight: "64px", color: "#365a55" }}>
        — شرح الأدب المفرد… <span style={{ textDecoration: "line-through", textDecorationColor: "#b4532a", textDecorationThickness: 3 }}>الدرس الخامس</span> أيّ درس؟
      </div>
      <div style={{ fontSize: 40, lineHeight: "64px", color: "#365a55" }}>— الدقيقة؟ <span style={{ fontFamily: LATIN, letterSpacing: 4 }}>··:··</span></div>
    </div>
    <div dir="rtl" style={{ position: "absolute", right: 90, top: 92, width: 900, textAlign: "right", fontFamily: DISPLAY, color: C.primary }}>
      <div style={{ fontSize: 70, lineHeight: 1.3, color: "#3f6b66" }}>لكن… في أيّ درس؟</div>
      <div style={{ fontSize: 112, lineHeight: 1.2 }}>وفي أيّ دقيقة؟</div>
    </div>
  </AbsoluteFill>
);

const SunlitHero: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(160deg, #e8f0eb 0%, #d8e6dd 58%, #cbdcd1 100%)", perspective: 2200, perspectiveOrigin: "50% 40%", overflow: "hidden" }}>
    <div style={{ position: "absolute", left: -300, top: -260, width: 2700, height: 1700, transform: "rotate(-14deg) skewX(-18deg)", filter: "blur(4px)", opacity: 0.5, mixBlendMode: "screen" }}>
      <LatticeLight w={2700} h={1700} cell={260} color="#fff4d8" />
    </div>
    <div style={{ position: "absolute", left: 300, top: 250, width: 1420, height: 760, borderRadius: 40, background: "rgba(20,60,50,0.28)", filter: "blur(60px)", transform: "translate(70px, 60px)" }} />
    <LiftedHit
      page="search-results"
      width={1500}
      lift={170}
      transform="translateX(-10px) translateY(-6px) rotateY(-13deg) rotateX(6deg)"
      panel={{ borderRadius: 22, boxShadow: "0 0 0 1px rgba(0,82,83,0.08), 0 50px 110px rgba(20,60,50,0.25)" }}
      row={{ borderRadius: 16, background: "#fff", boxShadow: "0 0 0 2px rgba(50,185,180,0.55), 0 40px 70px rgba(20,60,50,0.28)" }}
      overlay={
        <div style={{ position: "absolute", inset: 0, borderRadius: 22, overflow: "hidden", mixBlendMode: "multiply", opacity: 0.12, filter: "blur(3px)" }}>
          <div style={{ position: "absolute", inset: -200, transform: "rotate(-14deg) skewX(-18deg)", background: "#c9d9cf" }}>
            <LatticeLight w={1900} h={1300} cell={210} color="#ffffff" />
          </div>
        </div>
      }
    />
  </AbsoluteFill>
);

// ── C · Geometry ─────────────────────────────────────────────────────────────────────────────────────────────
const GeometryHook: React.FC = () => (
  <AbsoluteFill style={{ background: C.primary, overflow: "hidden" }}>
    <StarOutline cx={430} cy={560} r={700} stroke="rgba(255,255,255,0.09)" width={4} />
    <StarOutline cx={430} cy={560} r={430} stroke="rgba(71,214,207,0.28)" width={3} />
    <div dir="rtl" style={{ position: "absolute", right: 140, top: 150, textAlign: "right", fontFamily: DISPLAY, color: "#fff" }}>
      <div style={{ fontSize: 74, color: "rgba(255,255,255,0.7)", lineHeight: 1.3 }}>لكن… في أيّ درس؟</div>
      <div style={{ fontSize: 176, lineHeight: 1.15 }}>وفي أيّ دقيقة؟</div>
    </div>
    {/* the lesson as one line; the playhead is the logo's diamond */}
    <div style={{ position: "absolute", left: 140, right: 140, top: 830, height: 3, background: "rgba(255,255,255,0.28)" }} />
    {Array.from({ length: 14 }, (_, i) => (
      <div key={i} style={{ position: "absolute", left: 140 + (i * 1640) / 13, top: 822, width: 2, height: 19, background: "rgba(255,255,255,0.35)" }} />
    ))}
    <div style={{ position: "absolute", right: 140, top: 862, fontFamily: LATIN, fontSize: 28, color: "rgba(255,255,255,0.6)" }}>0:00</div>
    <div style={{ position: "absolute", left: 140, top: 862, fontFamily: LATIN, fontSize: 28, color: "rgba(255,255,255,0.6)" }}>1:07:20</div>
    <div style={{ position: "absolute", left: 1032, top: 806, width: 46, height: 46, background: C.green, transform: "rotate(45deg)", boxShadow: "0 0 40px rgba(60,210,120,0.55)" }} />
    <div style={{ position: "absolute", left: 990, top: 720, width: 130, textAlign: "center", fontFamily: LATIN, fontWeight: 700, fontSize: 40, color: "#fff" }}>?? : ??</div>
  </AbsoluteFill>
);

const GeometryHero: React.FC = () => {
  const page = "search-results";
  const hit = domBox(page, "hit");
  const width = 1080;
  const k = width / 1440;
  return (
    <AbsoluteFill style={{ background: C.primary, overflow: "hidden" }}>
      <StarOutline cx={1250} cy={540} r={760} stroke="rgba(71,214,207,0.22)" width={4} />
      <div style={{ position: "absolute", right: 110, top: (H - 900 * k) / 2, borderRadius: 30, overflow: "hidden", boxShadow: "0 0 0 10px rgba(255,255,255,0.08), 0 60px 120px rgba(0,0,0,0.35)" }}>
        <PagePlane id={page} width={width}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,60,61,0.66)", clipPath: `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 ${hit.y * k}px, ${width}px ${hit.y * k}px, ${width}px ${(hit.y + hit.h) * k}px, 0 ${(hit.y + hit.h) * k}px, 0 ${hit.y * k}px)`, clipRule: "evenodd" }} />
          <div style={{ position: "absolute", left: 6, top: hit.y * k - 2, width: width - 12, height: hit.h * k + 4, borderRadius: 14, boxShadow: `0 0 0 4px ${C.green}, 0 0 40px rgba(60,210,120,0.6)` }} />
        </PagePlane>
      </div>
      {[0, 1].map((i) => (
        <div key={i} style={{ position: "absolute", left: i ? 1890 - 110 - 14 : W - 110 - width - 18, top: (H - 900 * k) / 2 + (hit.y + hit.h / 2) * k - 16, width: 32, height: 32, background: C.green, transform: "rotate(45deg)" }} />
      ))}
      <div style={{ position: "absolute", left: 120, top: 330, fontFamily: LATIN, fontWeight: 700, fontSize: 230, color: "#fff", lineHeight: 1, letterSpacing: -4 }}>47:48</div>
      <div dir="rtl" style={{ position: "absolute", left: 120, top: 590, width: 560, textAlign: "left", fontFamily: DISPLAY, fontSize: 52, color: "rgba(255,255,255,0.82)", lineHeight: 1.4 }}>
        في الدقيقة السابعة والأربعين
        <br />
        <span style={{ color: C.accentDark }}>من درسٍ تجاوز الساعة</span>
      </div>
    </AbsoluteFill>
  );
};

const FRAMES: Record<Direction, Record<FrameProps["shot"], React.FC>> = {
  night: { hook: NightHook, hero: NightHero },
  sunlit: { hook: SunlitHook, hero: SunlitHero },
  geometry: { hook: GeometryHook, hero: GeometryHero },
};

export const StyleFrame: React.FC<FrameProps> = ({ dir, shot }) => {
  loadFonts();
  const Frame = FRAMES[dir][shot];
  return <Frame />;
};
