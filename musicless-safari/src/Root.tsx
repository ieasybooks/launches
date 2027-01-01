import React from "react";
import { Composition } from "remotion";
import { Film } from "./film/Film";
import { FPS } from "./lib/motion";
import { buildTimeline, type Lang } from "./lib/timeline";
import { Measure } from "./Measure";

// 4:5 for the X and LinkedIn feeds and 9:16 for Shorts, Reels and Stories, in both languages.
const SHAPES = [["4x5", 1080, 1350], ["9x16", 1080, 1920]] as const;
const LANGS: Lang[] = ["en", "ar"];

export const RemotionRoot: React.FC = () => (
  <>
    {LANGS.flatMap((lang) =>
      SHAPES.map(([shape, width, height]) => (
        <Composition
          key={`MusiclessSafari-${lang}-${shape}`}
          id={`MusiclessSafari-${lang}-${shape}`}
          component={Film}
          width={width}
          height={height}
          fps={FPS}
          durationInFrames={Math.ceil(buildTimeline(lang).duration * FPS)}
          defaultProps={{ lang }}
        />
      )),
    )}
    <Composition id="Measure" component={Measure} width={64} height={64} fps={FPS} durationInFrames={1} defaultProps={{ lang: "en" as Lang }} />
  </>
);
