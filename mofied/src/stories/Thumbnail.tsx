import React from "react";
import { AbsoluteFill, Img, staticFile, useVideoConfig } from "remotion";
import { LaunchArt } from "../film/LaunchArt";
import { Lockup, Mark } from "../film/parts/Brand";
import { Icon } from "../film/parts/icons";
import { Phone } from "../film/parts/app";
import { PHONE_H } from "../film/context";
import { DISPLAY, LATIN, UI, loadFonts } from "../lib/fonts";
import { dir, honey, ivory, type SceneProps } from "./common";

const titles = {
  launch: { ar: ["دقيقة…", "أم ساعة؟"], en: ["A minute…", "or an hour?"] },
  morning: { ar: ["ماذا بقي", "معك؟"], en: ["What stays", "with you?"] },
  father: { ar: ["مَن خطر", "ببالك؟"], en: ["Who came", "to mind?"] },
};
const portraitSizes = {
  launch: { ar: 138, en: 89 },
  morning: { ar: 166, en: 142 },
  father: { ar: 151, en: 100 },
};
type CoverProps = SceneProps & { film: keyof typeof titles };

const useLayout = () => {
  const { width, height } = useVideoConfig();
  return { width, wide: width > height, tall: height === 1920 };
};

function Question({ film, lang }: CoverProps) {
  const { tall, wide, width } = useLayout();
  const ar = lang === "ar";
  const [first, second] = titles[film][lang];
  // In portrait, keep the question and the message inside a centered square crop.
  const stacked = wide || (tall && film === "morning");
  const size = tall ? portraitSizes[film][lang] : wide ? (ar ? 193 : 142) : ar ? 143 : 94;
  const portraitGap = film === "launch" ? (ar ? 57 : 70) : ar ? 21 : 47;
  const cx = wide ? (ar ? 1440 : 480) : width / 2;
  const y = wide ? 531 : tall ? 308 : 195;
  return (
    <div
      dir={dir(lang)}
      style={{
        position: "absolute",
        top: y,
        left: cx,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        transform: tall ? "translateX(-50%)" : "translate(-50%, -50%)",
        whiteSpace: "nowrap",
        color: ivory,
        textShadow: "0 5px 32px #1a080444",
      }}
    >
      <Lockup lang={lang} size={wide ? 93 : tall ? 83 : 70} color={ivory} />
      <div
        style={{
          fontFamily: DISPLAY,
          fontWeight: 500,
          fontSize: size,
          lineHeight: ar ? 1.26 : 1.035,
          textAlign: "center",
          letterSpacing: ar ? 0 : "-.04em",
          marginTop: wide ? (ar ? 40 : 55) : tall ? portraitGap : 26,
        }}
      >
        {first}{" "}
        <span
          style={{
            display: stacked ? "block" : "inline",
            transform: stacked && ar && film === "morning" ? "translateX(.105em)" : undefined,
            color: honey,
            fontSize: stacked ? (ar ? "1.085em" : "1.03em") : "1em",
          }}
        >
          {second}
        </span>
      </div>
    </div>
  );
}

