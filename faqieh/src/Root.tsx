import React from "react";
import { Composition } from "remotion";
import { FPS } from "./lib/motion";
import type { Lang } from "./lib/timeline";
import type { Shape } from "./main/context";
import { MainFilm } from "./main/MainFilm";
import { mainTimeline } from "./main/plan";
import { Lab } from "./lab/Lab";
import { StyleFrame } from "./style/StyleFrames";
import { FeatureStyle } from "./features/StyleFrames";
import { Feature1, feature1Duration } from "./features/f1/Film1";
import { Feature2, feature2Duration } from "./features/f2/Film2";
import { Feature3, feature3Duration } from "./features/f3/Film3";
import { Feature4, feature4Duration } from "./features/f4/Film4";
import { Feature5, feature5Duration } from "./features/f5/Film5";
import { Feature6, feature6Duration } from "./features/f6/Film6";
import { Feature7, feature7Duration } from "./features/f7/Film7";
import { Feature10, feature10Duration } from "./features/f10/Film10";
import { Feature12, feature12Duration } from "./features/f12/Film12";
import { McpFilm, mcpDuration } from "./mcp/McpFilm";
import { TutFilm, tutDuration } from "./tut/TutFilm";
import { Feature9, feature9Duration } from "./features/f9/Film9";
import { Feature11, feature11Duration } from "./features/f11/Film11";
import { Feature8, feature8Duration } from "./features/f8/Film8";
import { Film } from "./v2/Film";
import { makeWarp } from "./v2/pace";
import { filmTimeline } from "./v2/plan";
import { MashayikhFilm } from "./mashayikh/Film";
import { mashayikhTimeline } from "./mashayikh/plan";
import { SPECS } from "./mashayikh/spec";
import { Thumb } from "./thumbs/Thumb";
import { ThumbFeature } from "./thumbs/ThumbFeature";
import { ThumbMcp } from "./thumbs/ThumbMcp";
import { ThumbTut } from "./thumbs/ThumbTut";

const SHAPES: [Shape, number, number][] = [
  ["16x9", 1920, 1080],
  ["9x16", 1080, 1920],
  ["4x5", 1080, 1350],
];
const LANGS: Lang[] = ["ar", "en"];

