import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { LATIN } from "../lib/fonts";
import { type FilmProps, PHONE_H } from "./context";
import { Phone } from "./parts/app";
import { Mark } from "./parts/Brand";

const brass = "conic-gradient(from -34deg, #fff0bf, #a26225 13%, #442409 19%, #f3bc67 29%, #fff3ca 34%, #ac601c 42%, #ffdfa3 56%, #73370e 67%, #d3903d 75%, #fff8d6 82%, #ad6120 87%, #fff0bf)";

// One hour separates the time on the phone (9:08) and the clock (10:08).
function Clock() {
  return (
    <AbsoluteFill
      style={{
        borderRadius: "50%",
        background: brass,
        boxShadow: "inset 0 0 0 2px #fff5c6a8, 0 6px 0 #68350e, 0 11px 0 #321808, 0 36px 62px #0b0504b0",
      }}
    >
      <div style={{ position: "absolute", inset: 10, borderRadius: "50%", background: brass, rotate: "161deg" }} />
      <div
        style={{
          position: "absolute", inset: 27, borderRadius: "50%",
          background: "linear-gradient(135deg,#f9ebca,#fffdf2 42%,#ead5af)",
          boxShadow: "0 0 0 3px #462408, inset 6px 13px 18px #48240780, inset 0 0 60px #87441545",
        }}
      />
      <svg viewBox="-360 -360 720 720" style={{ position: "absolute", width: "100%", height: "100%" }}>
        <g fill="#291909">
          {Array.from({ length: 60 }, (_, i) => {
            const hour = i % 5 === 0;
            return (
              <rect
                key={i}
                transform={`rotate(${i * 6})`}
                x={hour ? -7 : -2} y={-304} width={hour ? 14 : 4}
                height={hour ? 42 : 17} rx={2}
              />
            );
          })}
          <g fontFamily={LATIN} fontWeight={700} fontSize={86} textAnchor="middle">
            <text y={-168}>12</text>
            <text x={205} y={30}>3</text>
            <text y={234}>6</text>
            <text x={-205} y={30}>9</text>
          </g>
        </g>
        <g transform="translate(-36 -132)">
          <Mark size={72} color="#a16a2f" />
        </g>
        <g style={{ filter: "drop-shadow(3px 9px 5px #3d211457)" }} fill="#211b16">
          <g transform="rotate(-56)">
            <path d="M-16 17 -22 -131 0 -190 22 -131 16 17Z" />
            <path fill="#594536" d="M0 -190 22 -131 16 0H0Z" />
          </g>
          <g transform="rotate(51)">
            <path d="M-12 17 -14 -222 0 -269 14 -222 12 17Z" />
            <path fill="#594536" d="M0 -269 14 -222 12 0H0Z" />
          </g>
          <g transform="rotate(204)" fill="#c1431b">
            <path d="M-2 -280H2L5 54H-5Z" />
            <circle cy={54} r={10} />
          </g>
          <circle r={28} fill="#322013" />
          <circle r={19} fill="#f1be73" />
          <circle r={10} fill="#8d4719" />
        </g>
      </svg>
      <AbsoluteFill
        style={{
          borderRadius: "50%",
          background: "linear-gradient(126deg,transparent 13%,#fff7db48 19%,#fff7db0d 31%,transparent 31%,transparent 65%,#fff7db20 79%,transparent 84%)",
        }}
      />
    </AbsoluteFill>
  );
}

// Both shots revolve around the same point. Move the phone to the other side
// for English without reflecting the numerals or the system status bar.
export function LaunchArt({ lang }: FilmProps) {
  const { width, height } = useVideoConfig();
  const wide = width > height;
  const ar = lang === "ar";
  const x = wide ? (ar ? 516 : width - 516) : width / 2;
  const y = wide ? 603 : 1230;
  const side = ar ? -1 : 1;
  const dial = wide ? 738 : 760;
  const scale = wide ? 1.44 : 1.52;
  const glow = `${(x / width) * 100}% ${(y / height) * 100}%`;
  return (
    <>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle 780px at ${glow},#ffe2a8 26%,#c3793f 49%,#653319 62%,transparent 91%),
            linear-gradient(${ar ? 116 : 244}deg,transparent 22%,#ffbf7210 31%,transparent 37%,#14080335 54%,#ffc7730e 62%,transparent 76%),
            linear-gradient(${ar ? 125 : 235}deg,#261812 0%,#472918 32%,#21130c 60%,#100d0a)`,
        }}
      />
      <div style={{ position: "absolute", left: x, top: y }}>
        {[405, 425, 477, 504, 538, 542, 590].map((r, i) => (
          <div
            key={r}
            style={{
              position: "absolute", inset: -r, borderRadius: "50%",
              background: `conic-gradient(from ${i * 35}deg, transparent 12%, #ffedb5 34%, transparent 39%, transparent 62%, #ffcf7b 83%, transparent 90%)`,
              maskImage: `radial-gradient(closest-side, transparent ${r - (i % 3 ? 4 : 16)}px,black ${r - 2}px, transparent)`,
              opacity: 0.8 - i * 0.115,
            }}
          />
        ))}
        <div style={{ rotate: `${side * 13}deg` }}>
          <Phone cx={0} cy={(PHONE_H * scale) / 2 - (wide ? 485 : 512)} s={scale} rtl={ar} time="9:08">
            <AbsoluteFill
              style={{
                background: "linear-gradient(125deg,#564023,#130f0d 15%,#473021 21%,#100d0c 38%,#1d1410 69%,#825433 77%,#2c1c12 85%)",
              }}
            />
          </Phone>
        </div>
        <div style={{ position: "absolute", inset: -dial / 2, rotate: `${side * 7}deg` }}>
          <Clock />
        </div>
      </div>
    </>
  );
}
