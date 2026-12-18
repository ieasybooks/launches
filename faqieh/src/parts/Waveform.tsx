import React from "react";
import { rand } from "../lib/motion";

/** A lesson's audio as bars: speech in phrases with pauses. `played` 0–1 colours the bars already heard. */
export const Waveform: React.FC<{
  w: number;
  h: number;
  bars?: number;
  seed?: number;
  played?: number;
  rtl?: boolean;
  color: string;
  playedColor: string;
  style?: React.CSSProperties;
}> = ({ w, h, bars = 180, seed = 1, played = 0, rtl = true, color, playedColor, style }) => {
  const bw = w / bars;
  return (
    <div style={{ position: "relative", width: w, height: h, ...style }}>
      {Array.from({ length: bars }, (_, i) => {
        const phrase = Math.sin(i * 0.11 + seed) * 0.5 + 0.5;
        const pause = rand(Math.floor(i / 9) + seed * 50) < 0.16 ? 0.12 : 1;
        const v = (0.16 + 0.84 * rand(i + seed * 13) * (0.45 + 0.55 * phrase)) * pause;
        const pos = (i + 0.5) / bars;
        const heard = rtl ? 1 - pos < played : pos < played;
        return (
          <div
            key={i}
            style={{ position: "absolute", left: i * bw + bw * 0.22, top: (h - v * h) / 2, width: bw * 0.56, height: v * h, borderRadius: bw, background: heard ? playedColor : color }}
          />
        );
      })}
    </div>
  );
};
