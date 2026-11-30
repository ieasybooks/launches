import React from "react";
import { DISPLAY } from "../../lib/fonts";
import { clamp, ease, ramp, spr } from "../../lib/motion";
import { C } from "../../theme";
import type { Fast } from "../fast";

/** Over a sped-up stretch: a big fast-forward badge that springs in with a pulse around it, its three arrows
 *  lighting one after another like a tape running forward, and the speed. Paper with an ink edge, so it reads over
 *  dark screens and light ones. Film pixels; `top` is its top edge. */
export const FastBadge: React.FC<{ t: number; f: Fast; u: number; top: number }> = ({ t, f, u, top }) => {
  const k = spr(t, f.from - 0.05, { stiffness: 320, damping: 13 });
  const out = ramp(t, f.to - 0.2, 0.2, ease.inOut);
  const o = clamp(k * 2.5) * (1 - out);
  if (o <= 0) return null;
  const run = (t - f.from) * 3.2;
  const pulse = clamp((t - f.from) / 0.55);
  const H = 124 * u;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", opacity: o, transform: `scale(${(0.55 + 0.45 * k) * (1 - 0.25 * out)})`, transformOrigin: "50% 0" }}>
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 26 * u, height: H, padding: `0 ${48 * u}px 0 ${42 * u}px`, borderRadius: H / 2, background: C.paper, color: C.ink, border: `${5 * u}px solid ${C.ink}`, direction: "ltr", boxShadow: "0 18px 44px -10px rgba(0,0,0,0.6)" }}>
        {pulse > 0 && pulse < 1 && (
          <div style={{ position: "absolute", inset: -(8 + 46 * ease.out(pulse)) * u, borderRadius: H, border: `${6 * u}px solid rgba(244,237,224,${0.9 * (1 - pulse)})`, boxShadow: `0 0 0 ${3 * u}px rgba(31,29,26,${0.5 * (1 - pulse)})` }} />
        )}
        <svg width={96 * u} height={56 * u} viewBox="0 0 96 56">
          {[0, 1, 2].map((j) => {
            const w = 0.5 + 0.5 * Math.cos(2 * Math.PI * (run - j / 3));
            return <path key={j} d={`M${j * 31 + 2} 4 L${j * 31 + 32} 28 L${j * 31 + 2} 52 Z`} fill={C.ink} opacity={0.22 + 0.78 * w} />;
          })}
        </svg>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 70 * u, lineHeight: 1 }}>{`${Math.max(2, Math.round(f.rate))}×`}</span>
      </div>
    </div>
  );
};
