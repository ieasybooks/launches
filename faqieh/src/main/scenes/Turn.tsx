import React from "react";
import { AbsoluteFill } from "remotion";
import { DISPLAY } from "../../lib/fonts";
import { clamp, ease, ramp, useStage } from "../../lib/motion";
import { clean, SpokenWords } from "../../parts/Kinetic";
import { Logo } from "../../parts/Logo";
import { C } from "../../theme";
import { useMain } from "../context";

// Out of the silence, light opens from the centre and the logo draws itself; the tagline lands word by word.
export const Turn: React.FC = () => {
  const { t } = useStage();
  const { T, W: win, L, tl, text } = useMain();
  if (t < win.turn[0] || t > win.turn[1]) return null;
  const { W, H, u, rtl } = L;
  const light = ramp(t, T.turn - 0.12, 0.95, ease.inOut);
  const radius = Math.hypot(W, H) * 0.62 * light;
  const draw = clamp((t - (T.turn - 0.08)) / 1.35);
  const out = ramp(t, T.laptop - 0.05, 0.55, ease.in);
  const logoW = (L.P ? 600 : 560) * u;
  const logoY = (L.P ? H * 0.4 : H * 0.36) - out * 140 * u;
  // the tagline is the turn line after the name
  const words = tl.words("turn").slice(1).map((w) => ({ ...w, word: clean(w.word) }));
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <div
        style={{
          position: "absolute", left: W / 2 - radius, top: H / 2 - radius, width: radius * 2, height: radius * 2, borderRadius: "50%",
          background: `radial-gradient(circle, ${C.paper} 0%, ${C.paper} 70%, rgba(246,249,248,0) 100%)`,
        }}
      />
      <AbsoluteFill style={{ background: C.paper, opacity: ramp(t, T.turn + 0.6, 0.5) }} />
      <div style={{ position: "absolute", left: W / 2 - logoW / 2, top: logoY, opacity: 1 - out }}>
        <Logo k={draw} width={logoW} />
      </div>
      {text && (
        <div style={{ position: "absolute", left: W * 0.06, right: W * 0.06, top: logoY + logoW * 0.42 + 40 * u, opacity: 1 - out, fontFamily: DISPLAY, fontSize: (L.P ? 76 : 72) * u, lineHeight: 1.4, color: C.primary }}>
          <SpokenWords words={words} t={t} rtl={rtl} />
        </div>
      )}
    </AbsoluteFill>
  );
};
