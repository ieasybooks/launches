import React from "react";
import { AbsoluteFill, Html5Audio, staticFile } from "remotion";
import { loadFonts } from "../lib/fonts";
import type { Lang } from "../lib/timeline";
import { Morning } from "./Morning";
import { Father } from "./Father";
import edit from "../../data/story-edit.json";

export const storyEdit = edit;
export const STORIES = ["morning", "father"] as const;
export const STORY_SHAPES = [
  ["9x16", 1080, 1920],
  ["4x5", 1080, 1350],
  ["16x9", 1920, 1080],
] as const;

export const Story: React.FC<{ lang: Lang; film: (typeof STORIES)[number] }> = ({ lang, film }) => {
  loadFonts();
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#f1efe8" }}>
      {film === "morning" ? <Morning lang={lang} /> : <Father lang={lang} />}
      <Html5Audio src={staticFile(`stories/${film}-${lang}.m4a`)} />
    </AbsoluteFill>
  );
};
