import React from "react";
import { clamp, ease } from "../lib/motion";
import { WING_L, WING_R, WORD } from "./logoPaths";

// The Faqieh logo (faqieh-main-arabic-logo.svg), split into parts so it can be drawn in:
// the green diamond drops, the wings open, the lower diamond lands, the wordmark is written right to left,
// and the green diamond dots fall into place.
const TEAL = "#32b9b4";
const GREEN = "#3cd278";
const VIEW = { x: 88, y: 90, w: 258, h: 95 };
const MARK_VIEW = { x: 236, y: 92, w: 106, h: 92 };

// the wordmark's diamond dots: [x, y, transform]
const DOTS: [number, number, string][] = [
  [198.71, 109.13, "translate(-20.59 176.39) rotate(-45)"],
  [167.26, 109.13, "translate(-29.8 154.15) rotate(-45)"],
  [154.37, 109.13, "translate(-33.58 145.04) rotate(-45)"],
  [131.8, 159.95, "translate(-76.12 143.97) rotate(-45)"],
  [118.92, 159.95, "translate(-79.89 134.86) rotate(-45)"],
];

const seg = (k: number, a: number, b: number, fn = ease.out) => fn(clamp((k - a) / (b - a)));
const pop: React.CSSProperties = { transformBox: "fill-box", transformOrigin: "center" };

/** The mark alone (diamonds and wings). `k` 0→1 draws it in. */
const MarkParts: React.FC<{ k: number; color?: string; accent?: string }> = ({ k, color = TEAL, accent = GREEN }) => {
  const top = seg(k, 0, 0.32, ease.outBack);
  const wings = seg(k, 0.2, 0.62, ease.outQuint);
  const low = seg(k, 0.42, 0.75, ease.outBack);
  return (
    <g>
      <g style={{ ...pop, transform: `translateY(${(1 - top) * -18}px) scale(${top})`, opacity: clamp(top * 3) }}>
        <rect fill={accent} x="278.19" y="99.6" width="20.58" height="20.58" transform="translate(6.79 236.17) rotate(-45)" />
      </g>
      <g style={{ transform: `translateX(${(1 - wings) * -26}px)`, opacity: wings }}>
        <path fill={color} d={WING_R} />
      </g>
      <g style={{ transform: `translateX(${(1 - wings) * 26}px)`, opacity: wings }}>
        <path fill={color} d={WING_L} />
      </g>
      <g style={{ ...pop, transform: `scale(${low})`, opacity: clamp(low * 3) }}>
        <rect fill={color} x="278.19" y="156.74" width="20.58" height="20.58" transform="translate(-33.61 252.91) rotate(-45)" />
      </g>
    </g>
  );
};

/** The full logo, `width` px wide. `k` 0→1 draws it in (mark first, then the wordmark). */
export const Logo: React.FC<{ k?: number; width: number; white?: boolean; style?: React.CSSProperties }> = ({ k = 1, width, white, style }) => {
  const color = white ? "#ffffff" : TEAL;
  const accent = white ? "#ffffff" : GREEN;
  const mark = seg(k, 0, 0.55, ease.linear);
  const write = seg(k, 0.45, 0.88, ease.inOut);
  return (
    <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} width={width} height={(width * VIEW.h) / VIEW.w} style={{ overflow: "visible", ...style }}>
      <MarkParts k={mark} color={color} accent={accent} />
      <g style={{ opacity: write, filter: `blur(${(1 - write) * 3}px)`, transform: `translateX(${(1 - write) * 6}px)` }}>
        {WORD.map((d, i) => (
          <path key={i} fill={color} d={d} />
        ))}
      </g>
      {DOTS.map(([x, y, tr], i) => {
        const d = seg(k, 0.5 + i * 0.025, 0.66 + i * 0.025, ease.outBack); // the dots land with the word: «فقيه» without them reads «ممه»
        return (
          <g key={i} style={{ ...pop, transform: `scale(${d})`, opacity: clamp(d * 3) }}>
            <rect fill={accent} x={x} y={y} width="7.84" height="7.84" transform={tr} />
          </g>
        );
      })}
    </svg>
  );
};

/** The mark alone, `size` px wide. */
export const Mark: React.FC<{ k?: number; size: number; white?: boolean; style?: React.CSSProperties }> = ({ k = 1, size, white, style }) => (
  <svg viewBox={`${MARK_VIEW.x} ${MARK_VIEW.y} ${MARK_VIEW.w} ${MARK_VIEW.h}`} width={size} height={(size * MARK_VIEW.h) / MARK_VIEW.w} style={{ overflow: "visible", ...style }}>
    <MarkParts k={k} color={white ? "#fff" : TEAL} accent={white ? "#fff" : GREEN} />
  </svg>
);
