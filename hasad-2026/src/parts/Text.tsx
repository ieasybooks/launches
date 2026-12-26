import React from "react";
import { DISPLAY } from "../fonts";
import { bezier, clamp, ramp } from "../motion";
import type { Theme } from "../theme";
import { useLang } from "./lang";

export const swift = bezier(0.16, 1, 0.3, 1);
export const swing = bezier(0.62, 0.06, 0.12, 1);

export type Seg = string | { hi: string; color?: string } | { node: React.ReactNode };
export type Line = Seg | Seg[];

/** Lines that rise out of their own edge one after another, and leave the same way when `out` is given. */
export const Headline: React.FC<{ t: number; at?: number; out?: number; lines: Line[]; size?: number; gap?: number; th: Theme; weight?: number; step?: number }> = ({
  t,
  at = 0.3,
  out = Infinity,
  lines,
  size = 112,
  gap = 1.34,
  th,
  weight = 750,
  step = 0.09,
}) => (
  <div style={useLang().f({ fontFamily: DISPLAY, fontWeight: weight, fontSize: size, color: th.ink, direction: "rtl", textAlign: "right", whiteSpace: "nowrap" })}>
    {lines.map((line, i) => {
      const a = ramp(t, at + i * step, 0.75, swift);
      const b = out === Infinity ? 0 : ramp(t, out + i * 0.05, 0.4, bezier(0.7, 0, 0.84, 0));
      return (
        // the mask reaches past the line: a final ي carries its dots well below it, and a hamza stands above
        <div key={i} style={{ height: size * gap, lineHeight: `${size * gap}px`, overflow: "hidden", boxSizing: "content-box", margin: `${-size * 0.2}px ${-size * 0.12}px ${-size * 0.32}px`, padding: `${size * 0.2}px ${size * 0.12}px ${size * 0.32}px` }}>
          <div style={{ transform: `translateY(${((1 - a) - b) * size * (gap + 0.4)}px)`, opacity: Math.min(1, a * 4) * (1 - b), visibility: a <= 0 || b >= 1 ? "hidden" : "visible" }}>
            {(Array.isArray(line) ? line : [line]).map((s, j) =>
              typeof s === "string" ? <span key={j}>{s}</span> : "hi" in s ? <span key={j} style={{ color: s.color ?? th.hi }}>{s.hi}</span> : <React.Fragment key={j}>{s.node}</React.Fragment>,
            )}
          </div>
        </div>
      );
    })}
  </div>
);

export const Sub: React.FC<{ t: number; at?: number; out?: number; th: Theme; size?: number; children: React.ReactNode }> = ({ t, at = 0.75, out = Infinity, th, size = 46, children }) => {
  const { f } = useLang();
  const a = ramp(t, at, 0.7, swift);
  const b = out === Infinity ? 0 : ramp(t, out, 0.3);
  return (
    <div
      style={f({
        fontFamily: DISPLAY,
        fontWeight: 500,
        fontSize: size,
        lineHeight: 1.6,
        color: th.soft,
        direction: "rtl",
        textAlign: "right",
        textWrap: "pretty",
        opacity: a * (1 - b),
        transform: `translateY(${(1 - a) * 26}px)`,
      })}
    >
      {children}
    </div>
  );
};

export const Label: React.FC<{ x: number; y: number; w: number; size?: number; weight?: number; color: string; align?: "right" | "center" | "left"; o?: number; children: React.ReactNode }> = ({
  x,
  y,
  w,
  size = 32,
  weight = 600,
  color,
  align = "center",
  o = 1,
  children,
}) => (
  <div
    style={useLang().f({
      position: "absolute",
      left: x,
      top: y,
      width: w,
      fontFamily: DISPLAY,
      fontSize: size,
      fontWeight: weight,
      lineHeight: 1.4,
      color,
      direction: "rtl",
      textAlign: align,
      whiteSpace: "nowrap",
      opacity: o,
    })}
  >
    {children}
  </div>
);
