import React from "react";
import dom from "../data/dom.json";
import { type Drive, LivePage } from "./LivePage";

export type Box = { x: number; y: number; w: number; h: number };
type DomEntry = { viewport: { width: number; height: number }; theme: string; boxes: Record<string, Box> };
export const DOM = dom as Record<string, DomEntry>;
export const domBox = (id: string, name: string): Box => {
  const b = DOM[id]?.boxes[name];
  if (!b) throw new Error(`no box ${name} in ${id} (capture/snapshot.mjs)`);
  return b;
};

/** A live page shown `width` px wide. With `clip`, only that region (page CSS px) is shown, at the same scale.
 *  `viewHeight` lays the page out in a shorter (or taller) window than it was saved with: its layout can depend on it
 *  (a side menu shows more items in a taller one), so a film shows a page at the height it was approved at. */
export const PagePlane: React.FC<{
  id: string;
  width: number;
  clip?: Box;
  radius?: number;
  drive?: Drive;
  viewHeight?: number;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({ id, width, clip, radius = 0, drive, viewHeight, style, children }) => {
  const saved = DOM[id]?.viewport ?? { width: 1440, height: 900 };
  const vp = { width: saved.width, height: viewHeight ?? saved.height };
  const k = width / vp.width;
  const region = clip ?? { x: 0, y: 0, w: vp.width, h: vp.height };
  return (
    <div style={{ position: "relative", width: region.w * k, height: region.h * k, overflow: "hidden", borderRadius: radius, ...style }}>
      <div style={{ position: "absolute", left: -region.x * k, top: -region.y * k, width: vp.width, height: vp.height, transformOrigin: "0 0", transform: `scale(${k})` }}>
        <LivePage id={id} w={vp.width} h={vp.height} drive={drive} />
      </div>
      {children}
    </div>
  );
};
