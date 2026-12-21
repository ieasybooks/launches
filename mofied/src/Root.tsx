import React from "react";
import { Composition, Still } from "remotion";
import { Film } from "./film/Film";
import { FPS } from "./lib/motion";
import { buildTimeline, type Lang } from "./lib/timeline";
import { Story, STORIES, STORY_SHAPES, storyEdit } from "./stories/Story";
import { Thumbnail } from "./stories/Thumbnail";
import { Measure } from "./Measure";

const SHAPES = [
  ["16x9", 1920, 1080],
  ["9x16", 1080, 1920],
] as const;
const LANGS: Lang[] = ["ar", "en"];

export const RemotionRoot: React.FC = () => (
  <>
    {LANGS.flatMap((lang) =>
      SHAPES.map(([shape, width, height]) => {
        const id = `Mofied-${lang}-${shape}`;
        return (
          <React.Fragment key={id}>
            <Composition
              id={id}
              component={Film}
              width={width}
              height={height}
              fps={FPS}
              durationInFrames={Math.ceil(buildTimeline(lang).duration * FPS)}
              defaultProps={{ lang }}
            />
            <Still
              id={`Thumb-Mofied-launch-${lang}-${shape}`}
              component={Thumbnail}
              width={width}
              height={height}
              defaultProps={{ lang, film: "launch" }}
            />
          </React.Fragment>
        );
      }),
    )}
    {STORIES.flatMap((film) =>
      LANGS.flatMap((lang) =>
        STORY_SHAPES.map(([shape, width, height]) => {
          const id = `Mofied-${film}-${lang}-${shape}`;
          const props = { width, height, defaultProps: { lang, film } };
          return (
            <React.Fragment key={id}>
              <Composition
                {...props}
                id={id}
                component={Story}
                fps={FPS}
                durationInFrames={Math.round(storyEdit[film].length * FPS)}
              />
              <Still {...props} id={`Thumb-${id}`} component={Thumbnail} />
            </React.Fragment>
          );
        }),
      ),
    )}
    <Composition
      id="Measure"
      component={Measure}
      width={64}
      height={64}
      fps={FPS}
      durationInFrames={1}
      defaultProps={{ lang: "ar" as Lang }}
    />
  </>
);
