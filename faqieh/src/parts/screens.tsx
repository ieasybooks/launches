import React from "react";
import { LATIN } from "../lib/fonts";

// The three places Faqieh lives, drawn with care. The web is a browser window around the live page, which says
// "web" honestly and stays crisp; the phones are modern, thin-bezelled devices around the real app captures.

/** A light browser window `w` px wide around `children` (the page, 16:10). */
/** A browser window `w` px wide showing a 1440-wide page; `viewH`: the page's window height (default 900). */
export const BrowserWindow: React.FC<{ w: number; url: string; viewH?: number; children: React.ReactNode }> = ({ w, url, viewH = 900, children }) => {
  const k = w / 1500;
  const bar = 46 * k;
  const pageH = (w * viewH) / 1440;
  return (
    <div
      style={{
        width: w, height: bar + pageH, borderRadius: 16 * k, overflow: "hidden", background: "#fff",
        boxShadow: `0 0 0 ${1 * k}px rgba(15,40,35,0.10), 0 ${24 * k}px ${48 * k}px rgba(20,60,50,0.12), 0 ${70 * k}px ${140 * k}px rgba(20,60,50,0.22)`,
      }}
    >
      <div dir="ltr" style={{ position: "relative", height: bar, background: "linear-gradient(180deg, #f7f9f8, #eef2f0)", borderBottom: `${1 * k}px solid #dfe5e2` }}>
        <div style={{ position: "absolute", left: 18 * k, top: bar / 2 - 6.5 * k, display: "flex", gap: 8 * k }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
            <div key={c} style={{ width: 13 * k, height: 13 * k, borderRadius: "50%", background: c, boxShadow: `inset 0 0 0 ${0.6 * k}px rgba(0,0,0,0.12)` }} />
          ))}
        </div>
        <div
          style={{
            position: "absolute", left: "50%", top: bar / 2 - 14 * k, height: 28 * k, width: 520 * k, transform: "translateX(-50%)", borderRadius: 8 * k,
            background: "#e4e9e7", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 * k,
            fontFamily: LATIN, fontWeight: 500, fontSize: 15 * k, color: "#4d5b58",
          }}
        >
          <svg width={12 * k} height={13 * k} viewBox="0 0 12 14" fill="none">
            <rect x="1" y="6" width="10" height="7" rx="1.6" fill="#6f7d7a" />
            <path d="M3.4 6V4.3a2.6 2.6 0 0 1 5.2 0V6" stroke="#6f7d7a" strokeWidth="1.4" />
          </svg>
          {url}
        </div>
      </div>
      <div style={{ position: "relative", width: w, height: pageH, overflow: "hidden" }}>{children}</div>
    </div>
  );
};

/** An iPhone (Pro, natural titanium) whose screen is `w` px wide; the child fills the screen. */
export const IPhoneScreen: React.FC<{ w: number; children: React.ReactNode }> = ({ w, children }) => {
  const h = w * (2622 / 1206);
  const band = w * 0.026;
  const bezel = w * 0.017;
  const r = w * 0.142;
  const button = (side: "left" | "right", top: number, len: number) => (
    <div style={{ position: "absolute", [side]: -w * 0.009, top: band + top * h, width: w * 0.012, height: len * h, borderRadius: w, background: "linear-gradient(90deg, #8d9196, #c9ccd0 50%, #8d9196)" }} />
  );
  return (
    <div style={{ position: "relative", width: w + 2 * (band + bezel), height: h + 2 * (band + bezel) }}>
      {button("left", 0.16, 0.035)}
      {button("left", 0.23, 0.06)}
      {button("left", 0.305, 0.06)}
      {button("right", 0.25, 0.09)}
      <div
        style={{
          position: "absolute", inset: 0, borderRadius: r + band + bezel,
          background: "linear-gradient(135deg, #d5d7da 0%, #9fa3a8 18%, #e6e7e9 42%, #8e9297 64%, #c8cacd 86%, #a2a6ab 100%)",
          boxShadow: `0 ${w * 0.08}px ${w * 0.18}px rgba(20,60,50,0.28), 0 ${w * 0.02}px ${w * 0.05}px rgba(20,60,50,0.18)`,
        }}
      />
      <div style={{ position: "absolute", inset: band, borderRadius: r + bezel, background: "#050505", boxShadow: `inset 0 0 0 ${w * 0.003}px rgba(255,255,255,0.08)` }} />
      <div style={{ position: "absolute", left: band + bezel, top: band + bezel, width: w, height: h, borderRadius: r, overflow: "hidden", background: "#fff" }}>
        {children}
        <div style={{ position: "absolute", left: w / 2 - w * 0.155, top: w * 0.028, width: w * 0.31, height: w * 0.09, borderRadius: w, background: "#000" }} />
      </div>
    </div>
  );
};

/** An Android phone (Pixel-like, obsidian) whose screen is `w`×`h` px; the child fills the screen. */
export const AndroidScreen: React.FC<{ w: number; h: number; children: React.ReactNode }> = ({ w, h, children }) => {
  const band = w * 0.024;
  const bezel = w * 0.02;
  const r = w * 0.1;
  return (
    <div style={{ position: "relative", width: w + 2 * (band + bezel), height: h + 2 * (band + bezel) }}>
      <div style={{ position: "absolute", right: -w * 0.009, top: band + h * 0.2, width: w * 0.012, height: h * 0.07, borderRadius: w, background: "linear-gradient(90deg, #2b2d30, #55585c 50%, #2b2d30)" }} />
      <div style={{ position: "absolute", right: -w * 0.009, top: band + h * 0.31, width: w * 0.012, height: h * 0.13, borderRadius: w, background: "linear-gradient(90deg, #2b2d30, #55585c 50%, #2b2d30)" }} />
      <div
        style={{
          position: "absolute", inset: 0, borderRadius: r + band + bezel,
          background: "linear-gradient(135deg, #3a3d41 0%, #1d1f22 30%, #4a4d52 52%, #1a1c1f 76%, #33363a 100%)",
          boxShadow: `0 ${w * 0.08}px ${w * 0.18}px rgba(20,60,50,0.28), 0 ${w * 0.02}px ${w * 0.05}px rgba(20,60,50,0.18)`,
        }}
      />
      <div style={{ position: "absolute", inset: band, borderRadius: r + bezel, background: "#050505" }} />
      <div style={{ position: "absolute", left: band + bezel, top: band + bezel, width: w, height: h, borderRadius: r, overflow: "hidden", background: "#fff" }}>
        {children}
        <div style={{ position: "absolute", left: w / 2 - w * 0.016, top: w * 0.022, width: w * 0.032, height: w * 0.032, borderRadius: w, background: "#050505", boxShadow: `0 0 0 ${w * 0.004}px #1c1c1c` }} />
      </div>
    </div>
  );
};