// Put the breakfast on the terrace inside the phone and the breakfast at home outside it.
function MorningArt({ lang }: SceneProps) {
  const { wide, tall, width } = useLayout();
  const flip = wide && lang === "en";
  const x = wide ? 761 : tall ? 735 : 762;
  const size = wide ? 1.01 : tall ? 1.075 : 0.91;
  return (
    <>
      <AbsoluteFill style={{ transform: flip ? "scaleX(-1)" : undefined }}>
        <Img
          src={staticFile("stories/photos/breakfast.jpg")}
          style={{
            position: "absolute",
            width: wide ? 1340 : tall ? 1370 : 1270,
            top: wide ? -547 : tall ? 154 : -263,
            left: wide ? -160 : -166,
            filter: "saturate(1.18) contrast(1.03)",
            maskImage: wide
              ? "linear-gradient(90deg,black 66%,transparent 99%)"
              : "linear-gradient(transparent,black 26%)",
          }}
        />
        <AbsoluteFill
          style={{
            background: wide
              ? "linear-gradient(90deg,transparent 18%,#26190d24 33%,#1b130c 64%),linear-gradient(#27160899,transparent 48%,#1b100833)"
              : "linear-gradient(#1a110bd9 4%,#1b1009b3 30%,#29160836 55%,transparent 81%,#130a0566)",
          }}
        />
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(122deg,transparent 14%,#ffdc9714 21%,transparent 31%),radial-gradient(ellipse at 77% -5%,#efb77438,transparent 44%)",
          }}
        />
      </AbsoluteFill>
      <Phone
        cx={flip ? width - x : x}
        cy={wide ? 545 : tall ? 1339 : 847}
        s={size}
        rtl={lang === "ar"}
        style={{ rotate: flip ? "-9deg" : "9deg", filter: "drop-shadow(0px 22px 28px #19090157)" }}
      >
        <Img
          src={staticFile("stories/photos/terrace.jpg")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "50% 50%",
            filter: "saturate(1.15)",
          }}
        />
        <AbsoluteFill style={{ background: "linear-gradient(#06182caa,transparent 18%,transparent 63%,#14070052)" }} />
        <div
          style={{
            position: "absolute",
            bottom: 67,
            right: 17,
            display: "grid",
            gap: 21,
            filter: "drop-shadow(0 2px 5px #0007)",
          }}
        >
          {(["heart", "comment", "share"] as const).map((icon) => (
            <Icon key={icon} size={31} stroke={2} name={icon} />
          ))}
        </div>
      </Phone>
    </>
  );
}

// Show the shared clip as a link in Dad's conversation. Use the app mark for its artwork.
function FatherArt({ lang }: SceneProps) {
  const { tall, wide, width } = useLayout();
  const ar = lang === "ar";
  const scale = wide || tall ? 1.82 : 1.77;
  const x = wide ? (ar ? 452 : width - 452) : width / 2 + (ar ? -23 : 23);
  const top = wide ? 115 : tall ? 696 : 466;
  return (
    <>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at ${wide ? (ar ? 15 : 85) : 23}% ${wide ? 41 : 76}%, #da955d 0%, #966137 17%, transparent 53%), linear-gradient(${ar ? 116 : 244}deg,#28190f 2%,#49311f 29%,#20150d 65%,#18110c)`,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(123deg, transparent 27%, #ffdf9f18 40%, transparent 43%, #28170c22 50%, #ffce9422 55%,transparent 64%)",
        }}
      />
      <div style={{ position: "absolute", top, left: x, transform: `rotate(${ar ? -7 : 7}deg)` }}>
        <Phone cx={0} cy={(PHONE_H * scale) / 2} s={scale} tone="dark" rtl={ar}>
          <AbsoluteFill
            dir={dir(lang)}
            style={{
              background: "linear-gradient(156deg,#fcf9f3 12%, #e2d9c6 64%)",
              fontFamily: ar ? UI : LATIN,
              color: "#201811",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 15,
                padding: "60px 22px 16px",
                background: "#fffdf8",
                borderBottom: "1px solid #28170c24",
              }}
            >
              <svg
                width="15"
                height="27"
                viewBox="0 0 15 27"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ transform: ar ? "scaleX(-1)" : undefined }}
              >
                <path d="M13 2 2 13.5 13 25" />
              </svg>
              <div
                style={{
                  width: 62,
                  height: 62,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  color: ivory,
                  background: "linear-gradient(145deg,#b5804a,#643d20)",
                  fontWeight: 600,
                  fontSize: 32,
                }}
              >
                {ar ? "أ" : "D"}
              </div>
              <div style={{ fontSize: ar ? 40 : 33, fontWeight: ar ? 600 : 700, lineHeight: 1.4 }}>
                {ar ? "أبي" : "Dad"}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                width: 337,
                gap: 13,
                margin: "21px 20px 0",
                alignSelf: "flex-end",
                padding: 13,
                boxSizing: "border-box",
                background: "#fff",
                borderRadius: 24,
                boxShadow: "0 3px 12px #31261012",
              }}
            >
              <div
                style={{
                  width: 79,
                  height: 79,
                  flexShrink: 0,
                  background: "#15130f",
                  borderRadius: 18,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <Mark size={54} color={ivory} />
              </div>
              <div>
                <div
                  style={{
                    fontSize: ar ? 20 : 18,
                    fontWeight: ar ? 600 : 700,
                    lineHeight: ar ? 1.33 : 1.12,
                    textWrap: "balance",
                  }}
                >
                  {ar ? "كلمة تغرسها اليوم قد تُنقذه بعد سنوات" : "A lesson you teach today may save him years later"}
                </div>
                <div style={{ marginTop: 6, fontSize: 16, fontWeight: 500, fontFamily: LATIN, color: "#835329" }}>
                  mofied.com
                </div>
              </div>
            </div>
            {tall && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  margin: "263px 21px 0",
                  padding: "9px 19px",
                  borderRadius: 34,
                  background: "#fff9",
                  border: "1px solid #493b2436",
                  color: "#675f53",
                  fontWeight: 500,
                  fontSize: ar ? 23 : 21,
                }}
              >
                {ar ? "رسالة" : "Message"}
                <span style={{ fontFamily: LATIN, fontSize: 32 }}>+</span>
              </div>
            )}
          </AbsoluteFill>
        </Phone>
      </div>
      <AbsoluteFill
        style={{
          background: tall
            ? "linear-gradient(170deg,transparent 70%,#432a131c 78%,#221409a1 102%)"
            : "linear-gradient(167deg,transparent 79%,#34231142 105%)",
        }}
      />
      <Message lang={lang} />
    </>
  );
}

