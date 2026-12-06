import React from "react";
import { AbsoluteFill, getRemotionEnvironment, Html5Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { useFontsReady } from "../lib/fonts";
import { ease, ramp, useStage } from "../lib/motion";
import { FilmProvider, useFilm } from "./context";
import { Outro, Free } from "./scenes/Outro";
import { Post } from "./scenes/Post";
import { Stage } from "./scenes/Stage";
import { Steps } from "./scenes/Steps";
import { Heads, Opening } from "./scenes/Words";
import { SFX_LEN, sfxFile, useSoundEvents } from "./sounds";
import { NIGHT, PAPER } from "./theme";

// Islam in 200 Q&A: the first app, and the same app today. Arabic, 9:16.
//   2022       the year and the first app's mark; its name over the 2022 app; its book; its installs
//   the post   the channel's announcement: «هناك مجال للتحسين دائما!», and its first request, to improve the design
//   steps      the projects that came after, climbing from the first one, then falling away
//   the change question 1 stays on the phone while the 2022 page becomes the 2026 page: the chrome leaves, the
//              lesson rises into the app's player (the sheikh reads the answer), the words settle, night falls
//   the tour   download, save, search, continue
//   the end    free; the 2022 icon becomes the 2026 icon, the stores as they are named, the website

// Narration, the sheikh and sound design for the Studio preview; final renders are muted and mixed offline.
const AudioTrack: React.FC = () => {
  const { fps } = useVideoConfig();
  const { tl } = useFilm();
  const sfx = useSoundEvents();
  return (
    <>
      {tl.order.map((c) => (
        <Sequence key={c.id} from={Math.round(c.start * fps)} durationInFrames={Math.ceil((c.dur + 0.2) * fps)}>
          <Html5Audio src={staticFile(`audio/vo/ar/${c.id}.wav`)} />
        </Sequence>
      ))}
      {sfx.map((e, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(e.t * fps))} durationInFrames={Math.ceil(((e.dur ?? e.fadeOut ?? SFX_LEN[e.name] ?? 8) + 0.1) * fps)}>
          <Html5Audio src={staticFile(sfxFile(e))} volume={e.vol} loop={e.loop} trimBefore={e.from !== undefined ? Math.round(e.from * fps) : undefined} />
        </Sequence>
      ))}
    </>
  );
};

/** The paper the film is on; night falls down it with the app's night. */
const Ground: React.FC = () => {
  const { T } = useFilm();
  const { t } = useStage();
  const k = ramp(t, T.nightWord - 0.3, 1.3, ease.linear);
  const edge = 0.3;
  const at = -edge + k * (1 + 2 * edge);
  const mask = `linear-gradient(to bottom, #000 ${(at - edge) * 100}%, transparent ${(at + edge) * 100}%)`;
  return (
    <>
      <AbsoluteFill style={{ background: PAPER }} />
      {k > 0 && <AbsoluteFill style={{ background: NIGHT, WebkitMaskImage: k < 1 ? mask : undefined, maskImage: k < 1 ? mask : undefined }} />}
      <AbsoluteFill style={{ background: `radial-gradient(120% 90% at 50% 46%, rgba(26,20,14,0) 55%, rgba(26,20,14,${0.08 + 0.12 * k}) 100%)` }} />
    </>
  );
};

export const Film: React.FC = () => {
  const ready = useFontsReady();
  return (
    <FilmProvider>
      <AbsoluteFill style={{ background: PAPER, overflow: "hidden" }}>
        {ready && (
          <>
            <Ground />
            <Opening />
            <Steps />
            <Heads />
            <Stage />
            {/* the post arrives over the leaving phone */}
            <Post />
            <Free />
            <Outro />
          </>
        )}
        {/* renders are muted and mixed offline (scripts/mix_audio.py): the audio elements are for the Studio only */}
        {!getRemotionEnvironment().isRendering && <AudioTrack />}
      </AbsoluteFill>
    </FilmProvider>
  );
};
