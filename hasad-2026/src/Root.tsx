import React from "react";
import { Composition, Still } from "remotion";
import { DURATION, Film } from "./Film";
import { FPS } from "./motion";
import { LangProvider } from "./parts/lang";
import { Recap } from "./scenes/Recap";
import type { Lang } from "./copy";

const SHAPES = [["9x16", 1080, 1920], ["4x5", 1080, 1350], ["16x9", 1920, 1080]] as const;

/** The last card at rest, as an image to share. */
const Card: React.FC<{ lang: Lang }> = ({ lang }) => (
  <LangProvider value={lang}>
    <Recap t={60} />
  </LangProvider>
);

export const RemotionRoot: React.FC = () => (
  <>
    {(["ar", "en"] as const).flatMap((lang) =>
      SHAPES.map(([shape, width, height]) => (
        <React.Fragment key={lang + shape}>
          <Composition id={`Hasad-${lang}-${shape}`} component={Film} defaultProps={{ lang }} width={width} height={height} fps={FPS} durationInFrames={Math.round(DURATION * FPS)} />
          <Still id={`Card-${lang}-${shape}`} component={Card} defaultProps={{ lang }} width={width} height={height} />
        </React.Fragment>
      )),
    )}
  </>
);
