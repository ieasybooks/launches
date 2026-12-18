import React from "react";
import { AbsoluteFill, Html5Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { loadFonts } from "../lib/fonts";
import { FilmProvider, useFilm, type FilmProps } from "./context";
import { Backdrop } from "./scenes/Backdrop";
import { Devices, End, Free, Gallery } from "./scenes/Finale";
import { Night } from "./scenes/Night";
import { Room } from "./scenes/Room";
import { Study } from "./scenes/Study";
import { SFX_LEN, useSoundEvents } from "./sounds";

const AudioTrack: React.FC = () => {
  const { fps } = useVideoConfig();
  const { tl, lang, warp } = useFilm();
  const sfx = useSoundEvents();
  // everything is timed in picture time: each sound starts where its moment is shown. A sound keeps its own natural
  // length, except a bed that lasts until a given moment; the narration and the sheikh play at their natural speed.
  return (
    <>
      {tl.order.map((c) => (
        <Sequence key={c.id} from={Math.round(warp.out(c.start) * fps)} durationInFrames={Math.ceil((warp.out(c.end) - warp.out(c.start) + 0.2) * fps)}>
          <Html5Audio src={staticFile(c.id.startsWith("@") ? `audio/inserts/main/${c.id.slice(1)}.wav` : `audio/vo/main/${lang}/${c.id}.wav`)} />
        </Sequence>
      ))}
      {sfx.map((e, i) => (
        <Sequence
          key={i}
          from={Math.max(0, Math.round(warp.out(e.t) * fps))}
          durationInFrames={Math.ceil(((e.fadeOut !== undefined ? warp.out(e.t + e.fadeOut) - warp.out(e.t) : SFX_LEN[e.name] ?? 1) + 0.1) * fps)}
        >
          <Html5Audio src={staticFile(`audio/sfx/${e.name}.wav`)} volume={e.fadeIn ? (f) => e.vol * Math.min(1, f / (e.fadeIn! * fps)) : e.vol} loop={e.loop} />
        </Sequence>
      ))}
    </>
  );
};

/** The launch film: night while the viewer is lost, the sunlit study once Faqieh appears. */
export const Film: React.FC<FilmProps> = (props) => {
  loadFonts();
  return (
    <FilmProvider {...props}>
      <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
        <Backdrop />
        <End />
        <Free />
        <Devices />
        <Study />
        <Gallery />
        <Room />
        <Night />
        <AudioTrack />
      </AbsoluteFill>
    </FilmProvider>
  );
};
