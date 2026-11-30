import React from "react";
import { AbsoluteFill, getRemotionEnvironment, Html5Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { loadFonts } from "../lib/fonts";
import { C } from "../theme";
import { FilmProvider, useFilm, type FilmProps } from "./context";
import { Hook } from "./scenes/Hook";
import { Outro } from "./scenes/Outro";
import { PhoneScene } from "./scenes/PhoneScene";
import { SFX_LEN, sfxFile, useSoundEvents } from "./sounds";

// Narration and sound design for the Studio preview; final renders are muted and mixed offline.
const AudioTrack: React.FC = () => {
  const { fps } = useVideoConfig();
  const { tl, lang } = useFilm();
  const sfx = useSoundEvents();
  return (
    <>
      {tl.order.map((c) => (
        <Sequence key={c.id} from={Math.round(c.start * fps)} durationInFrames={Math.ceil((c.dur + 0.2) * fps)}>
          <Html5Audio src={staticFile(`audio/vo/${lang}/${c.id}.wav`)} />
        </Sequence>
      ))}
      {sfx.map((e, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(e.t * fps))} durationInFrames={Math.ceil(((e.dur ?? e.fadeOut ?? SFX_LEN[e.name] ?? 12) + 0.1) * fps)}>
          <Html5Audio src={staticFile(sfxFile(e))} volume={e.vol} loop={e.loop} trimBefore={e.from ? Math.round(e.from * fps) : undefined} />
        </Sequence>
      ))}
    </>
  );
};

export const Film: React.FC<FilmProps> = (props) => {
  loadFonts();
  return (
    <FilmProvider {...props}>
      <AbsoluteFill style={{ background: C.ink, overflow: "hidden" }}>
        <Hook />
        <PhoneScene />
        <Outro />
        {/* renders are muted and mixed offline (scripts/mix_audio.py): the audio elements are for the Studio only */}
        {!getRemotionEnvironment().isRendering && <AudioTrack />}
      </AbsoluteFill>
    </FilmProvider>
  );
};
