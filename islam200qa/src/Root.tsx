import React from "react";
import { Composition, Still } from "remotion";
import { MorphTest, StepFrame } from "./film/draft/Draft";
import { Film } from "./film/Film";
import { FPS } from "./lib/motion";
import { buildTimeline } from "./lib/timeline";
import { Measure } from "./Measure";

// The film: Arabic, 9:16 (1080 × 1920) and 4:5 (1080 × 1350). The first draft's review frames stay for checking the
// change alone.
const SHAPES = [["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const;

export const RemotionRoot: React.FC = () => (
  <>
    {SHAPES.map(([shape, width, height]) => (
      <Composition key={shape} id={`Islam200qa-ar-${shape}`} component={Film} width={width} height={height} fps={FPS} durationInFrames={Math.ceil(buildTimeline().duration * FPS)} />
    ))}
    <Composition id="Measure" component={Measure} width={64} height={64} fps={FPS} durationInFrames={1} />
    <Composition id="MorphTest" component={MorphTest} width={1080} height={1920} fps={FPS} durationInFrames={FPS * 10} />
    <Still id="Step" component={StepFrame} width={1080} height={1920} defaultProps={{ c: 0, v: 0, t: 0, n: 0, line: "" }} />
  </>
);
