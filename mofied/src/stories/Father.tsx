import React from "react";
import { AbsoluteFill, Freeze } from "remotion";
import { Icon } from "../film/parts/icons";
import { MediaScreen, Phone, media } from "../film/parts/app";
import { Lockup, Mark } from "../film/parts/Brand";
import { LATIN, UI } from "../lib/fonts";
import { clamp, ease, FPS, lerp, life, ramp, useStage } from "../lib/motion";
import { EndCard, headline, honey, ink, ivory, Paper, Touch, type SceneProps } from "./common";
import { Conversation, ShareSheet } from "./Messages";
import edit from "../../data/story-edit.json";

const { cues, audio, actions } = edit.father;
const original = media("2047");
const excerpt = { ...original, file: "stories/iyad.mp4", clipOffset: 21 + 2 / 3 };
const opening = { ...original, file: "stories/open.mp4", clipOffset: 0 };
const openingAt = actions.play;
const hold = actions.pause;

const Sender: React.FC<SceneProps> = ({ lang }) => {
  const { t, W, H, P, frame } = useStage();
  const ar = lang === "ar";
  const tall = H > 1500;
  const toButton = ramp(t, actions.share - 0.76, 0.65, ease.inOut);
  const toSheet = ramp(t, actions.share + 0.07, 0.58, ease.inOut);
  const toChat = ramp(t, actions.chat - 0.07, 0.72, ease.inOut);
  const payoff = ramp(t, audio.reveal - 0.42, 1.22, ease.inOut);
  const drop = ramp(t, actions.swap, 0.59, ease.inOut);
  const baseX = P ? W / 2 : ar ? 533 : W - 533;
  const baseY = P ? (tall ? 1209 : 842) : 552;
  const initial = (P ? (tall ? 1.34 : 1.03) : 1.02) + 0.055 * (1 - ramp(t, 0, 6.35, ease.linear));
  const chatScale = (tall ? 2.27 : P ? 2.19 : 2.01) + (P ? 0.16 : 0.2) * payoff;
  const zoom = lerp(lerp(lerp(initial, P ? 2.3 : 2.05, toButton), P ? 2.12 : 1.92, toSheet), chatScale, toChat);
  const x = lerp(baseX, W / 2, toButton);
  const chatY = (tall ? 374 : P ? 300 : 263) + (tall ? 6 : P ? 38 : 132) * payoff;
  const aim = lerp(lerp(lerp(426, 144, toButton), 557, toSheet), chatY, toChat);
  const y = lerp(baseY, H / 2, toButton) + (426 - aim) * zoom;
  const tick = clamp(frame, Math.round(audio.iyad * FPS), Math.round(hold * FPS));
  const which = t >= cues[2].start ? 2 : t >= cues[1].start ? 1 : 0;
  const cue = cues[which];
  const rise = ramp(t, cue.start - 0.16, 0.36);
  const openChat = ramp(t, actions.chat, 0.45, ease.inOut);
  // Let the listener think of his father before the camera moves to Share.
  const thoughtAt = audio.reason + (ar ? 3.6 : 2.56);
  const thought = t >= thoughtAt;
  const [setup, family] = cues[3][lang].split("… ");
  const reason = ar ? setup.replace(" في تطبيق", "\nفي تطبيق") : setup.replace(" clip on", " clip\non");
  const reasonAt = (thought ? thoughtAt : audio.reason) - 0.1;
  const reasonRise = ramp(t, reasonAt, 0.4);
  const headerFade = 1 - ramp(t, cues[2].end - 0.12, 0.24);
  const reasonFade = 1 - ramp(t, thought ? actions.share - 0.81 : thoughtAt - 0.27, 0.2);
  const caption = ar ? cue.ar.replace(/^فلا /, "لا ") : cue.en;
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: P ? W / 2 : ar ? 1342 : W - 1342,
          width: P ? 749 : 809,
          top: 0,
          transform: "translateX(-50%)",
          textAlign: "center",
          color: ink,
          opacity: 1 - ramp(t, actions.share - 0.79, 0.23),
        }}
      >
        <div
          style={{
            position: "absolute",
            width: "100%",
            top: P ? (tall ? 282 : 64) : 266,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            direction: ar ? "rtl" : "ltr",
            opacity: P ? headerFade || ramp(t, cues[2].end + 0.12, 0.28) : 1,
            gap: 19,
          }}
        >
          <Lockup lang={lang} size={P ? 54 : 70} />
          {P && headerFade > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 19, opacity: headerFade }}>
              <div style={{ height: 32, width: 1, background: "#81623977" }} />
              <span
                style={{
                  color: "#785635",
                  fontFamily: ar ? UI : LATIN,
                  fontSize: ar ? 35 : 31,
                  fontWeight: ar ? 600 : 500,
                }}
              >
                {ar ? "د. إياد قنيبي" : "Dr. Eyad Qunaibi"}
              </span>
            </div>
          )}
        </div>
        <div
          style={{
            ...headline(lang, ar ? (P ? 73 : 99) : P ? 60 : 73),
            position: "absolute",
            width: "100%",
            top: P ? (tall ? 459 : 231) : 523,
            transform: `translateY(calc(-50% + ${(1 - rise) * 19}px))`,
            opacity: clamp((which === 0 ? 0.77 : 0.23) + rise) * (1 - ramp(t, cue.end - 0.15, 0.15)),
          }}
        >
          {caption}
        </div>
        {t >= audio.reason - 0.1 && (
          <div
            style={{
              ...headline(lang, thought ? (ar ? (P ? 80 : 105) : P ? 64 : 84) : ar ? (P ? 63 : 78) : P ? 54 : 67),
              position: "absolute",
              width: "100%",
              top: P ? (tall ? 471 : 223) : 535,
              transform: `translateY(calc(-50% + ${(1 - reasonRise) * 17}px))`,
              opacity: reasonRise * reasonFade,
              color: thought ? "#78502a" : ink,
            }}
          >
            {thought ? family : reason + "…"}
          </div>
        )}
        {!P && (
          <div
            style={{
              position: "absolute",
              width: "100%",
              top: 721,
              opacity: headerFade,
              color: "#85613a",
              fontFamily: ar ? UI : LATIN,
              fontSize: ar ? 43 : 37,
              fontWeight: ar ? 600 : 500,
            }}
          >
            {ar ? "د. إياد قنيبي" : "Dr. Eyad Qunaibi"}
          </div>
        )}
      </div>
      <Phone
        s={zoom}
        cx={x + (ar ? 1 : -1) * drop * W * 1.05}
        cy={y}
        ry={(ar ? 1 : -1) * 7 * (1 - toButton)}
        tone={t >= actions.chat + 0.22 ? "dark" : "light"}
        rtl={ar}
        opacity={1 - drop}
      >
        {openChat < 1 && (
          <>
            <Freeze frame={tick}>
              <MediaScreen
                m={excerpt}
                lang={lang}
                minutes={14}
                videoFrom={audio.iyad}
                t={tick / FPS}
                share
                videoHeight={734}
              />
            </Freeze>
            <AbsoluteFill
              style={{ background: "#090603", opacity: 0.31 * life(t, hold, actions.share - 0.36, 0.52, 0.48) }}
            />
            <Touch at={hold} x={195} y={430} />
            {t >= hold && (
              <div
                style={{
                  position: "absolute",
                  left: 162,
                  top: 394,
                  width: 69,
                  height: 69,
                  display: "grid",
                  placeItems: "center",
                  background: "#0008",
                  borderRadius: "50%",
                  opacity: ramp(t, hold, 0.18),
                }}
              >
                <Icon name="play" size={29} fill="white" />
              </div>
            )}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "radial-gradient(circle at 154px 99px,transparent 27px, #0008 95px)",
                opacity: life(t, actions.share - 0.67, actions.share + 0.37, 0.35, 0.26),
              }}
            />
            <Touch at={actions.share} x={154} y={99} />
            {t >= actions.share + 0.05 && <ShareSheet lang={lang} />}
          </>
        )}
        {openChat > 0 && (
          <AbsoluteFill style={{ zIndex: 10, transform: `translateX(${(1 - openChat) * (ar ? -100 : 100)}%)` }}>
            <Conversation lang={lang} />
          </AbsoluteFill>
        )}
      </Phone>
    </>
  );
};

