import React from "react";
import { OffthreadVideo, Sequence, staticFile, useVideoConfig } from "remotion";
import { ease, ramp, track, useStage } from "../../lib/motion";
import { RECS } from "../../lib/timeline";
import { useFilm } from "../context";
import { Lesson } from "../lesson/Lesson";
import { Phone, Touch } from "../parts/Phone";
import { Tour } from "./Tour";

// The phone, from the first time it is seen to the last: the 2022 app on question 1, the page changing into the
// 2026 app one layer at a time (Lesson), then the tour at night (Tour). One camera places it throughout.

/** The player's box on the 2026 page (lesson-day: the video under the status bar). */
const PLAYER = { x: 0, y: 59, w: 393, h: 221 };

export const useCam = () => {
  const { T, L } = useFilm();
  const { t } = useStage();
  const v = L.v;
  // away = below the frame; in 4:5 the phone sits higher and runs off the frame's foot
  const away = L.H + 1030;
  return track(t, [
    { at: 0, dur: 0, X: 540, Y: away, s: 1.32 }, // below the frame
    { at: T.name - 0.4, dur: 1.1, X: 540, Y: v(1262, 922), s: 1.32 }, // the 2022 app, under its name
    { at: T.post - 0.75, dur: 0.85, X: 540, Y: away + 30, s: 1.32 }, // away for the post
    { at: T.back + 0.1, dur: 1.25, X: 540, Y: v(1180, 948), s: v(1.55, 1.45) }, // back, closer, for the change
    { at: T.free - 0.75, dur: 0.9, X: 540, Y: away + 100, s: v(1.55, 1.45) }, // away
  ]);
};

export const Stage: React.FC = () => {
  const { T, L } = useFilm();
  const { t } = useStage();
  const { fps } = useVideoConfig();
  const cam = useCam();
  if (cam.Y > L.H + 980) return null;

  // the 2022 page scrolls down to the lesson's video as the sheikh is named (and is back at the top when it returns);
  // in 4:5, where the frame shows less of the screen, further
  const scroll = t < T.step ? L.v(172, 235) * ramp(t, T.sheikh - 0.25, 1.1, ease.inOut) : 0;
  // «السؤال نفسه» / «والجواب نفسه»: each card is picked out as it's named, until the page starts to change
  const away = 1 - ramp(t, T.around - 0.1, 0.35, ease.inOut);
  const hiQ = ramp(t, T.question - 0.05, 0.35, ease.out) * away;
  const hiA = ramp(t, T.answer - 0.05, 0.35, ease.out) * away;
  const steps = {
    c: ramp(t, T.around - 0.05, 1.55, ease.linear),
    v: ramp(t, T.video - 0.1, 1.9, ease.linear),
    t: ramp(t, T.text - 0.05, 2.6, ease.linear),
    n: ramp(t, T.nightWord - 0.3, 1.3, ease.linear),
  };
  // the sheikh reads the answer's first words: each lights as he says it, and goes back as the text moves
  const back = 1 - ramp(t, T.text - 0.15, 0.4, ease.inOut);
  const lit = (i: number) => {
    const w = T.sheikhWords[i - 1];
    return w ? ramp(t, w[0] - 0.05, 0.16, ease.out) * back : 0;
  };
  // the lesson plays in the app's player (lesson 1's own video, at the recording's own time)
  const playing = Math.min(ramp(t, T.play + 0.06, 0.22, ease.out), 1 - ramp(t, T.sheikhEnd + 0.15, 0.4, ease.inOut));
  const videoFrom = Math.round((T.sheikhStart - RECS.sheikh.from) * fps);
  const tour = t >= T.tour - 0.15;

  return (
    <Phone cam={{ X: cam.X, Y: cam.Y, s: cam.s, fx: 196.5, fy: 426 }} rtl tone="light" screenBg="#000" airplane={ramp(t, T.offline - 0.1, 0.35, ease.inOut)}>
      {tour ? (
        <Tour />
      ) : (
        <>
          <Lesson {...steps} scroll={scroll} hiQ={hiQ} hiA={hiA} lit={lit} />
          {playing > 0 && (
            <div style={{ position: "absolute", left: PLAYER.x, top: PLAYER.y, width: PLAYER.w, height: PLAYER.h, overflow: "hidden", opacity: playing, background: "#000" }}>
              <Sequence from={videoFrom} layout="none">
                <OffthreadVideo src={staticFile("media/1/head.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </Sequence>
            </div>
          )}
          <Touch x={PLAYER.x + PLAYER.w / 2} y={PLAYER.y + PLAYER.h / 2} t={t} at={T.play} dark />
        </>
      )}
    </Phone>
  );
};
