import React from "react";
import { AbsoluteFill, Html5Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { loadFonts } from "../lib/fonts";
import { C } from "../theme";
import { MainProvider, useMain, type MainProps } from "./context";
import { Devices, Free, Outro } from "./scenes/Ending";
import { Hook } from "./scenes/Hook";
import { Search } from "./scenes/Search";
import { Study } from "./scenes/Study";
import { Turn } from "./scenes/Turn";
import { Wall } from "./scenes/Wall";
import { SFX_LEN, useSoundEvents } from "./sounds";

// Narration, the lesson's own audio and the sound design.
const AudioTrack: React.FC = () => {
  const { fps } = useVideoConfig();
  const { tl, lang } = useMain();
  const sfx = useSoundEvents();
  return (
    <>
      {tl.order.map((c) => (
        <Sequence key={c.id} from={Math.round(c.start * fps)} durationInFrames={Math.ceil((c.dur + 0.2) * fps)}>
          <Html5Audio src={staticFile(c.id.startsWith("@") ? `audio/inserts/main/${c.id.slice(1)}.wav` : `audio/vo/main/${lang}/${c.id}.wav`)} />
        </Sequence>
      ))}
      {sfx.map((e, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(e.t * fps))} durationInFrames={Math.ceil(((e.fadeOut ?? SFX_LEN[e.name] ?? 1) + 0.1) * fps)}>
          <Html5Audio src={staticFile(`audio/sfx/${e.name}.wav`)} volume={e.vol} loop={e.loop} />
        </Sequence>
      ))}
    </>
  );
};

export const MainFilm: React.FC<MainProps> = (props) => {
  loadFonts();
  return (
    <MainProvider {...props}>
      <AbsoluteFill style={{ background: C.paper, overflow: "hidden" }}>
        <Outro />
        <Free />
        <Devices />
        <Study />
        <Wall />
        <Search />
        <Turn />
        <Hook />
        <AudioTrack />
      </AbsoluteFill>
    </MainProvider>
  );
};
