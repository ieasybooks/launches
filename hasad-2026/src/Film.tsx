import React from "react";
import { AbsoluteFill } from "remotion";
import { ease, ramp, useStage } from "./motion";
import { LangProvider, useLang } from "./parts/lang";
import { swing } from "./parts/Text";
import type { Lang } from "./copy";
import { Launches, T } from "./scenes/Launches";
import { Recap } from "./scenes/Recap";
import { Downloads, Faqieh, Mofied, Musicless, Readers } from "./scenes/slides";
import { Aljam3, ArabiTools, Baheth } from "./scenes/tools";
import { Free, Next, Words } from "./scenes/you";

type Cut = { id: string; dur: number; view: React.FC<{ t: number }>; pace?: number; turn?: "page" | "up" | "fold" };

/** `dur` runs from the moment a slide starts to come in to the moment the next one does; `pace` slows its own motion.
 *  Together they leave each slide about two and a half seconds of rest or more once its last part has landed. */
export const CUTS: Cut[] = [
  { id: "launches", dur: T.end, view: Launches },
  { id: "aljam3", dur: 6.4, view: Aljam3, pace: 0.9 },
  { id: "arabi", dur: 8.5, view: ArabiTools, pace: 0.9 },
  { id: "baheth", dur: 6.8, view: Baheth, pace: 0.9 },
  { id: "faqieh", dur: 10.2, view: Faqieh, pace: 0.9, turn: "fold" },
  { id: "mofied", dur: 5.6, view: Mofied, pace: 0.9 },
  { id: "musicless", dur: 5.5, view: Musicless, pace: 0.9, turn: "up" },
  { id: "free", dur: 6.5, view: Free, pace: 0.9 },
  { id: "downloads", dur: 7.2, view: Downloads, pace: 0.88 },
  { id: "readers", dur: 6.4, view: Readers, pace: 0.88 },
  { id: "words", dur: 7.7, view: Words, pace: 0.9 },
  { id: "recap", dur: 6.9, view: Recap, pace: 0.88 },
  { id: "next", dur: 6, view: Next, pace: 0.9 },
];
export const starts = CUTS.reduce<number[]>((a, c, i) => [...a, i ? a[i - 1] + CUTS[i - 1].dur : 0], []);
export const DURATION = CUTS.reduce((a, c) => a + c.dur, 0);
const TURN = 0.8;
const FOLD = 1.15;

/** How far slide `i` has moved aside for the next one. */
const off = (i: number, t: number) => (i < CUTS.length - 1 ? ramp(t, starts[i] + CUTS[i].dur, TURN, swing) : 0);

export const Film: React.FC<{ lang: Lang }> = ({ lang }) => (
  <LangProvider value={lang}>
    <Pages />
  </LangProvider>
);

const Pages: React.FC = () => {
  const { t, W, H } = useStage();
  const { f: side } = useLang();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {CUTS.map((c, i) => {
        const at = starts[i];
        const next = at + c.dur;
        const folds = CUTS[i + 1]?.turn === "fold";
        if (t < at || t >= next + (folds ? FOLD : TURN)) return null;
        if (c.turn === "fold")
          // it lies still under the page that folds away
          return (
            <AbsoluteFill key={c.id}>
              <AbsoluteFill style={side({ transform: `translateX(${off(i, t) * W * 0.22}px)` })}>
                <c.view t={(t - at) * (c.pace ?? 1)} />
              </AbsoluteFill>
            </AbsoluteFill>
          );
        const k = i ? ramp(t, at, TURN, swing) : 1;
        const out = folds ? 0 : off(i, t);
        const up = c.turn === "up";
        const nextUp = CUTS[i + 1]?.turn === "up";
        // slides turn like the pages of a book: the next one comes from the left in Arabic, from the right in English
        const f = folds ? ramp(t, next, FOLD, ease.inOutSine) : 0;
        return (
          <AbsoluteFill key={c.id} style={side({ zIndex: folds ? 1 : undefined, transformOrigin: "100% 50%", transform: f > 0 ? `perspective(${W * 2.8}px) rotateY(${f * 96}deg)` : undefined, backfaceVisibility: "hidden", clipPath: k < 1 ? (up ? `inset(${(1 - k) * 100}% 0 0 0)` : `inset(0 ${(1 - k) * 100}% 0 0)`) : undefined })}>
            <AbsoluteFill
              style={side({
                transform: `translate(${(up ? 0 : -(1 - k) * W * 0.22) + (nextUp ? 0 : out * W * 0.22)}px, ${(up ? (1 - k) * H * 0.22 : 0) - (nextUp ? out * H * 0.22 : 0)}px)`,
              })}
            >
              <c.view t={(t - at) * (c.pace ?? 1)} />
              {f > 0 ? <AbsoluteFill style={side({ background: `linear-gradient(to right, rgba(0,0,0,${0.1 * f}), rgba(0,0,0,${0.55 * f}))` })} /> : null}
            </AbsoluteFill>
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};
