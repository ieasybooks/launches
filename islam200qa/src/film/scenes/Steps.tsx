import React from "react";
import { AMIRI, PLEX_MEDIUM } from "../../lib/fonts";
import { clamp, ease, ramp, spr, useStage } from "../../lib/motion";
import { useFilm } from "../context";
import { Mark } from "../parts/Brand";
import { BROWN22, INK } from "../theme";

// What came after: the first app is the first step, and the projects that followed climb from it, one step each
// (the owner's list, bottom up). Then they fall away, and the film goes back to the first one.

const PROJECTS = ["تفريغ", "باحث", "تحويل", "الجامع", "أدوات العربية", "بلا موسيقى", "فقيه", "مفيد", "شوارد"];
const RUN = 62;

export const Steps: React.FC = () => {
  const { T, L } = useFilm();
  const { t } = useStage();
  if (t < T.step - 0.3 || t > T.back + 1.6) return null;
  // the first step's right end and line, and each step's rise (the stair's top label sits ~200 px from the top)
  const BASE = { x: 930, y: L.v(1610, 1215) };
  const RISE = L.v(128, 100);
  // before it settles, the first step stands larger at the frame's middle
  const lift = BASE.y - 48 - L.v(962, 690);
  const first = spr(t, T.firstStep - 0.1, { damping: 18, stiffness: 160 });
  // the rest follow on «وتلتها خطوات كثيرة», quickly, each a step higher and further along
  const span = Math.max(1.4, T.many + 0.25 - T.followed);
  const fall = (i: number) => ramp(t, T.back - 0.45 + (PROJECTS.length - i) * 0.045, 0.7, ease.in);
  const firstOut = ramp(t, T.back + 0.25, 0.6, ease.inOut);
  // the first step stands alone first, larger and higher, then settles to the foot of the stair as the rest come
  const settle = ramp(t, T.followed - 0.75, 0.75, ease.inOut);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {/* the stair's line, drawn as the steps arrive */}
      <svg width={L.W} height={L.H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {PROJECTS.map((_, i) => {
          // the riser up from step i, then along to the next step's edge
          const k = clamp(ramp(t, T.followed - 0.45 + ((i + 1) * span) / PROJECTS.length, 0.3, ease.out));
          const x0 = BASE.x - i * RUN + 18;
          const y0 = BASE.y - i * RISE;
          const op = k > 0 ? 1 - fall(i + 1) : 0;
          return op > 0 ? (
            <path key={i} d={`M ${x0} ${y0} V ${y0 - RISE} H ${x0 - RUN}`} pathLength={1} strokeDasharray={`${k} 1`} stroke={i === 0 ? BROWN22 : INK} strokeOpacity={(i === 0 ? 0.7 : 0.22) * op} strokeWidth={3} strokeLinecap="round" fill="none" />
          ) : null;
        })}
      </svg>
      {/* the first step: the 2022 app */}
      <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, first * 1.3) * (1 - firstOut), transformOrigin: `560px ${BASE.y - 48}px`, transform: `translateY(${(1 - first) * 30 - lift * (1 - settle)}px) scale(${1 + 0.3 * (1 - settle)})` }}>
        <Mark which="y2022" x={BASE.x - 36} y={BASE.y - 48} h={86} />
        <div style={{ position: "absolute", right: 1080 - BASE.x + 82, top: BASE.y - 96, height: 86, display: "flex", alignItems: "center", whiteSpace: "nowrap", direction: "rtl", fontFamily: AMIRI, fontWeight: 700, fontSize: 58, color: BROWN22 }}>
          الإسلام في ٢٠٠ سؤال وجواب
        </div>
        <div style={{ position: "absolute", right: 1080 - BASE.x - 18, top: BASE.y - 2, width: 760, height: 4, borderRadius: 2, background: BROWN22, opacity: 0.7 }} />
      </div>
      {PROJECTS.map((name, i) => {
        const k = spr(t, T.followed - 0.3 + ((i + 1) * span) / PROJECTS.length, { damping: 17, stiffness: 190 });
        const f = fall(i + 1);
        if (k <= 0 || f >= 1) return null;
        const right = BASE.x - (i + 1) * RUN;
        const y = BASE.y - (i + 1) * RISE;
        return (
          <div key={name} style={{ position: "absolute", right: 1080 - right, top: y - 86, opacity: Math.min(1, k * 1.4) * (1 - f), transform: `translateY(${(1 - k) * 34 + f * 420}px) rotate(${f * (i % 2 ? 7 : -6)}deg)` }}>
            <div style={{ height: 80, display: "flex", alignItems: "center", whiteSpace: "nowrap", direction: "rtl", fontFamily: PLEX_MEDIUM, fontSize: 56, color: INK }}>{name}</div>
            <div style={{ position: "absolute", right: -18, top: 84.5, width: 300, height: 3, borderRadius: 2, background: INK, opacity: 0.22 }} />
          </div>
        );
      })}
    </div>
  );
};
