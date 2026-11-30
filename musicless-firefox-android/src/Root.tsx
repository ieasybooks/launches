import React from "react";
import { Composition } from "remotion";
import { Film } from "./film/Film";
import { FPS } from "./lib/motion";
import { buildTimeline, type Lang } from "./lib/timeline";
import { Measure } from "./Measure";

// 9:16 (Shorts, Reels, TikTok, stories, WhatsApp status), in both languages.
const LANGS: Lang[] = ["en", "ar"];

export const RemotionRoot: React.FC = () => (
  <>
    {LANGS.map((lang) => (
      <Composition
        key={lang}
        id={`FirefoxSetup-${lang}-9x16`}
        component={Film}
        width={1080}
        height={1920}
        fps={FPS}
        durationInFrames={Math.ceil(buildTimeline(lang).duration * FPS)}
        defaultProps={{ lang }}
      />
    ))}
    <Composition id="Measure" component={Measure} width={64} height={64} fps={FPS} durationInFrames={1} defaultProps={{ lang: "en" as Lang }} />
  </>
);
