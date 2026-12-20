import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { HomeScreen, Phone } from "../film/parts/app";
import { Icon } from "../film/parts/icons";
import { Lockup, Mark } from "../film/parts/Brand";
import { LATIN, UI } from "../lib/fonts";
import { clamp, ease, lerp, ramp, rand, useStage } from "../lib/motion";
import { dir, EndCard, headline, honey, ivory, Touch, type SceneProps } from "./common";
import wave from "../data/qanaah-wave.json";
import edit from "../../data/story-edit.json";

const { cues, audio } = edit.morning;
const quoteLines = cues.filter((cue) => cue.start >= audio.qanaah && cue.start < audio.return);
const [thought, gratitude, , tagline] = cues.slice(-4);
const homeAt = audio.app - 0.44;
const openAt = audio.app + 1.2;
const photo = (name: string) => staticFile(`stories/photos/${name}.jpg`);

const Breakfast: React.FC<SceneProps & { back: boolean }> = ({ lang, back }) => {
  const { t, W, H, P } = useStage();
  const tall = H > 1500;
  const ar = lang === "ar";
  const local = back ? t - audio.return + 0.97 : t;
  const line = back ? (t < gratitude.start ? thought : gratitude) : cues[0];
  const title = line[lang];
  const reveal = ramp(t, line.start - 0.25, 0.62);
  const dim = back ? 0 : ramp(t, 1.75, 0.6);
  const zoom = back ? 1.095 - local * 0.013 : 1.01 + Math.min(4.5, t) * 0.027;
  const pos = P ? "44% 52%" : "50% 63%";
  return (
    <AbsoluteFill style={{ background: "#221b13", overflow: "hidden" }}>
      <Img
        src={photo("breakfast")}
        style={{
          width: W,
          height: H,
          objectFit: "cover",
          objectPosition: pos,
          transform: `scale(${zoom})`,
          transformOrigin: "35% 56%",
        }}
      />
      <AbsoluteFill
        style={{
          background: P
            ? "linear-gradient(180deg,rgba(17,12,7,.56),rgba(21,13,5,.54) 25%,rgba(30,17,2,.03) 55%,transparent)"
            : "linear-gradient(270deg,rgba(24,16,7,.86),rgba(28,18,7,.7) 36%,rgba(25,16,6,.54) 47%,transparent 70%)",
        }}
      />
      <AbsoluteFill
        style={{
          background: "linear-gradient(117deg,rgba(255,231,174,.24),transparent 40%)",
          opacity: back ? 0.94 : 0.43,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: P ? (tall ? 457 : 280) : 520,
          left: P ? W / 2 : 1410,
          width: P ? 752 : 804,
          transform: `translate(-50%,calc(-50% + ${22 * (1 - reveal)}px))`,
          ...headline(lang, ar ? (P ? 107 : 113) : P ? 78 : 81),
          textAlign: P ? "center" : ar ? "right" : "left",
          color: ivory,
          textShadow: "0 4px 30px rgba(28,17,5,.2)",
          opacity:
            clamp((back ? 0.38 : 0.88) + reveal) *
            (back ? (line === thought ? 1 - ramp(t, gratitude.start - 0.14, 0.14) : 1) : 1 - ramp(t, 2.04, 0.11)),
        }}
      >
        {title}
      </div>
      <AbsoluteFill style={{ background: "#100e0a", opacity: dim * 0.7 }} />
    </AbsoluteFill>
  );
};

