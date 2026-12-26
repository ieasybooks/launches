import React from "react";
import { Img, staticFile } from "remotion";
import { DISPLAY } from "../fonts";
import { ramp } from "../motion";
import type { Theme } from "../theme";
import { useLang } from "./lang";
import { swift } from "./Text";

/** The project's own logo and name, above the headline. */
export const Tag: React.FC<{ t: number; at?: number; logo?: string; name: string; th: Theme; height?: number; plate?: string }> = ({ t, at = 0.2, logo, name, th, height = 64, plate }) => {
  const k = ramp(t, at, 0.6, swift);
  return (
    <div style={useLang().f({ display: "flex", direction: "rtl", alignItems: "center", gap: 20, opacity: k, transform: `translateX(${(1 - k) * 36}px)`, marginBottom: 22, height: 84 })}>
      {logo ? (
        plate ? (
          <span style={{ width: 84, height: 84, borderRadius: 20, background: plate, display: "grid", placeItems: "center" }}>
            <Img src={staticFile(`logos/${logo}`)} style={{ height, width: "auto" }} />
          </span>
        ) : (
          <Img src={staticFile(`logos/${logo}`)} style={{ height, width: "auto" }} />
        )
      ) : null}
      <span style={{ fontFamily: DISPLAY, fontWeight: 650, fontSize: 52, color: th.ink }}>{name}</span>
    </div>
  );
};
