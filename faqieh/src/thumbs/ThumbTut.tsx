import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { DISPLAY, LATIN, loadFonts, UI } from "../lib/fonts";
import { Laptop, laptopGeometry } from "../parts/devices";
import { Logo } from "../parts/Logo";
import { C } from "../theme";
import { Wall } from "../v2/scenes/Room";

// The desktop tutorial's YouTube thumbnails (ThumbTut-<lang>, 1920 × 1080), in the MCP film's thumbnail look: the
// film's title and what it covers on the side where reading starts; on the other, the lesson page from the film in the
// laptop (the transcript at 25:37, the line the film listens to: no call-in banner on the video there), and the search
// lifted off it: the question typed, and the sheikh's answer at 34:11, the result the film opens.

type Lang = "ar" | "en";
type Rect = { x: number; y: number; w: number; h: number };

const COPY: Record<Lang, { t1: string; t2: string; size: number; topics: string[] }> = {
  ar: { t1: "شرح موقع فقيه", t2: "خطوةً خطوة", size: 120, topics: ["البحث", "الدرس", "الملاحظات", "مساحتي"] },
  en: { t1: "How to use Faqieh", t2: "step by step", size: 82, topics: ["Search", "Lessons", "Notes", "My space"] },
};
/** the takes' frames (3072 × 1728: the screen at 2×) and what is lifted from them, in screen CSS px */
const SHOT: Record<Lang, { lesson: string; hit: string; query: Rect; answer: Rect }> = {
  ar: { lesson: "thumbs/tut-lesson-ar.png", hit: "thumbs/tut-hit-ar.png", query: { x: 338, y: 143, w: 998, h: 55 }, answer: { x: 226, y: 551, w: 1084, h: 128 } },
  en: { lesson: "thumbs/tut-lesson-en.png", hit: "thumbs/tut-hit-en.png", query: { x: 201, y: 143, w: 998, h: 55 }, answer: { x: 226, y: 551, w: 1084, h: 128 } },
};
const SCREEN: [number, number] = [1536, 864];

const W = 1920;
const H = 1080;

const liftShadow = (m: number) =>
  `0 0 0 ${1.5 * m}px rgba(50,185,180,0.6), 0 0 ${30 * m}px rgba(50,185,180,0.3), 0 ${24 * m}px ${54 * m}px rgba(20,60,50,0.3)`;

const Crop: React.FC<{ src: string; rect: Rect; width: number; radius?: number }> = ({ src, rect, width, radius = 12 }) => {
  const s = width / rect.w;
  const m = width / 560;
  return (
    <div style={{ position: "relative", width, height: rect.h * s, borderRadius: radius * m, overflow: "hidden", background: "#fff", boxShadow: liftShadow(m) }}>
      <Img src={staticFile(src)} style={{ position: "absolute", left: -rect.x * s, top: -rect.y * s, width: SCREEN[0] * s, height: SCREEN[1] * s, maxWidth: "none" }} />
    </div>
  );
};

const LinkGlyph: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7" />
    <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7" />
  </svg>
);

export const ThumbTut: React.FC<{ lang: Lang }> = ({ lang }) => {
  loadFonts();
  const rtl = lang === "ar";
  const copy = COPY[lang];
  const shot = SHOT[lang];
  // the pictures on the side reading ends on (left in Arabic, right in English): x measured from that edge
  const side = (x: number, w: number) => (rtl ? x : W - x - w);
  const screenW = 930;
  const g = laptopGeometry(screenW);
  const laptopTop = 262;
  const queryW = 780;
  const answerW = 1010;
  return (
    <AbsoluteFill style={{ background: C.paper, overflow: "hidden" }}>
      <Wall t={0} wall={1} patch={1} W={W} H={H} drift={0} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 62%, rgba(20,45,38,0.16) 100%)" }} />

      {/* the lesson page in the laptop (16:9 on a 16:10 screen: the page's white goes on below it) */}
      <div style={{ position: "absolute", left: side(60, g.lidW), top: laptopTop }}>
        <Laptop screenW={screenW} shadow={1.2}>
          <div style={{ width: screenW, height: g.screenH, background: "#fdffff", overflow: "hidden" }}>
            <Img src={staticFile(shot.lesson)} style={{ width: screenW, height: (screenW * SCREEN[1]) / SCREEN[0], display: "block" }} />
          </div>
          <div style={{ position: "absolute", inset: 0, background: "rgba(10,32,30,0.30)" }} />
        </Laptop>
      </div>

      {/* the question typed into the search */}
      <div style={{ position: "absolute", left: side(rtl ? 150 : 130, queryW), top: 222 }}>
        <Crop src={shot.hit} rect={shot.query} width={queryW} radius={14} />
      </div>

      {/* the sheikh's answer at 34:11 */}
      <div style={{ position: "absolute", left: side(36, answerW), top: 742 }}>
        <Crop src={shot.hit} rect={shot.answer} width={answerW} radius={10} />
      </div>

      {/* the title, where reading starts */}
      <div dir={rtl ? "rtl" : "ltr"} style={{ position: "absolute", top: 0, bottom: 0, [rtl ? "right" : "left"]: 96, width: 760, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start" }}>
        <Logo width={320} />
        <div style={{ height: 46 }} />
        <div style={{ fontFamily: DISPLAY, fontSize: copy.size, lineHeight: rtl ? 1.32 : 1.1, whiteSpace: "nowrap", letterSpacing: rtl ? 0 : -0.01 * copy.size }}>
          <div style={{ color: C.primary }}>{copy.t1}</div>
          <div style={{ color: C.accent }}>{copy.t2}</div>
        </div>
        <div style={{ height: 40 }} />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, maxWidth: 740 }}>
          {copy.topics.map((t) => (
            <span key={t} style={{ fontFamily: rtl ? UI : LATIN, fontWeight: rtl ? 700 : 600, fontSize: rtl ? 36 : 34, color: C.primary, padding: rtl ? "6px 24px 10px" : "8px 24px 10px", borderRadius: 999, background: "rgba(50,185,180,0.14)", boxShadow: "inset 0 0 0 1.5px rgba(0,82,83,0.14)" }}>{t}</span>
          ))}
        </div>
        <div style={{ height: 34 }} />
        <div dir="ltr" style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 30px 14px 24px", borderRadius: 999, background: "rgba(255,255,255,0.9)", boxShadow: "0 0 0 1.5px rgba(0,82,83,0.16), 0 10px 26px rgba(20,60,50,0.14)" }}>
          <LinkGlyph size={36} color={C.primary} />
          <span style={{ fontFamily: LATIN, fontWeight: 700, fontSize: 44, color: C.primary, letterSpacing: 0.3 }}>faqieh.com</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
