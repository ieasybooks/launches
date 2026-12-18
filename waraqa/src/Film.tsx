import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFonts } from "./fonts";
import { film, type Frame, gold, ink, type Lang, smooth } from "./kit";
import { Hook, Identity, Layout } from "./Book";
import { Bench, Reader, Scores, Text } from "./Reader";
import { Formats, Hardware, Packages, Web } from "./Release";
export function Film({ lang }: { lang: Lang }) {
  loadFonts();
  const { width: w, height: h, fps } = useVideoConfig(),
    t = useCurrentFrame() / fps,
    a = lang === "ar",
    c = film[lang].cue;
  const f: Frame = { w, h, p: w < h, a, t, c, dir: a ? "rtl" : "ltr", L: (ar, en) => a ? ar : en };
  const acts: [number, React.FC<Frame>][] = [
    [0, Hook],
    [c.brand, Identity],
    [c.layout, Layout],
    [c.network, Reader],
    [c.text, Text],
    [c.test, Bench],
    [c.score, Scores],
    [c.size, Hardware],
    [c.export, Formats],
    [c.code, Packages],
    [c.web, Web],
  ];
  return (
    <AbsoluteFill style={{ background: ink, overflow: "hidden" }}>
      {acts.map(([s, Scene], i) => {
        // A sheet sweeps across the binding, with a narrow brass leading edge.
        if (t < s - .35 || t >= (acts[i + 1]?.[0] ?? Infinity) + .35) return null;
        const r = i === 0 ? 1 : smooth(t, s - .32, .63);
        const fromLeft = (i % 2 === 0) === a;
        const edge = fromLeft ? r * 112 - 6 : 106 - r * 112;
        const poly = fromLeft
          ? "polygon(0 0," + (edge + 6) + "% 0," + (edge - 6) + "% 100%,0 100%)"
          : "polygon(" + (edge + 6) + "% 0,100% 0,100% 100%," + (edge - 6) + "% 100%)";
        return (
          <AbsoluteFill key={i} style={{ clipPath: r < 1 ? poly : undefined }}>
            <Scene {...f} />
            {r < 1 && (
              <div
                style={{
                  position: "absolute",
                  top: "-50%",
                  height: "200%",
                  width: 10,
                  left: fromLeft ? "calc(" + edge + "% - 10px)" : edge + "%",
                  background: gold,
                  transform: "rotate(" + Math.atan(w * .12 / h) + "rad)",
                }}
              />
            )}
          </AbsoluteFill>
        );
      })}
      <Html5Audio src={staticFile("audio/" + lang + ".wav")} />
    </AbsoluteFill>
  );
}
