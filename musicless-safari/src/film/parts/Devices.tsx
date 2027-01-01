import React from "react";

/** Line drawings of the three devices Safari runs Musicless on: a phone, a tablet and a laptop. They are outlines in
 *  the brand's colours, not pictures of Apple's products, and their screens hold whatever the scene puts there. */
export type DeviceKind = "phone" | "tablet" | "laptop";

/** Each device at scale 1: its outline's size and the screen inside it. */
export const DEVICE = {
  phone: { w: 170, h: 350, r: 34, screen: { x: 10, y: 10, w: 150, h: 330, r: 25 } },
  tablet: { w: 390, h: 286, r: 24, screen: { x: 14, y: 14, w: 362, h: 258, r: 12 } },
  laptop: { w: 450, h: 292, r: 18, screen: { x: 14, y: 14, w: 422, h: 254, r: 6 }, base: { w: 540, h: 20 } },
} as const;

/** The device's full height at scale 1, including the laptop's base. */
export const deviceH = (k: DeviceKind) => DEVICE[k].h + (k === "laptop" ? DEVICE.laptop.base.h : 0);
export const deviceW = (k: DeviceKind) => (k === "laptop" ? DEVICE.laptop.base.w : DEVICE[k].w);

/** The screen's rectangle in frame pixels, for a device whose bottom centre sits at (cx, base). */
export const screenRect = (k: DeviceKind, cx: number, base: number, s: number) => {
  const d = DEVICE[k];
  const left = cx - (d.w * s) / 2;
  const top = base - deviceH(k) * s;
  return { x: left + d.screen.x * s, y: top + d.screen.y * s, w: d.screen.w * s, h: d.screen.h * s };
};

export const Device: React.FC<{
  kind: DeviceKind; cx: number; base: number; s: number; stroke: string; screenBg: string; lineW?: number; opacity?: number;
  transform?: string; children?: React.ReactNode;
}> = ({ kind, cx, base, s, stroke, screenBg, lineW = 5, opacity = 1, transform, children }) => {
  const d = DEVICE[kind];
  const totalH = deviceH(kind);
  const W = deviceW(kind);
  const lw = lineW;
  return (
    <div style={{ position: "absolute", left: cx - (W * s) / 2, top: base - totalH * s, width: W * s, height: totalH * s, opacity, transform, transformOrigin: "50% 100%" }}>
      {/* the body */}
      <div
        style={{
          position: "absolute", left: ((W - d.w) / 2) * s, top: 0, width: d.w * s, height: d.h * s, boxSizing: "border-box", borderRadius: d.r * s,
          border: `${lw * s}px solid ${stroke}`,
        }}
      />
      {/* the screen */}
      <div
        style={{
          position: "absolute", left: ((W - d.w) / 2 + d.screen.x) * s, top: d.screen.y * s, width: d.screen.w * s, height: d.screen.h * s, borderRadius: d.screen.r * s,
          background: screenBg, overflow: "hidden",
        }}
      >
        {children}
      </div>
      {kind === "phone" && (
        <div style={{ position: "absolute", left: (W / 2 - 24) * s, top: 20 * s, width: 48 * s, height: 14 * s, borderRadius: 7 * s, background: stroke }} />
      )}
      {kind === "tablet" && <div style={{ position: "absolute", left: 6.5 * s, top: (d.h / 2 - 5) * s, width: 10 * s, height: 10 * s, borderRadius: "50%", background: stroke, opacity: 0.8 }} />}
      {kind === "laptop" && (
        <>
          <div style={{ position: "absolute", left: 0, top: (d.h - 2) * s, width: W * s, height: DEVICE.laptop.base.h * s, borderRadius: `${4 * s}px ${4 * s}px ${12 * s}px ${12 * s}px`, background: stroke }} />
          <div style={{ position: "absolute", left: (W / 2 - 50) * s, top: (d.h - 2) * s, width: 100 * s, height: 7 * s, borderRadius: `0 0 ${6 * s}px ${6 * s}px`, background: screenBg, opacity: 0.5 }} />
        </>
      )}
    </div>
  );
};

/** The three devices in a row, bottoms on one baseline, in reading order (the phone first). */
export const rowOf = (W: number, base: number, s: number, gap: number, rtl: boolean) => {
  const kinds: DeviceKind[] = ["phone", "tablet", "laptop"];
  // Arabic reads right to left: the phone, named first, stands on the right
  const left = rtl ? [...kinds].reverse() : kinds;
  const total = left.reduce((a, k) => a + deviceW(k) * s, 0) + gap * 2;
  let x = (W - total) / 2;
  const cx: Record<string, number> = {};
  for (const k of left) {
    cx[k] = x + (deviceW(k) * s) / 2;
    x += deviceW(k) * s + gap;
  }
  return kinds.map((kind) => ({ kind, cx: cx[kind], base, s }));
};
