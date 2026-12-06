import React from "react";
import { AbsoluteFill } from "remotion";
import { PLEX_MEDIUM } from "../../lib/fonts";
import { ease, ramp, useStage } from "../../lib/motion";
import { Lesson, type Steps } from "../lesson/Lesson";
import { Phone } from "../parts/Phone";

// Review frames for the first draft: the phone on a plain ground, the step's narration line above it.

const ground = (n: number) => `color-mix(in srgb, #131110 ${n * 100}%, #EDE9E3)`;

export const StepFrame: React.FC<Steps & { line?: string }> = ({ c, v, t, n, line }) => (
  <AbsoluteFill style={{ background: ground(n) }}>
    {line && (
      <div style={{ position: "absolute", left: 120, right: 120, top: 150, height: 250, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", direction: "rtl", fontFamily: PLEX_MEDIUM, fontSize: 52, lineHeight: 1.5, color: n > 0.5 ? "#F0E9DF" : "#1B1714" }}>
        {line}
      </div>
    )}
    <Phone cam={{ X: 540, Y: 1135, s: 1.6, fx: 196.5, fy: 426 }} rtl tone="light" screenBg="#000">
      <Lesson c={c} v={v} t={t} n={n} />
    </Phone>
  </AbsoluteFill>
);

/** The four steps back to back, silent, to judge the motion. */
export const MorphTest: React.FC = () => {
  const { t } = useStage();
  const s = { c: ramp(t, 1.0, 1.4, ease.linear), v: ramp(t, 3.0, 1.6, ease.linear), t: ramp(t, 5.4, 2.4, ease.linear), n: ramp(t, 8.4, 1.2, ease.linear) };
  return <StepFrame {...s} />;
};
