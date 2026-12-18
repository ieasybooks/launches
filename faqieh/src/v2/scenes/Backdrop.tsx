import React from "react";
import { AbsoluteFill } from "remotion";
import { ease, ramp, useStage } from "../../lib/motion";
import { useFilm } from "../context";
import { Wall } from "./Room";

/** The sunlit study's one background, from the moment the light breaks to the end card. Every sunlit scene draws
 *  only its content over it, so crossfades never double the wall or its light. */
export const Backdrop: React.FC = () => {
  const { t } = useStage();
  const { T, W, H } = useFilm();
  if (t < T.light - 0.06) return null;
  const wall = ramp(t, T.light, 1.1, ease.inOut);
  const patch = ramp(t, T.light - 0.05, 0.7, ease.inOut);
  return (
    <AbsoluteFill>
      <Wall t={t} wall={wall} patch={patch} W={W} H={H} drift={-t * 7} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 62%, rgba(20,45,38,0.2) 100%)", opacity: wall }} />
    </AbsoluteFill>
  );
};