// Leave the social feed visibly before showing the Mofied icon. The tap launches the lesson.
const Feed: React.FC<SceneProps> = ({ lang }) => {
  const { t, W, H, P } = useStage();
  const ar = lang === "ar";
  const tall = H > 1500;
  const enter = ramp(t, 1.82, 0.52, ease.outQuint);
  const exit = ramp(t, homeAt, 0.5, ease.inOut);
  const ready = ramp(t, homeAt + 0.25, 0.4);
  const open = ramp(t, openAt, 0.48, ease.inOut);
  const take = ramp(t, audio.qanaah - 0.48, 0.62, ease.inOut);
  const rise = ramp(t, 2.76, 0.3, ease.inOut) + ramp(t, 3.36, 0.32, ease.inOut);
  const cx = P ? W / 2 : ar ? 507 : W - 507;
  const cy = P ? (tall ? 1260 : 951) : H * 0.5;
  const reveal = ramp(t, 2.09, 0.15);
  const phoneScale = P ? (tall ? 1.48 : 1.29) : 1.08;
  const icon = 126;
  const labelX = P ? W / 2 : ar ? 1365 : 555;
  const labelY = P ? (tall ? 422 : 206) : 526;
  return (
    <AbsoluteFill>
      <Phone
        cx={lerp(cx, W / 2, take)}
        cy={lerp(cy + (1 - enter) * H - (tall ? 41 : 0) * exit, H / 2, take)}
        s={lerp(phoneScale - (P ? (tall ? 0.07 : 0.02) : 0) * exit, P ? 3.6 : 5.6, take)}
        ry={lerp(ar ? 9 : -9, 0, exit)}
        tone={exit > 0.55 && open < 0.6 ? "dark" : "light"}
        rtl={ar}
      >
        {exit > 0 && open < 1 && <HomeScreen lang={lang} icon={icon} iconOpacity={ready} />}
        {exit < 1 && (
          <AbsoluteFill
            style={{
              transform: `translateY(${-125 * exit}%) scale(${1 - exit * 0.4})`,
              borderRadius: 48 * exit,
              overflow: "hidden",
              background: "#151414",
            }}
          >
            {["holiday", "car", "terrace"].map((src, i) => (
              <AbsoluteFill key={src} style={{ transform: `translateY(${(i - rise) * 100}%)`, overflow: "hidden" }}>
                <Img
                  src={photo(src)}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: i === 1 ? "61% center" : "center",
                  }}
                />
                <AbsoluteFill style={{ background: "linear-gradient(#0005,transparent 37%,transparent 62%,#0007)" }} />
              </AbsoluteFill>
            ))}
            <div style={{ position: "absolute", bottom: 90, right: 18, display: "grid", gap: 20 }}>
              {(["heart", "comment", "share"] as const).map((name) => (
                <Icon key={name} name={name} size={30} stroke={1.75} />
              ))}
            </div>
          </AbsoluteFill>
        )}
        <Touch at={openAt - 0.1} x={196.5} y={426} />
        {open > 0 && (
          <AbsoluteFill
            style={{
              alignItems: "center",
              justifyContent: "center",
              background: "#12110f",
              clipPath: `inset(${((852 - icon) * (1 - open)) / 2}px ${((393 - icon) * (1 - open)) / 2}px round ${lerp(26, 55, open)}px)`,
            }}
          >
            <Mark size={lerp(icon * 0.6, 83, open)} color={ivory} />
          </AbsoluteFill>
        )}
      </Phone>
      {ready < 1 && (
        <div
          style={{
            position: "absolute",
            top: labelY,
            left: labelX,
            width: P ? 735 : 790,
            ...headline(lang, ar ? (P ? 92 : 111) : P ? 72 : 82),
            color: ivory,
            textAlign: "center",
            opacity: reveal * (1 - ramp(t, homeAt + 0.04, 0.22)),
            transform: `translate(-50%,calc(-50% + ${(1 - reveal) * 24}px))`,
          }}
        >
          {cues[1][lang]}
        </div>
      )}
      {ready > 0 && (
        <div
          style={{
            position: "absolute",
            top: labelY - (P ? 18 : 0),
            left: labelX,
            width: P ? 800 : 850,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: P ? 14 : 22,
            color: ivory,
            textAlign: "center",
            opacity: ready * (1 - ramp(t, audio.qanaah - 0.52, 0.29)),
            transform: `translate(-50%,calc(-50% + ${(1 - ready) * 18}px))`,
          }}
        >
          <div style={headline(lang, ar ? (P ? 87 : 105) : P ? 62 : 76)}>
            {ar ? (
              <>
                ثم فتحتَ <span style={{ color: honey }}>تطبيق مفيد.</span>
              </>
            ) : (
              <>
                Then you opened
                <br />
                the <span style={{ color: honey }}>Mofied app.</span>
              </>
            )}
          </div>
          <div
            style={{
              fontFamily: ar ? UI : LATIN,
              fontWeight: ar ? 600 : 500,
              fontSize: ar ? (P ? 49 : 55) : P ? 39 : 43,
              color: ivory,
            }}
          >
            {ar ? "مقاطع إسلامية قصيرة" : "Short Islamic clips"}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// Word onsets in the uncut recording, relative to the source file.
const beats = [
  [0.79, 1.58, 1.86, 2.06, 2.28, 2.82, 3.02],
  [3.5, 4.06, 4.57],
  [6.06, 6.47, 6.91, 7.57],
  [8.77, 9.48, 9.84, 10.02, 10.26, 10.91],
  [11.55, 11.94, 12.73, 13.13, 13.32, 13.72],
  [14.75, 15.17, 15.78, 16.11, 17.06, 17.65, 18.06],
  [19.02, 19.77],
];
const Quote: React.FC<SceneProps> = ({ lang }) => {
  const { t, H, W, P } = useStage();
  const u = t - audio.qanaah;
  const progress = clamp(u / 21.375);
  const ar = lang === "ar";
  const tall = H > 1500;
  const cy = tall ? 777 : H / 2;
  const index = Math.max(0, beats.filter(([start]) => start - 0.07 <= u).length - 1);
  const line = quoteLines[index];
  const from = beats[index][0] - 0.12;
  const entry = ramp(u, from, 0.48);
  const last = index === beats.length - 1;
  const next = last ? 20.93 : beats[index + 1][0] - 0.07;
  const show = 1 - ramp(u, next - 0.14, 0.14, ease.in);
  const transition = ramp(u, -0.05, 0.64, ease.inOut);
  const header = ramp(u, 0.36, 0.48);
  const textSize = P ? (index === 5 ? 74 : 92) : index === 5 ? 93 : 111;
  const span = P ? 716 : 1140;
  const y = cy + (ar ? 0 : P ? -150 : -112);
  const timing = beats[index];
  const accent = [1, 5].includes(index);
  return (
    <AbsoluteFill style={{ background: "#12110f", overflow: "hidden" }}>
      <Img
        src={photo("light")}
        style={{
          position: "absolute",
          inset: 0,
          objectFit: "cover",
          width: "100%",
          height: "100%",
          transform: `translateX(${progress * 4 - 2}%) scale(1.13)`,
          opacity: transition * 0.22,
        }}
      />
      <AbsoluteFill
        style={{
          background: `linear-gradient(${122 + progress * 6}deg, transparent 8%,#e2ac6224 19%, #c68e4f10 24%,transparent 35%, transparent 62%,#efb27210 68%,transparent 79%), radial-gradient(ellipse at 45% 50%,#17140f44, #100d0aab)`,
          opacity: transition,
        }}
      />
      {Array.from({ length: 22 }, (_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            top: (rand(i + 47) * 0.91 + 0.05) * H,
            left: W * rand(i + 172),
            width: 2 + (i % 4),
            height: 2 + (i % 4),
            borderRadius: "50%",
            background: "#ffdfb1",
            opacity: transition * (0.08 + 0.1 * Math.sin(u * 0.68 + i) ** 2),
            transform: `translate(${Math.sin(u * 0.34 + i) * 18}px,${-2 * u * (1 + (i % 3))}px)`,
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          top: lerp(H / 2, cy - (P ? 348 : 344), transition),
          left: W / 2,
          transform: "translate(-50%,-50%)",
          display: "flex",
          alignItems: "center",
          gap: 18,
          direction: dir(lang),
          whiteSpace: "nowrap",
          color: honey,
        }}
      >
        <Mark
          size={lerp(P ? 299 : 465, 56, transition)}
          color={ivory}
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            transform: "translate(-50%,-50%)",
            opacity: 1 - header,
          }}
        />
        <div style={{ opacity: header, display: "flex", alignItems: "center", gap: 18 }}>
          <Lockup lang={lang} size={68} color={ivory} />
          <div style={{ height: 34, width: 1, background: "#fffb" }} />
          <span style={{ fontFamily: ar ? UI : LATIN, fontSize: ar ? 50 : 42, fontWeight: ar ? 600 : 500 }}>
            {ar ? "القناعة" : "Contentment"}
          </span>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: W / 2,
          top: y,
          width: P ? 774 : 1470,
          ...headline("ar", ar ? textSize : P ? 55 : 68),
          textAlign: "center",
          color: ivory,
          opacity: entry * show,
          transform: `translate(-50%,calc(-50% + ${(1 - entry) * 23}px))`,
        }}
      >
        {line.ar.split(" ").map((word, i) => {
          const k = ramp(u, timing[i] - 0.08, 0.32);
          return (
            <React.Fragment key={i}>
              {i > 0 ? " " : null}
              <span
                style={{
                  opacity: 0.78 + 0.22 * k,
                  color: accent && i >= timing.length - (index === 1 ? 1 : 3) ? honey : ivory,
                }}
              >
                {word}
              </span>
            </React.Fragment>
          );
        })}
      </div>
      {!ar && (
        <div
          style={{
            position: "absolute",
            left: W / 2,
            top: cy + (P ? 78 : 60),
            width: P ? 756 : 1350,
            fontFamily: LATIN,
            fontWeight: 700,
            fontSize: P ? (index === 5 ? 55 : 60) : 68,
            lineHeight: 1.23,
            letterSpacing: "-.024em",
            textWrap: "balance",
            textAlign: "center",
            color: ivory,
            opacity: entry * show,
            transform: "translate(-50%,-50%)",
          }}
        >
          {line.en.replace("al-Bukhari", "al‑Bukhari")}
        </div>
      )}
      <div
        style={{
          position: "absolute",
          top: cy + (P ? 260 : 223),
          left: W / 2,
          transform: "translateX(-50%)",
          width: span,
          display: "flex",
          alignItems: "center",
          flexDirection: "column",
          gap: P ? 40 : 36,
          opacity: transition,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, direction: dir(lang), color: ivory }}>
          <Img
            src={staticFile("stories/qasim.jpg")}
            style={{ width: 63, height: 63, objectFit: "cover", borderRadius: "50%", border: "2px solid #ffebcf77" }}
          />
          <div style={{ fontFamily: ar ? UI : LATIN, fontWeight: ar ? 600 : 500, fontSize: ar ? 44 : 36 }}>
            {ar ? "الشيخ عبدالمحسن القاسم" : "Sheikh Abdulmuhsin Al-Qasim"}
          </div>
        </div>
        <svg width={span} height="72" viewBox={`0 0 ${span} 72`}>
          {wave.map((v, i) => {
            const active = i / wave.length <= progress;
            const d = Math.exp(-((i - progress * wave.length) ** 2) / 8);
            const height = Math.max(4, 0.43 * v + 16 * d);
            return (
              <rect
                key={i}
                x={((i + 0.1) * span) / wave.length}
                y={36 - height / 2}
                width={(span / wave.length) * 0.55}
                height={height}
                rx="2"
                fill={active ? honey : "#fff7e5"}
                opacity={active ? 1 : 0.28}
              />
            );
          })}
        </svg>
      </div>
    </AbsoluteFill>
  );
};

export const Morning: React.FC<SceneProps> = ({ lang }) => {
  const { t } = useStage();
  return (
    <>
      {t < audio.qanaah + 0.16 && <Breakfast back={false} lang={lang} />}
      {t >= 1.82 && t < audio.qanaah + 0.16 && <Feed lang={lang} />}
      {t >= audio.qanaah - 0.19 && t < audio.return && (
        <AbsoluteFill style={{ opacity: ramp(t, audio.qanaah - 0.19, 0.21) }}>
          <Quote lang={lang} />
        </AbsoluteFill>
      )}
      {t >= audio.return - 0.86 && t < audio.tag + 0.32 && (
        <AbsoluteFill style={{ opacity: ramp(t, audio.return - 0.86, 0.81, ease.inOut) }}>
          <Breakfast back lang={lang} />
        </AbsoluteFill>
      )}
      {t >= audio.tag - 0.2 && <EndCard lang={lang} start={audio.tag - 0.09} line={tagline[lang]} />}
    </>
  );
};
