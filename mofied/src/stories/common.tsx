import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { DISPLAY, LATIN, UI } from "../lib/fonts";
import { clamp, ease, lerp, ramp, spr, useStage } from "../lib/motion";
import type { Lang } from "../lib/timeline";
import { Lockup } from "../film/parts/Brand";
import { BADGES } from "../film/scenes/Outro";
import { C } from "../theme";

export type SceneProps = { lang: Lang };
export const ivory = "#f8f5ed";
export const honey = "#f5c98b";
export const ink = "#211c16";
export const dir = (lang: Lang) => (lang === "ar" ? "rtl" : "ltr");
export const headline = (lang: Lang, size: number): React.CSSProperties => ({
  fontFamily: lang === "ar" ? DISPLAY : LATIN,
  fontWeight: lang === "ar" ? 500 : 700,
  fontSize: size,
  lineHeight: lang === "ar" ? 1.42 : 1.13,
  letterSpacing: lang === "ar" ? 0 : "-0.035em",
  textWrap: "balance",
  direction: dir(lang),
  whiteSpace: "pre-line",
});

// A static light field, with the moving edge of a window in the foreground.
export function Paper({ dark = false }: { dark?: boolean }) {
  const { t } = useStage();
  const shift = Math.sin(t * 0.32) * 2;
  return (
    <AbsoluteFill
      style={{
        background: dark
          ? "radial-gradient(ellipse at 24% 9%,#3a322b, #201d19 56%, #12110f)"
          : `radial-gradient(ellipse at 48% 30%,#fffefa, ${C.paper} 64%, #e5ddcf)`,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: "-12%",
          opacity: dark ? 0.09 : 0.055,
          transform: `translateX(${shift}%)`,
          background: `linear-gradient(125deg,transparent 20%,${dark ? "#ffc479" : "#8f6029"} 28%,transparent 44%,transparent 60%,${dark ? "#daa270" : "#9d682d"} 68%,transparent 82%)`,
        }}
      />
    </AbsoluteFill>
  );
}

export function Touch({ at, x, y, light = true }: { at: number; x: number; y: number; light?: boolean }) {
  const { t } = useStage();
  const k = ramp(t, at - 0.06, 0.44, ease.linear);
  const tone = light ? "255,255,255" : "45,34,19";
  if (!k || k >= 1) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x - 29,
        top: y - 29,
        borderRadius: "50%",
        zIndex: 18,
        width: 58,
        height: 58,
        border: `2px solid rgba(${tone},.86)`,
        background: `rgba(${tone},.32)`,
        transform: `scale(${0.42 + ease.out(k) * 0.86})`,
        opacity: clamp(1.4 - k * 1.5),
      }}
    />
  );
}

export const EndCard: React.FC<SceneProps & { start: number; line: string; nameAt?: number }> = ({
  start,
  line,
  lang,
  nameAt = start,
}) => {
  const { t, P, H } = useStage();
  const tagAt = nameAt > start ? start + 0.1 : start + 0.92;
  const badgesAt = nameAt > start ? start + 1.35 : start + 1.48;
  const lock = spr(t, start, { damping: 18, stiffness: 156 });
  const tag = ramp(t, tagAt, 0.56);
  const h = P ? 68 : 83;
  const download = ramp(t, badgesAt - 0.3, 0.44);
  const address = ramp(t, badgesAt + 0.32, 0.48);
  return (
    <AbsoluteFill style={{ opacity: ramp(t, start - 0.1, 0.32, ease.inOut) }}>
      <Paper />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: H > 1500 ? 265 : 0 }}>
        <div
          style={{
            transform: `scale(${lerp(0.8, 1, lock)}) translateY(${30 * (1 - lock)}px)`,
            opacity: clamp(lock * 1.3),
          }}
        >
          <Lockup lang={lang} size={P ? 147 : 142} />
        </div>
        <div
          style={{
            ...headline(lang, lang === "ar" ? (P ? 68 : 78) : P ? 54 : 62),
            textAlign: "center",
            width: P ? 735 : 1330,
            marginTop: 36,
            color: C.ink,
            opacity: tag,
            transform: `translateY(${24 * (1 - tag)}px)`,
          }}
        >
          {line}
        </div>
        <div
          style={{
            marginTop: P ? 50 : 55,
            marginBottom: 22,
            direction: dir(lang),
            fontFamily: lang === "ar" ? UI : LATIN,
            fontSize: lang === "ar" ? 50 : 40,
            fontWeight: lang === "ar" ? 600 : 700,
            color: "#78532b",
            lineHeight: 1.3,
            opacity: download,
            transform: `translateY(${12 * (1 - download)}px)`,
          }}
        >
          {lang === "ar" ? "حمّل التطبيق مجانًا" : "Download the free app"}
        </div>
        <div style={{ display: "flex", direction: dir(lang), gap: P ? 14 : 20 }}>
          {BADGES[lang].map(({ file, ratio }, i) => {
            const k = ramp(t, badgesAt + i * 0.15, 0.44);
            return (
              <Img
                key={file}
                src={staticFile(file)}
                style={{
                  display: "block",
                  height: h,
                  width: h * ratio,
                  transform: `translateY(${24 * (1 - k)}px)`,
                  opacity: k,
                }}
              />
            );
          })}
        </div>
        <div
          style={{
            fontFamily: LATIN,
            fontSize: P ? 61 : 63,
            fontWeight: 700,
            letterSpacing: "-.025em",
            marginTop: 34,
            color: ink,
            opacity: address,
            transform: `translateY(${19 * (1 - address)}px)`,
          }}
        >
          mofied.com
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
