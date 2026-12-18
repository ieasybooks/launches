import React, { type CSSProperties as CSS, type ReactNode } from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { BODY, DISPLAY, MONO } from "./fonts";
import ar from "./data/ar.json";
import en from "./data/en.json";

export const film = { ar, en };
export type Lang = keyof typeof film;
export type Cue = keyof typeof en.cue;
export type Frame = {
  p: boolean;
  a: boolean;
  w: number;
  h: number;
  t: number;
  c: typeof en.cue;
  L: (ar: string, en: string) => string;
  dir: "rtl" | "ltr";
};
export const ink = "#093f37",
  paper = "#fff9e9",
  brass = "#ae5b21",
  gold = "#f2be71",
  jade = "#85e0bc",
  leaf = "#187362",
  muted = "#506962";
export const grid = (n: number) => Array.from({ length: n }, (_, i) => i);
export const cut = (v: number) => Math.min(1, Math.max(0, v));
export const prog = (t: number, start: number, d = .5) => cut((t - start) / d);
export const smooth = (t: number, start: number, d = .65) => {
  const x = prog(t, start, d);
  return x * x * x * (10 + x * (-15 + 6 * x));
};
export const rise = (t: number, start: number, d = .58) => 1 - Math.pow(1 - prog(t, start, d), 4);
export const lin = (a: number, b: number, k: number) => a + (b - a) * k;
export const at = (x: number, y: number, w?: number, h?: number): CSS => ({
  position: "absolute",
  left: x,
  top: y,
  width: w,
  height: h,
});
export const center = (x: number, y: number, extra = ""): CSS => ({
  ...at(x, y),
  transform: "translate(-50%, -50%) " + extra,
  width: "max-content",
  whiteSpace: "nowrap",
});
export const either = (f: Frame, onRight: boolean, offset: number) =>
  f.w / 2 + (f.p ? 0 : (onRight !== f.a ? offset : -offset));
export const flex: CSS = { display: "flex", alignItems: "center", justifyContent: "center" };
export const serif = (size: number): CSS => ({
  fontFamily: DISPLAY,
  fontSize: size,
  lineHeight: 1.35,
  fontWeight: 400,
});
export const mono = (size: number): CSS => ({
  fontFamily: MONO,
  fontSize: size,
  lineHeight: 1.25,
  fontWeight: 500,
  direction: "ltr",
});
export const label = (a: boolean, size: number): CSS => ({
  fontFamily: BODY,
  fontSize: size,
  fontWeight: a ? 500 : 700,
  lineHeight: 1.45,
  letterSpacing: a ? 0 : size * .092,
  textTransform: a ? "none" : "uppercase",
});
export const inky = (dark: boolean) => dark ? paper : ink;
export const pop = (t: number, s: number, d = .6, dist = 38): CSS => ({
  opacity: prog(t, s, d * .6),
  transform: "translateY(" + (1 - rise(t, s, d)) * dist + "px)",
});
export const scans = ["al_ghayah_00230", "al_ghayah_00550", "hindawi_0034"];
export const txt = "الصَّونُ عنه؛ كأوراقِ الخريف";
export const Word = (
  { children, size, k = 1, dark = false }: { children: string; size: number; k?: number; dark?: boolean },
) => (
  <span
    dir="rtl"
    style={{
      fontFamily: "KitabLetters",
      fontSize: size,
      color: inky(dark),
      display: "inline-block",
      position: "relative",
      lineHeight: 1.64,
      whiteSpace: "pre",
    }}
  >
    {children}
    <span
      style={{
        position: "absolute",
        inset: 0,
        fontFamily: "KitabMarks",
        color: dark ? gold : brass,
        transform: "translateY(" + (-size * .27 * (1 - k)) + "px)",
        opacity: k,
      }}
    >
      {children}
    </span>
  </span>
);

