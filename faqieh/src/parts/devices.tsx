import React from "react";

// Drawn devices. Nothing here is a product photo: a laptop (16:10 screen), an iPhone (Dynamic Island) and an
// Android phone (punch-hole camera), each sized from its screen width so captures sit inside at native aspect.

export const laptopGeometry = (screenW: number) => {
  const screenH = screenW * 0.625;
  const bezel = screenW * 0.022;
  const lidW = screenW + bezel * 2;
  const lidH = screenH + bezel * 2.2;
  const baseW = lidW * 1.13;
  const baseH = screenW * 0.026;
  return { screenW, screenH, bezel, lidW, lidH, baseW, baseH, totalH: lidH + baseH };
};

/** A laptop whose screen is `screenW` px wide; its top-left is the lid's top-left. Children fill the screen. */
export const Laptop: React.FC<{ screenW: number; children: React.ReactNode; shadow?: number }> = ({ screenW, children, shadow = 1 }) => {
  const g = laptopGeometry(screenW);
  return (
    <div style={{ position: "relative", width: g.lidW, height: g.totalH }}>
      {/* lid */}
      <div
        style={{
          position: "absolute", left: 0, top: 0, width: g.lidW, height: g.lidH,
          borderRadius: g.bezel * 1.6, background: "linear-gradient(180deg, #1b1d1f, #0d0e0f)",
          boxShadow: `0 0 0 ${screenW * 0.002}px #4a4d51, 0 ${40 * shadow}px ${90 * shadow}px rgba(7, 30, 27, ${0.28 * shadow})`,
        }}
      />
      {/* screen */}
      <div style={{ position: "absolute", left: g.bezel, top: g.bezel, width: g.screenW, height: g.screenH, overflow: "hidden", borderRadius: g.bezel * 0.35, background: "#fff" }}>
        {children}
      </div>
      {/* camera notch */}
      <div style={{ position: "absolute", left: g.lidW / 2 - screenW * 0.06, top: 0, width: screenW * 0.12, height: g.bezel * 0.9, borderRadius: `0 0 ${g.bezel * 0.5}px ${g.bezel * 0.5}px`, background: "#0d0e0f" }} />
      {/* base */}
      <div
        style={{
          position: "absolute", left: (g.lidW - g.baseW) / 2, top: g.lidH - 1, width: g.baseW, height: g.baseH,
          borderRadius: `0 0 ${g.baseH * 2.4}px ${g.baseH * 2.4}px / 0 0 ${g.baseH}px ${g.baseH}px`,
          background: "linear-gradient(180deg, #e3e6e8 0%, #c4c8cc 45%, #9fa4a9 100%)",
          boxShadow: `0 ${18 * shadow}px ${40 * shadow}px rgba(7, 30, 27, ${0.22 * shadow})`,
        }}
      />
      <div style={{ position: "absolute", left: g.lidW / 2 - screenW * 0.08, top: g.lidH - 1, width: screenW * 0.16, height: g.baseH * 0.38, borderRadius: `0 0 ${g.baseH}px ${g.baseH}px`, background: "#a9aeb3" }} />
    </div>
  );
};

/** An iPhone (Pro, Black Titanium) whose screen is `w` px wide; the child is the screen (e.g. a simulator capture). */
export const IPhone: React.FC<{ w: number; children: React.ReactNode; shadow?: number }> = ({ w, children, shadow = 1 }) => {
  const h = w * (2622 / 1206);
  const frame = w * 0.035;
  const r = w * 0.15;
  return (
    <div style={{ position: "relative", width: w + frame * 2, height: h + frame * 2 }}>
      <div
        style={{
          position: "absolute", inset: 0, borderRadius: r + frame,
          background: "linear-gradient(135deg, #4b4c50, #2a2b2e 40%, #3c3d41 70%, #1f2023)",
          boxShadow: `inset 0 0 0 ${w * 0.004}px #6b6c70, 0 ${36 * shadow}px ${80 * shadow}px rgba(7, 30, 27, ${0.3 * shadow})`,
        }}
      />
      <div style={{ position: "absolute", inset: frame * 0.45, borderRadius: r + frame * 0.55, background: "#000" }} />
      <div style={{ position: "absolute", left: frame, top: frame, width: w, height: h, borderRadius: r, overflow: "hidden", background: "#fff" }}>
        {children}
        {/* the island exactly where the simulator draws its own into every recording (1206 px wide screen: x 460.25–745.25,
            y 41.25–152.25), half a pixel bigger all round to cover its edge: drawn elsewhere (wider, higher), the
            recording's showed under it as a second pill (owner 2026-12-08) */}
        <div style={{ position: "absolute", left: w * (459.75 / 1206), top: w * (40.75 / 1206), width: w * (286 / 1206), height: w * (112 / 1206), borderRadius: w, background: "#000" }} />
      </div>
    </div>
  );
};

/** An Android phone whose screen is `w` px wide and `h` px tall (from its capture). */
export const AndroidPhone: React.FC<{ w: number; h: number; children: React.ReactNode; shadow?: number }> = ({ w, h, children, shadow = 1 }) => {
  const frame = w * 0.03;
  const r = w * 0.09;
  return (
    <div style={{ position: "relative", width: w + frame * 2, height: h + frame * 2 }}>
      <div
        style={{
          position: "absolute", inset: 0, borderRadius: r + frame,
          background: "linear-gradient(135deg, #2f3134, #18191b 50%, #2a2c2f)",
          boxShadow: `inset 0 0 0 ${w * 0.004}px #55575b, 0 ${36 * shadow}px ${80 * shadow}px rgba(7, 30, 27, ${0.3 * shadow})`,
        }}
      />
      <div style={{ position: "absolute", left: frame, top: frame, width: w, height: h, borderRadius: r, overflow: "hidden", background: "#fff" }}>
        {children}
        <div style={{ position: "absolute", left: w / 2 - w * 0.017, top: w * 0.022, width: w * 0.034, height: w * 0.034, borderRadius: w, background: "#050505" }} />
      </div>
    </div>
  );
};
