import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFonts } from "../lib/fonts";
import { LivePage } from "../parts/LivePage";

// A test bench for live pages: flat, zoomed and in perspective.
export const Lab: React.FC<{ mode: "flat" | "zoom" | "tilt"; id?: string }> = ({ mode, id = "search-results" }) => {
  loadFonts();
  const flat = { transform: `scale(${1920 / 1440})`, transformOrigin: "0 0" };
  const zoom = { transform: `translate(-1500px, -620px) scale(3.2)`, transformOrigin: "0 0" };
  const tilt = { transform: `translate(260px, 120px) perspective(1600px) rotateY(-18deg) rotateX(8deg) scale(0.95)`, transformOrigin: "50% 50%", boxShadow: "0 60px 120px rgba(0,0,0,0.35)", borderRadius: 24, overflow: "hidden" };
  return (
    <AbsoluteFill style={{ background: mode === "tilt" ? "#0c1c19" : "#fff" }}>
      <div style={{ position: "absolute", left: 0, top: 0, ...(mode === "flat" ? flat : mode === "zoom" ? zoom : tilt) }}>
        <LivePage id={id} />
      </div>
    </AbsoluteFill>
  );
};