// Main-<lang>-<shape>[-notext]: the launch film, with or without on-screen words.
export const RemotionRoot: React.FC = () => (
  <>
    {/* the MCP film's YouTube thumbnails (stills) */}
    {LANGS.map((lang) => (
      <Composition key={`ThumbMcp-${lang}`} id={`ThumbMcp-${lang}`} component={ThumbMcp} width={1920} height={1080} fps={FPS} durationInFrames={1} defaultProps={{ lang }} />
    ))}
    {/* the desktop tutorial's YouTube thumbnails (stills) */}
    {LANGS.map((lang) => (
      <Composition key={`ThumbTut-${lang}`} id={`ThumbTut-${lang}`} component={ThumbTut} width={1920} height={1080} fps={FPS} durationInFrames={1} defaultProps={{ lang }} />
    ))}
    {/* the feature films' YouTube Shorts thumbnails (stills) */}
    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((film) => (
      <Composition key={`ThumbFeature-${film}`} id={`ThumbFeature-${film}`} component={ThumbFeature} width={1080} height={1920} fps={FPS} durationInFrames={1} defaultProps={{ film }} />
    ))}
    {/* the main film's YouTube thumbnails (stills): Thumb-<lang>-<shape>, -plain without the portraits */}
    {LANGS.flatMap((lang) =>
      (["16x9", "9x16"] as const).flatMap((shape) =>
        [true, false].map((faces) => (
          <Composition
            key={`Thumb-${lang}-${shape}${faces ? "" : "-plain"}`}
            id={`Thumb-${lang}-${shape}${faces ? "" : "-plain"}`}
            component={Thumb}
            width={shape === "16x9" ? 1920 : 1080}
            height={shape === "16x9" ? 1080 : 1920}
            fps={FPS}
            durationInFrames={1}
            defaultProps={{ lang, shape, faces }}
          />
        )),
      ),
    )}
    {LANGS.flatMap((lang) =>
      SHAPES.flatMap(([shape, width, height]) =>
        [true, false].map((text) => (
          <Composition
            key={`Main-${lang}-${shape}${text ? "" : "-notext"}`}
            id={`Main-${lang}-${shape}${text ? "" : "-notext"}`}
            component={MainFilm}
            width={width}
            height={height}
            fps={FPS}
            durationInFrames={Math.ceil(mainTimeline(lang).duration * FPS)}
            defaultProps={{ lang, shape, text }}
          />
        )),
      ),
    )}
    {LANGS.flatMap((lang) =>
      SHAPES.flatMap(([shape, width, height]) =>
        [true, false].map((text) => (
          <Composition
            key={`Film-${lang}-${shape}${text ? "" : "-notext"}`}
            id={`Film-${lang}-${shape}${text ? "" : "-notext"}`}
            component={Film}
            width={width}
            height={height}
            fps={FPS}
            durationInFrames={Math.ceil(makeWarp(filmTimeline(lang)).duration * FPS)}
            defaultProps={{ lang, shape, text }}
          />
        )),
      ),
    )}
    {/* the مشايخ films, Arabic, 9:16: the generic one (Mashayikh-ar-9x16) and one per speaker (Mashayikh-<id>-9x16) */}
    {SPECS.map((spec) => (
      <Composition
        key={`Mashayikh-${spec.key}-9x16`}
        id={`Mashayikh-${spec.key}-9x16`}
        component={MashayikhFilm}
        width={1080}
        height={1920}
        fps={FPS}
        durationInFrames={Math.ceil(mashayikhTimeline(spec).duration * FPS)}
        defaultProps={{ lang: "ar" as const, shape: "9x16" as const, text: true, spec: spec.key }}
      />
    ))}
    {/* the feature films: Feature<n>-<shape>, Arabic, with on-screen words */}
    {([["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const).map(([shape, width, height]) => (
      <Composition key={`Feature1-${shape}`} id={`Feature1-${shape}`} component={Feature1} width={width} height={height} fps={FPS} durationInFrames={Math.ceil(feature1Duration() * FPS)} defaultProps={{ shape }} />
    ))}
    {([["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const).map(([shape, width, height]) => (
      <Composition key={`Feature2-${shape}`} id={`Feature2-${shape}`} component={Feature2} width={width} height={height} fps={FPS} durationInFrames={Math.ceil(feature2Duration() * FPS)} defaultProps={{ shape }} />
    ))}
    {([["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const).map(([shape, width, height]) => (
      <Composition key={`Feature3-${shape}`} id={`Feature3-${shape}`} component={Feature3} width={width} height={height} fps={FPS} durationInFrames={Math.ceil(feature3Duration() * FPS)} defaultProps={{ shape }} />
    ))}
    {([["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const).map(([shape, width, height]) => (
      <Composition key={`Feature4-${shape}`} id={`Feature4-${shape}`} component={Feature4} width={width} height={height} fps={FPS} durationInFrames={Math.ceil(feature4Duration() * FPS)} defaultProps={{ shape }} />
    ))}
    {([["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const).map(([shape, width, height]) => (
      <Composition key={`Feature5-${shape}`} id={`Feature5-${shape}`} component={Feature5} width={width} height={height} fps={FPS} durationInFrames={Math.ceil(feature5Duration() * FPS)} defaultProps={{ shape }} />
    ))}
    {([["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const).map(([shape, width, height]) => (
      <Composition key={`Feature6-${shape}`} id={`Feature6-${shape}`} component={Feature6} width={width} height={height} fps={FPS} durationInFrames={Math.ceil(feature6Duration() * FPS)} defaultProps={{ shape }} />
    ))}
    {([["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const).map(([shape, width, height]) => (
      <Composition key={`Feature7-${shape}`} id={`Feature7-${shape}`} component={Feature7} width={width} height={height} fps={FPS} durationInFrames={Math.ceil(feature7Duration() * FPS)} defaultProps={{ shape }} />
    ))}
    {([["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const).map(([shape, width, height]) => (
      <Composition key={`Feature8-${shape}`} id={`Feature8-${shape}`} component={Feature8} width={width} height={height} fps={FPS} durationInFrames={Math.ceil(feature8Duration() * FPS)} defaultProps={{ shape }} />
    ))}
    {([["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const).map(([shape, width, height]) => (
      <Composition key={`Feature9-${shape}`} id={`Feature9-${shape}`} component={Feature9} width={width} height={height} fps={FPS} durationInFrames={Math.ceil(feature9Duration() * FPS)} defaultProps={{ shape }} />
    ))}
    {([["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const).map(([shape, width, height]) => (
      <Composition key={`Feature10-${shape}`} id={`Feature10-${shape}`} component={Feature10} width={width} height={height} fps={FPS} durationInFrames={Math.ceil(feature10Duration() * FPS)} defaultProps={{ shape }} />
    ))}
    {([["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const).map(([shape, width, height]) => (
      <Composition key={`Feature11-${shape}`} id={`Feature11-${shape}`} component={Feature11} width={width} height={height} fps={FPS} durationInFrames={Math.ceil(feature11Duration() * FPS)} defaultProps={{ shape }} />
    ))}
    {([["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const).map(([shape, width, height]) => (
      <Composition key={`Feature12-${shape}`} id={`Feature12-${shape}`} component={Feature12} width={width} height={height} fps={FPS} durationInFrames={Math.ceil(feature12Duration() * FPS)} defaultProps={{ shape }} />
    ))}
    {/* the MCP setup film (docs/script-mcp.md): Mcp-<lang>, 16:9 */}
    {LANGS.map((lang) => (
      <Composition key={`Mcp-${lang}`} id={`Mcp-${lang}`} component={McpFilm} width={1920} height={1080} fps={FPS} durationInFrames={Math.ceil(mcpDuration(lang) * FPS)} defaultProps={{ lang }} />
    ))}
    {LANGS.map((lang) => (
      <Composition key={`Mcp-${lang}-debug`} id={`Mcp-${lang}-debug`} component={McpFilm} width={1920} height={1080} fps={FPS} durationInFrames={Math.ceil(mcpDuration(lang) * FPS)} defaultProps={{ lang, debug: true }} />
    ))}
    {/* the desktop guide as a tutorial (data/tut/make_scripts.py): Tut-<lang>, 16:9 */}
    {(["ar", "en"] as const).map((lang) => (
      <Composition key={`Tut-${lang}`} id={`Tut-${lang}`} component={TutFilm} width={1920} height={1080} fps={FPS} durationInFrames={Math.max(60, Math.ceil(tutDuration(lang) * FPS))} defaultProps={{ lang }} />
    ))}
    {(["ar", "en"] as const).map((lang) => (
      <Composition key={`Tut-${lang}-debug`} id={`Tut-${lang}-debug`} component={TutFilm} width={1920} height={1080} fps={FPS} durationInFrames={Math.max(60, Math.ceil(tutDuration(lang) * FPS))} defaultProps={{ lang, debug: true }} />
    ))}
    {/* the feature films' style frames (film 1): FStyle-<shot>-<shape> */}
    {(["open", "type", "typo", "answer"] as const).flatMap((shot) =>
      ([["9x16", 1080, 1920], ["4x5", 1080, 1350]] as const).map(([shape, width, height]) => (
        <Composition key={`FStyle-${shot}-${shape}`} id={`FStyle-${shot}-${shape}`} component={FeatureStyle} width={width} height={height} fps={FPS} durationInFrames={1} defaultProps={{ shot }} />
      )),
    )}
    {(["night", "sunlit", "geometry"] as const).flatMap((dir) =>
      (["hook", "hero"] as const).map((shot) => (
        <Composition key={`Style-${dir}-${shot}`} id={`Style-${dir}-${shot}`} component={StyleFrame} width={1920} height={1080} fps={FPS} durationInFrames={1} defaultProps={{ dir, shot }} />
      )),
    )}
    {["media-menu", "media-note", "media-4748", "study", "m-search", "m-study", "m-study-search", "m-series", "m-resume", "m-devices"].map((id) => (
      <Composition key={`Lab-page-${id}`} id={`Lab-page-${id}`} component={Lab} width={1920} height={1080} fps={FPS} durationInFrames={1} defaultProps={{ mode: "flat" as const, id }} />
    ))}
    {(["flat", "zoom", "tilt"] as const).map((mode) => (
      <Composition key={`Lab-${mode}`} id={`Lab-${mode}`} component={Lab} width={1920} height={1080} fps={FPS} durationInFrames={60} defaultProps={{ mode }} />
    ))}
  </>
);
