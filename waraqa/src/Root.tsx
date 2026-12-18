import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { film } from "./kit";
export const RemotionRoot: React.FC = () => (
  <>
    {(["ar", "en"] as const).flatMap((lang) =>
      [false, true].map((p) => (
        <Composition
          key={lang + String(p)}
          id={"Waraqa-" + lang + "-" + (p ? "9x16" : "16x9")}
          width={p ? 1080 : 1920}
          height={p ? 1920 : 1080}
          fps={film[lang].fps}
          durationInFrames={film[lang].frames}
          component={Film}
          defaultProps={{ lang }}
        />
      ))
    )}
  </>
);
