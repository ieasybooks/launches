import React from "react";
import { Img, staticFile } from "remotion";
import { AppIcon } from "./Brand";

// The browser and the three add-ons, by their own icons: Firefox's logo (mozilla.org), uBlock Origin's (its
// repository), Video Background Play Fix's (its Firefox Add-ons listing) and Musicless's note on ink.
export type AppId = "firefox" | "ublock" | "vbpf" | "musicless";

export const AppLogo: React.FC<{ id: AppId; size: number; k?: number; tile?: boolean; style?: React.CSSProperties }> = ({ id, size, k = 0, tile = false, style }) => {
  // on ink, Musicless's ink tile gets a faint edge so it still reads as a tile
  if (id === "musicless") return <AppIcon size={size} k={k} style={{ borderRadius: size * 0.24, boxShadow: "inset 0 0 0 2px rgba(244,237,224,0.28), 0 0 0 2px rgba(244,237,224,0.22)", ...style }} />;
  const file = { firefox: "brand-ext/firefox.svg", ublock: "brand-ext/ublock-origin.svg", vbpf: "brand-ext/video-background-play-fix.png" }[id];
  // the background-play icon is a grey glyph on transparent: it sits on a white tile, as on its listing
  const onTile = tile || id === "vbpf";
  const pad = onTile ? size * (id === "vbpf" ? 0.14 : 0.12) : 0;
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.24, background: onTile ? "#ffffff" : "transparent", display: "grid", placeItems: "center", flex: "none", boxSizing: "border-box", padding: pad, ...style }}>
      <Img src={staticFile(file)} style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
    </div>
  );
};
