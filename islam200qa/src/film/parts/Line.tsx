import React from "react";
import { clamp } from "../../lib/motion";

/** One line of the film's words, centred across the frame on `y` (its middle), coming in from a little below as
 *  `k` goes 0 → 1 and leaving upward as `out` does. */
export const Line: React.FC<{ y: number; k: number; out?: number; font: string; size: number; color: string; children: React.ReactNode; style?: React.CSSProperties }> = ({
  y, k, out = 0, font, size, color, children, style,
}) => {
  const vis = clamp(k) * (1 - clamp(out));
  if (vis <= 0) return null;
  const dy = (1 - clamp(k)) * 26 - clamp(out) * 22;
  return (
    <div
      style={{
        position: "absolute", left: 60, right: 60, top: y - size, height: size * 2, display: "flex", alignItems: "center", justifyContent: "center",
        direction: "rtl", textAlign: "center", fontFamily: font, fontSize: size, lineHeight: 1.25, color, opacity: vis, transform: `translateY(${dy}px)`, whiteSpace: "nowrap", ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Arabic-Indic digits, as the apps write numbers. */
export const arDigits = (s: string | number) => String(s).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]!);