function Message({ lang }: SceneProps) {
  const { wide, tall, width } = useLayout();
  const ar = lang === "ar";
  const top = wide ? 804 : tall ? 1344 : 1124;
  const scale = ar ? (tall ? 1.48 : 1.54) : 1.22;
  return (
    <div
      dir={dir(lang)}
      style={{
        position: "absolute",
        top,
        left: wide ? (ar ? 453 : width - 453) : width / 2,
        transform: `translate(-50%,-50%) rotate(${ar ? -3 : 3}deg) scale(${scale})`,
        display: "flex",
        alignItems: "center",
        gap: 23,
        borderRadius: ar ? "51px 51px 51px 9px" : "51px 51px 9px 51px",
        color: ivory,
        background: "linear-gradient(125deg,#285a48,#174231)",
        boxShadow: "0 15px 44px #110a054d, inset 0 2px #ffffff26",
        padding: "18px 44px",
        fontFamily: ar ? UI : LATIN,
        fontWeight: ar ? 600 : 700,
        fontSize: ar ? 85 : 62,
        letterSpacing: ar ? 0 : "-.03em",
        lineHeight: ar ? 1.4 : 1.53,
        whiteSpace: "nowrap",
      }}
    >
      {ar ? "بابا، تذكر…" : "Dad, remember…"}
      <svg
        width="53"
        height="37"
        viewBox="0 0 53 37"
        fill="none"
        stroke="#b9e8cf"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ alignSelf: "flex-end", marginBottom: 14 }}
      >
        <path d="m3 20 11 11L36 6M22 25l6 6L50 6" />
      </svg>
    </div>
  );
}

export function Thumbnail({ film, lang }: CoverProps) {
  loadFonts();
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#20160f" }}>
      {film === "launch" && <LaunchArt lang={lang} />}
      {film === "morning" && <MorningArt lang={lang} />}
      {film === "father" && <FatherArt lang={lang} />}
      <Question lang={lang} film={film} />
    </AbsoluteFill>
  );
}
