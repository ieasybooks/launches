import React from "react";
import { Img, staticFile } from "remotion";
import { clamp } from "../lib/motion";
import captures from "../data/capture.json";

export type Box = { x: number; y: number; w: number; h: number };
export type Capture = {
  src: string;
  px: number[];
  viewport?: { width: number; height: number };
  scale?: number;
  boxes?: Record<string, Box>;
  inputFill?: string;
};
export const CAP = captures as Record<string, Capture>;
export const cap = (id: string): Capture => {
  const c = CAP[id];
  if (!c) throw new Error(`capture ${id} is not published (capture/publish.py)`);
  return c;
};
export const hasCap = (id: string) => id in CAP;

/** Where a page camera puts the page: scale and offset (screen px) for a zoom on a focus point (page CSS px). */
export const pageCamera = (screenW: number, screenH: number, pageW: number, pageH: number, zoom: number, fx: number, fy: number) => {
  const s = (screenW / pageW) * zoom;
  const tx = clamp(screenW / 2 - fx * s, screenW - pageW * s, 0);
  const ty = clamp(screenH / 2 - fy * s, screenH - pageH * s, 0);
  return { s, tx, ty, map: (x: number, y: number) => ({ x: tx + x * s, y: ty + y * s }) };
};

/** A captured page filling a `w`×`h` screen, seen through a camera (zoom on a focus point, in the page's CSS px).
 *  Children are positioned in the page's CSS px, so overlays line up with the capture. */
export const Page: React.FC<{
  id: string;
  w: number;
  h: number;
  zoom?: number;
  fx?: number;
  fy?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ id, w, h, zoom = 1, fx, fy, children, style }) => {
  const c = cap(id);
  const pw = c.viewport?.width ?? c.px[0] / 3;
  const ph = c.viewport?.height ?? c.px[1] / 3;
  const cam = pageCamera(w, h, pw, ph, zoom, fx ?? pw / 2, fy ?? ph / 2);
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", ...style }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: pw, height: ph, transformOrigin: "0 0", transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}>
        <Img src={staticFile(c.src)} style={{ position: "absolute", inset: 0, width: pw, height: ph }} />
        {children}
      </div>
    </div>
  );
};

/** A region of a capture (CSS px box), shown `width` px wide. */
export const Crop: React.FC<{ id: string; box: Box; width: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ id, box, width, style, children }) => {
  const c = cap(id);
  const pw = c.viewport?.width ?? c.px[0] / 3;
  const ph = c.viewport?.height ?? c.px[1] / 3;
  const k = width / box.w;
  return (
    <div style={{ position: "relative", width, height: box.h * k, overflow: "hidden", ...style }}>
      <div style={{ position: "absolute", left: -box.x * k, top: -box.y * k, width: pw, height: ph, transformOrigin: "0 0", transform: `scale(${k})` }}>
        <Img src={staticFile(c.src)} style={{ position: "absolute", inset: 0, width: pw, height: ph }} />
        {children}
      </div>
    </div>
  );
};

/** A full-screen phone capture (simulator or emulator PNG) filling its parent. `src` replaces the published file,
 *  e.g. a film copy made by scripts/blur_comments.py. */
export const Screen: React.FC<{ id: string; src?: string; style?: React.CSSProperties }> = ({ id, src, style }) => (
  <Img src={staticFile(src ?? cap(id).src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", ...style }} />
);