export const Rosette = ({ size, color = gold, turn = 0 }: { size: number; color?: string; turn?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="-50 -50 100 100"
    style={{ display: "block", transform: "rotate(" + turn + "deg)" }}
  >
    {grid(8).map((i) => (
      <path
        key={i}
        transform={"rotate(" + 45 * i + ")"}
        d="M0 -9 Q-20 -29 0 -48 Q20 -29 0 -9 M0 -17 L0 -37"
        fill="none"
        stroke={color}
        strokeWidth={3.2}
      />
    ))}
    <circle r={5} fill={color} />
  </svg>
);

export const Stock = ({ dark = false, children }: { dark?: boolean; children?: ReactNode }) => (
  <AbsoluteFill style={{ background: dark ? ink : paper, color: inky(dark), fontFamily: BODY, overflow: "hidden" }}>
    <Img
      src={staticFile(dark ? "ink.jpg" : "stock.jpg")}
      style={{ ...at(0, 0), width: "100%", height: "100%", objectFit: "cover" }}
    />
    {children}
  </AbsoluteFill>
);

export const Page = ({ id = 0, w, style, children }: { id?: number; w: number; style?: CSS; children?: ReactNode }) => (
  <div
    style={{
      position: "absolute",
      ...style,
      width: w,
      height: w * [1252 / 986, 1254 / 985, 792 / 612][id],
      background: "#fffbee",
      boxShadow: "0 24px 55px -18px #13292048, 2px 4px 8px #2e270f21",
    }}
  >
    <Img
      src={staticFile("scans/" + scans[id] + ".png")}
      style={{ width: "100%", height: "100%", opacity: .92, mixBlendMode: "multiply" }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "linear-gradient(90deg,#5d3f1522,transparent 5%,transparent 95%,#5d3f1510)",
      }}
    />
    {children}
  </div>
);

export const Running = ({ f, name, num, dark = false }: { f: Frame; name: string; num: string; dark?: boolean }) => {
  const { w, h, a, p, t } = f, color = dark ? gold : brass;
  return (
    <>
      <div style={{ ...at(p ? 70 : 92, p ? 112 : 56, w - (p ? 140 : 184)), ...flex, gap: 25, direction: f.dir, color }}>
        <Rosette color={color} size={44} turn={t * 4} />
        <div style={label(a, a ? 33 : 26)}>{name}</div>
        <div style={{ flex: 1, height: 1.5, opacity: .48, background: color }} />
        <div style={{ ...mono(24), letterSpacing: 3 }}>
          WARAQA <span style={{ opacity: .64 }}>/</span> {num}
        </div>
      </div>
      {[-1, 1].map((side) => (
        <div
          key={side}
          style={{
            ...at(side < 0 ? (p ? 72 : 92) : w - (p ? 88 : 108), h - (p ? 113 : 77), 16, 16),
            background: color,
            transform: "rotate(45deg)",
            opacity: .7,
          }}
        />
      ))}
    </>
  );
};

export const Rule = ({ width, dark = false, k = 1 }: { width: number; dark?: boolean; k?: number }) => (
  <div style={{ ...flex, width, gap: 22, color: dark ? gold : brass }}>
    {["right", "left"].map((s, i) => (
      <React.Fragment key={s}>
        {i > 0 && <Rosette size={46} color={dark ? gold : brass} turn={45 * k} />}
        <div
          style={{
            height: 1.5,
            background: "currentColor",
            opacity: .74,
            flex: 1,
            transformOrigin: s,
            transform: "scaleX(" + k + ")",
          }}
        />
      </React.Fragment>
    ))}
  </div>
);

// Ornamental linework inspired by a gilt binding. The two rings run in opposite directions.
export const Medallion = ({ size, angle, k = 1 }: { size: number; angle: number; k?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="-500 -500 1000 1000"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    style={{ display: "block" }}
  >
    {[354, 364, 445, 455, 488].map((r, i) => (
      <circle
        r={r}
        key={r}
        opacity={i === 1 ? .5 : 1}
        pathLength="1"
        strokeDasharray={k + " 1"}
        transform={"rotate(" + (angle + i * 72) + ")"}
      />
    ))}
    <g transform={"rotate(" + angle + ")"}>
      {grid(32).map((i) => (
        <g key={i} transform={"rotate(" + 11.25 * i + ")"}>
          <path d="M0 -480Q-10 -428 -44 -402Q0 -407 0 -368Q0 -407 44 -402Q10 -428 0 -480Z M0 -461Q-5 -423 -28 -410L0 -390L28 -410Q5 -423 0 -461Z" />
          <circle cy={-422} r={4} fill="currentColor" />
        </g>
      ))}
    </g>
    <g transform={"rotate(" + -angle + ")"}>
      {grid(72).map((i) => (
        <path
          key={i}
          transform={"rotate(" + 5 * i + ")"}
          d="M0 -352 L-10 -343 L0 -334 L10 -343Z"
        />
      ))}
    </g>
  </svg>
);
