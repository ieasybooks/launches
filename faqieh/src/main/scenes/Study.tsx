import React from "react";
import { AbsoluteFill } from "remotion";
import { ease, lerp, ramp, useStage } from "../../lib/motion";
import { IPhone } from "../../parts/devices";
import { Crop, Screen } from "../../parts/Page";
import { C } from "../../theme";
import { useMain } from "../context";

// Three beats, each on its word: the demo account's real note on the 47:48 line, its bookmark, and «تابع التعلم»
// in مساحتي on the iPhone, at 47:48 of 1:07:20.
const NOTE = { x: 66, y: 168, w: 460, h: 160 };
const BOOKMARK = { x: 66, y: 168, w: 460, h: 128 };

const Card: React.FC<{ k: number; u: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ k, u, children, style }) => (
  <div
    style={{
      position: "absolute", opacity: k, transform: `translateY(${(1 - k) * 50 * u}px) scale(${lerp(0.97, 1, k)})`,
      borderRadius: 26 * u, overflow: "hidden", background: C.white, boxShadow: `0 ${30 * u}px ${70 * u}px rgba(7,30,27,0.16)`, ...style,
    }}
  >
    {children}
  </div>
);

export const Study: React.FC = () => {
  const { t } = useStage();
  const { T, W: win, L } = useMain();
  if (t < win.study[0] || t > win.study[1]) return null;
  const { W, H, u, rtl, P } = L;
  const appear = ramp(t, win.study[0], 0.4);
  const out = ramp(t, win.study[1] - 0.3, 0.3);
  const kNote = ramp(t, Math.min(T.note - 0.3, win.study[0] + 0.1), 0.6, ease.outQuint);
  const kMark = ramp(t, T.save - 0.25, 0.55, ease.outQuint);
  const kPhone = ramp(t, T.resume - 0.3, 0.6, ease.outQuint);
  const cardW = (P ? 960 : 980) * u;
  const phoneW = (P ? 400 : 330) * u;
  const phoneH = phoneW * (2622 / 1206);
  const side = rtl ? "right" : "left";
  const other = rtl ? "left" : "right";
  const drift = ramp(t, win.study[0], win.study[1] - win.study[0], ease.linear);
  return (
    <AbsoluteFill style={{ background: C.paper, opacity: appear * (1 - out) }}>
      <AbsoluteFill style={{ transform: `scale(${lerp(1, 1.035, drift)})` }}>
        <Card k={kNote} u={u} style={P ? { left: (W - cardW) / 2, top: 140 * u } : { [side]: 130 * u, top: 200 * u }}>
          <Crop id="media-notes-desktop" box={NOTE} width={cardW} />
        </Card>
        <Card k={kMark} u={u} style={P ? { left: (W - cardW) / 2, top: 140 * u + (NOTE.h / NOTE.w) * cardW + 36 * u } : { [side]: 130 * u, top: 200 * u + (NOTE.h / NOTE.w) * cardW + 44 * u }}>
          <Crop id="media-bookmarks-desktop" box={BOOKMARK} width={cardW} />
        </Card>
        <div
          style={{
            position: "absolute", ...(P ? { left: (W - phoneW) / 2, bottom: -phoneH * 0.32 } : { [other]: 170 * u, top: (H - phoneH) / 2 }),
            opacity: kPhone, transform: `translateY(${(1 - kPhone) * 80 * u}px)`,
          }}
        >
          <IPhone w={phoneW}>
            <Screen id="ios-myspace" />
          </IPhone>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