const Recipient: React.FC<SceneProps> = ({ lang }) => {
  const { t, W, H, P } = useStage();
  const ar = lang === "ar";
  const tall = H > 1500;
  const arrive = ramp(t, actions.swap, 0.64, ease.inOut);
  const focus = ramp(t, actions.link - 0.54, 0.54, ease.inOut);
  const expand = ramp(t, actions.link + 0.08, 0.68, ease.inOut);
  const reframe = ramp(t, actions.link + 0.22, 0.88, ease.inOut);
  const fade = ramp(t, audio.close - 0.36, 0.49, ease.inOut);
  const sideX = P ? W / 2 : ar ? W - 515 : 515;
  const sideY = P ? (tall ? 1140 : 793) : H / 2;
  const zoom = lerp(
    lerp(tall ? 1.39 : P ? 1.18 : 1.045, P ? 2.06 : 1.86, focus),
    P ? (tall ? 1.62 : 1.35) : 1.06,
    reframe,
  );
  const y = lerp(sideY, H / 2, focus) + (426 - (P ? 314 : 272)) * zoom * focus * (1 - reframe);
  const x = lerp(sideX, W / 2, focus) + (ar ? -1 : 1) * (1 - arrive) * W * 1.05;
  const indent = ar ? 20 : 57;
  const closing = ramp(t, audio.close - 0.13, 0.52);
  const split = lang === "ar" ? 2 : 4;
  const closingWords = cues[6][lang].split(" ");
  const words = [closingWords.slice(0, split).join(" "), closingWords.slice(split).join(" ")];
  const more = ramp(t, audio.close + (ar ? 1.18 : 1.25), 0.46);
  const onDad = ramp(t, actions.swap + 0.22, 0.41);
  return (
    <AbsoluteFill style={{ opacity: ramp(t, actions.swap, 0.52) }}>
      <Paper dark />
      {focus < 1 && (
        <div
          style={{
            ...headline(lang, ar ? (P ? 82 : 108) : P ? 65 : 85),
            color: honey,
            textAlign: "center",
            position: "absolute",
            left: P ? W / 2 : ar ? 547 : W - 547,
            top: P ? (tall ? 388 : 150) : H / 2,
            width: P ? 785 : 770,
            transform: `translate(-50%,calc(-50% + ${22 * (1 - onDad)}px))`,
            opacity: onDad * (1 - ramp(t, actions.link - 0.58, 0.28)),
          }}
        >
          {ar ? "على هاتف أبيه" : "On his dad’s phone"}
        </div>
      )}
      {fade < 1 && (
        <Phone cx={x} cy={y + 76 * fade} s={zoom} opacity={arrive * (1 - fade)} rtl={ar}>
          {expand < 1 && <Conversation lang={lang} incoming />}
          {expand > 0 && (
            <AbsoluteFill
              style={{
                background: "#090909",
                overflow: "hidden",
                opacity: ramp(t, actions.link + 0.08, 0.19, ease.inOut),
                clipPath: `inset(${193 * (1 - expand)}px ${indent * (1 - expand)}px ${567 * (1 - expand)}px ${(77 - indent) * (1 - expand)}px round ${17 * (1 - expand)}px)`,
              }}
            >
              {t >= openingAt && (
                <MediaScreen m={opening} lang={lang} minutes={20} videoFrom={openingAt} t={t} share videoHeight={734} />
              )}
              <AbsoluteFill
                style={{
                  display: "grid",
                  placeItems: "center",
                  background: "#0b0b0b",
                  opacity: 1 - ramp(t, openingAt + 0.19, 0.27),
                }}
              >
                <Mark
                  size={lerp(30, 80, expand)}
                  color={ivory}
                  style={{
                    transform: `translate(${(ar ? 18.5 : -18.5) * (1 - expand)}px,${-187 * (1 - expand)}px)`,
                  }}
                />
              </AbsoluteFill>
            </AbsoluteFill>
          )}
        </Phone>
      )}
      {closing > 0 && (
        <div
          style={{
            position: "absolute",
            opacity: 1 - ramp(t, audio.share - 0.44, 0.24, ease.inOut),
            top: tall ? 805 : H / 2,
            left: "50%",
            transform: "translate(-50%,-50%)",
            width: P ? 784 : 1400,
            ...headline(lang, ar ? (P ? 104 : 145) : P ? 73 : 96),
            textAlign: "center",
            color: ivory,
          }}
        >
          <div style={{ opacity: closing, transform: `translateY(${(1 - closing) * 32}px)` }}>{words[0]}</div>
          <div
            style={{
              opacity: more,
              transform: `translateY(${(1 - more) * 32}px)`,
              color: honey,
              marginTop: ar ? 6 : 14,
            }}
          >
            {words[1]}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const Father: React.FC<SceneProps> = ({ lang }) => {
  const { t } = useStage();
  return (
    <>
      {t < actions.swap + 0.64 && (
        <>
          <Paper />
          <Sender lang={lang} />
        </>
      )}
      {t >= actions.swap && t < audio.share + 0.18 && <Recipient lang={lang} />}
      {t >= audio.share - 0.3 && (
        <EndCard lang={lang} start={audio.share - 0.16} nameAt={audio.name} line={cues[7][lang]} />
      )}
    </>
  );
};
