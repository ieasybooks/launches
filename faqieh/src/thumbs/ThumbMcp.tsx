import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { DISPLAY, LATIN, loadFonts } from "../lib/fonts";
import { Laptop, laptopGeometry } from "../parts/devices";
import { Logo } from "../parts/Logo";
import { C } from "../theme";
import { Wall } from "../v2/scenes/Room";

// The MCP film's YouTube thumbnails (ThumbMcp-<lang>, 1920 × 1080): the main film's thumbnail look; the film's title
// and the three assistants it sets up on the side where reading starts; on the other, the ask take's last frame in the
// laptop (Claude, after answering), its answer lifted off the screen (the question, «Used Faqieh», the ruling and its
// link, cut before Claude's closing note, as the film's box is), and the lesson the link opens: الفوزان at the minute.

type Lang = "ar" | "en";
type Rect = { x: number; y: number; w: number; h: number };

const COPY: Record<Lang, { q1: string; q2: string; at: string; size: number }> = {
  ar: { q1: "اربط فقيه", q2: "بمساعدك الذكي", at: "0:04", size: 132 },
  en: { q1: "Connect Faqieh to", q2: "your AI assistant", at: "0:26", size: 88 },
};
/** the take's frame (2880 × 1800) and the answer on it, in take px */
const SHOT: Record<Lang, { src: string; answer: Rect; lesson: string }> = {
  ar: { src: "thumbs/mcp-claude-ar.png", answer: { x: 960, y: 140, w: 1530, h: 490 }, lesson: "thumbs/mcp-fawzan-ar.png" },
  en: { src: "thumbs/mcp-claude-en.png", answer: { x: 960, y: 160, w: 1540, h: 668 }, lesson: "thumbs/mcp-fawzan-en.png" },
};
const TAKE: [number, number] = [2880, 1800];

const W = 1920;
const H = 1080;

const liftShadow = (m: number) =>
  `0 0 0 ${1.5 * m}px rgba(50,185,180,0.6), 0 0 ${30 * m}px rgba(50,185,180,0.3), 0 ${24 * m}px ${54 * m}px rgba(20,60,50,0.3)`;

const Crop: React.FC<{ src: string; rect: Rect; width: number }> = ({ src, rect, width }) => {
  const s = width / rect.w;
  const m = width / 560;
  return (
    <div style={{ position: "relative", width, height: rect.h * s, borderRadius: 12 * m, overflow: "hidden", background: "#fff", boxShadow: liftShadow(m) }}>
      <Img src={staticFile(src)} style={{ position: "absolute", left: -rect.x * s, top: -rect.y * s, width: TAKE[0] * s, height: TAKE[1] * s, maxWidth: "none" }} />
    </div>
  );
};

const LinkGlyph: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7" />
    <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7" />
  </svg>
);

export const ThumbMcp: React.FC<{ lang: Lang }> = ({ lang }) => {
  loadFonts();
  const rtl = lang === "ar";
  const copy = COPY[lang];
  const shot = SHOT[lang];
  // the pictures on the side reading ends on (left in Arabic, right in English): x measured from that edge
  const side = (x: number, w: number) => (rtl ? x : W - x - w);
  const screenW = 900;
  const g = laptopGeometry(screenW);
  const lessonW = 520;
  // the laptop's screen on the frame, and the answer lifted over its own place there (it hides the screen's copy of
  // the answer and Claude's closing note under it)
  const laptopTop = 240;
  const k = screenW / TAKE[0];
  const cardW = 940;
  const cardH = shot.answer.h * (cardW / shot.answer.w);
  const cardTop = Math.round(laptopTop + g.bezel + k * (shot.answer.y + shot.answer.h / 2) - cardH / 2);
  const lessonH = (lessonW * 9) / 16;
  return (
    <AbsoluteFill style={{ background: C.paper, overflow: "hidden" }}>
      <Wall t={0} wall={1} patch={1} W={W} H={H} drift={0} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 62%, rgba(20,45,38,0.16) 100%)" }} />

      {/* Claude, after answering, in the laptop */}
      <div style={{ position: "absolute", left: side(56, g.lidW), top: laptopTop }}>
        <Laptop screenW={screenW} shadow={1.2}>
          <Img src={staticFile(shot.src)} style={{ width: screenW, height: screenW * (TAKE[1] / TAKE[0]), display: "block" }} />
          {/* the rest of the screen dimmed, as the film's spotlight does */}
          <div style={{ position: "absolute", inset: 0, background: "rgba(10,32,30,0.34)" }} />
        </Laptop>
      </div>

      {/* its answer, lifted */}
      <div style={{ position: "absolute", left: side(48, cardW), top: cardTop }}>
        <Crop src={shot.src} rect={shot.answer} width={cardW} />
      </div>

      {/* the lesson the link opens, at the minute */}
      <div style={{ position: "absolute", left: side(rtl ? 440 : 430, lessonW), top: H - lessonH - 96 }}>
        <div style={{ position: "relative", width: lessonW, height: lessonH, borderRadius: 16, overflow: "hidden", background: "#000", boxShadow: liftShadow(lessonW / 560) }}>
          <Img src={staticFile(shot.lesson)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          <div style={{ position: "absolute", [rtl ? "left" : "right"]: 16, top: 16, display: "flex", alignItems: "center", gap: 10, padding: "6px 14px 6px 12px", borderRadius: 10, background: "rgba(255,255,255,0.94)", boxShadow: "0 6px 18px rgba(0,0,0,0.25)" }}>
            <svg width={20} height={20} viewBox="0 0 24 24" style={{ transform: rtl ? "scaleX(-1)" : undefined }}>
              <path d="M7 4.5v15l12-7.5z" fill={C.primary} />
            </svg>
            <span style={{ fontFamily: LATIN, fontWeight: 700, fontSize: 30, color: C.primary }}>{copy.at}</span>
          </div>
        </div>
      </div>

      {/* the title, where reading starts */}
      <div dir={rtl ? "rtl" : "ltr"} style={{ position: "absolute", top: 0, bottom: 0, [rtl ? "right" : "left"]: 100, width: 800, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start" }}>
        <Logo width={340} />
        <div style={{ height: 50 }} />
        <div style={{ fontFamily: DISPLAY, fontSize: copy.size, lineHeight: rtl ? 1.3 : 1.12, whiteSpace: "nowrap", letterSpacing: rtl ? 0 : -0.01 * copy.size }}>
          <div style={{ color: C.primary }}>{copy.q1}</div>
          <div style={{ color: C.accent }}>{copy.q2}</div>
        </div>
        <div style={{ height: 40 }} />
        <div dir="ltr" style={{ fontFamily: LATIN, fontWeight: 600, fontSize: 46, color: C.sub, letterSpacing: 0.5 }}>ChatGPT · Claude · Gemini</div>
        <div style={{ height: 30 }} />
        <div dir="ltr" style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 30px 14px 24px", borderRadius: 999, background: "rgba(255,255,255,0.9)", boxShadow: "0 0 0 1.5px rgba(0,82,83,0.16), 0 10px 26px rgba(20,60,50,0.14)" }}>
          <LinkGlyph size={36} color={C.primary} />
          <span style={{ fontFamily: LATIN, fontWeight: 700, fontSize: 44, color: C.primary, letterSpacing: 0.3 }}>faqieh.com/mcp</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
