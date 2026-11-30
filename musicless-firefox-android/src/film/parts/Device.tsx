import React from "react";
import { Freeze, OffthreadVideo, Sequence, staticFile, useVideoConfig } from "remotion";
import { UI } from "../../lib/fonts";
import { clamp, ease, lerp } from "../../lib/motion";
import { SCREEN, useFilm } from "../context";
import type { Cam, Shot, Touch } from "../edit";

// A Galaxy Note 20, drawn around the real recordings: a thin dark body with rounded corners and a punch-hole camera.
// (The recordings are the Note 20's own screen, 1080 × 2400.)
// The screen is the recording, in recorded pixels (1080 × 2400), scaled as a whole by the camera. Its status bar is
// redrawn (the recording's carries the owner's notifications); in Arabic it mirrors, as Android does.

const BEZEL = 26;
const RADIUS = 92;

export const StatusBar: React.FC<{ rtl: boolean; bg: string; fg: string }> = ({ rtl, bg, fg }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: SCREEN.w, height: SCREEN.status, background: bg, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 64px 0", boxSizing: "border-box", direction: rtl ? "rtl" : "ltr", fontFamily: UI, fontSize: 36, fontWeight: 500, color: fg, zIndex: 5 }}>
    <span style={{ direction: "ltr" }}>10:24</span>
    <span style={{ display: "flex", gap: 14, alignItems: "center", direction: "ltr" }}>
      <svg width="40" height="40" viewBox="0 0 24 24"><path d="M12 20.5 1.2 9.2a15.4 15.4 0 0 1 21.6 0Z" fill={fg} /></svg>
      <svg width="36" height="36" viewBox="0 0 24 24"><path d="M3 21h18V3Z" fill={fg} /></svg>
      <svg width="26" height="42" viewBox="0 0 11 18"><rect x="0.5" y="2" width="10" height="15.5" rx="2" fill="none" stroke={fg} strokeWidth="1" /><rect x="3.5" y="0" width="4" height="2" rx="0.6" fill={fg} /><rect x="2" y="5" width="7" height="11" rx="1" fill={fg} /></svg>
    </span>
  </div>
);

/** A touch on the glass: a soft disc that comes down, presses and opens out into a ring. `k` runs −1 → 0 (arriving,
 *  0 is the moment of the tap) → 1 (gone). Drawn in recorded pixels. */
export const TouchDisc: React.FC<{ x: number; y: number; k: number; dark?: boolean }> = ({ x, y, k, dark = true }) => {
  if (k <= -1 || k >= 1) return null;
  const c = dark ? "244,237,224" : "31,29,26";
  const arrive = clamp(k + 1);
  const after = clamp(k);
  const R = 58;
  const r = R * (1.25 - 0.25 * ease.out(arrive)) * (1 - 0.14 * Math.sin(Math.PI * clamp(k / 0.25)));
  const o = (k < 0 ? ease.out(arrive) : 1 - ease.inOut(clamp(k / 0.55))) * 0.95;
  const ring = after > 0 ? ease.out(clamp(after / 0.6)) : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, pointerEvents: "none", zIndex: 8 }}>
      {ring > 0 && ring < 1 && (
        <div style={{ position: "absolute", left: -R - 70 * ring, top: -R - 70 * ring, width: 2 * R + 140 * ring, height: 2 * R + 140 * ring, borderRadius: "50%", border: `5px solid rgba(${c},${0.55 * (1 - ring)})` }} />
      )}
      <div style={{ position: "absolute", left: -r, top: -r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `rgba(${c}, ${0.35 * o})`, border: `4px solid rgba(${c},${0.7 * o})`, boxShadow: `0 6px 24px rgba(0,0,0,${0.35 * o})` }} />
    </div>
  );
};

/** Where the next tap will land, a moment before it: a ring that pulses and closes in on the button, so the eye
 *  is there before the finger. `k` runs 0 → 1 over its life. Drawn in recorded pixels. */
export const TargetRing: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => {
  if (k <= 0 || k >= 1) return null;
  const o = Math.min(ease.out(clamp(k / 0.2)), 1 - ease.inOut(clamp((k - 0.8) / 0.2)));
  const R = 64 + 34 * (1 - ease.out(clamp(k / 0.45))) + 6 * Math.sin(k * Math.PI * 4);
  return (
    <div style={{ position: "absolute", left: x - R, top: y - R, width: 2 * R, height: 2 * R, borderRadius: "50%", pointerEvents: "none", zIndex: 8,
      border: `6px solid rgba(244,237,224,${0.9 * o})`, boxShadow: `0 0 0 3px rgba(31,29,26,${0.45 * o}), inset 0 0 0 3px rgba(31,29,26,${0.35 * o})` }} />
  );
};

/** Where the touches are at time t: taps as discs (with a ring on the button just before), swipes as a disc that
 *  travels. */
export const Touches: React.FC<{ touches: Touch[]; t: number }> = ({ touches, t }) => (
  <>
    {touches.map((e, i) => {
      if (e.kind === "tap") {
        const k = t < e.at ? (t - e.at) / 0.35 : (t - e.at) / 0.6;
        // the ring: from a second before the tap (not before its shot is on screen) until the disc comes down
        const r0 = Math.max(e.at - 1.05, (e.from ?? -Infinity) + 0.1), r1 = e.at - 0.25;
        return (
          <React.Fragment key={i}>
            {r1 - r0 >= 0.3 && <TargetRing x={e.x} y={e.y} k={(t - r0) / (r1 - r0)} />}
            <TouchDisc x={e.x} y={e.y} k={k} />
          </React.Fragment>
        );
      }
      const d = e.dur ?? 0.3;
      if (t < e.at - 0.3 || t > e.at + d + 0.6) return null;
      const p = ease.inOut(clamp((t - e.at) / d));
      const k = t < e.at ? (t - e.at) / 0.3 : t > e.at + d ? (t - e.at - d) / 0.6 : 0;
      return <TouchDisc key={i} x={lerp(e.x, e.x2 ?? e.x, p)} y={lerp(e.y, e.y2 ?? e.y, p)} k={k} />;
    })}
  </>
);

/** One shot's footage: a sequence per retimed piece (a frozen frame where the take holds). */
export const ShotVideo: React.FC<{ shot: Shot; lang: string }> = ({ shot, lang }) => {
  const { fps } = useVideoConfig();
  const src = staticFile(`footage/${lang}/${shot.take}.mp4`);
  return (
    <>
      {shot.pieces.map((p, i) => {
        const from = Math.round(p.from * fps);
        const dur = Math.max(1, Math.round(p.to * fps) - from);
        const v =
          Math.abs(p.rate) < 1e-4 ? (
            <Freeze frame={0}>
              <OffthreadVideo src={src} trimBefore={Math.round(p.src0 * fps)} muted style={{ width: SCREEN.w, height: SCREEN.h }} />
            </Freeze>
          ) : (
            <OffthreadVideo src={src} trimBefore={Math.round(p.src0 * fps)} playbackRate={p.rate} muted style={{ width: SCREEN.w, height: SCREEN.h }} />
          );
        return (
          <Sequence key={i} from={from} durationInFrames={dur} layout="none">
            <div style={{ position: "absolute", inset: 0 }}>{v}</div>
          </Sequence>
        );
      })}
    </>
  );
};

/** The camera at time t: zoom and the screen point it keeps in the middle, eased from key to key. */
export const camAt = (cams: Cam[], t: number, fy0: number) => {
  let z = 1, x = SCREEN.w / 2, y = SCREEN.h / 2, fy = fy0;
  for (const c of cams) {
    if (t <= c.at) break;
    const k = ease.inOut(clamp((t - c.at) / c.dur));
    z = lerp(z, c.z, k);
    x = lerp(x, c.x, k);
    y = lerp(y, c.y, k);
    fy = lerp(fy, c.fy ?? fy0, k);
  }
  return { z, x, y, fy };
};

/** The phone. (cx, cy) is where the screen's centre sits at rest and `s` its scale; the camera zooms in on a screen
 *  point and brings it to (fx, fy). `screen` is drawn over the footage (overlays), in recorded pixels. */
export const Device: React.FC<{
  t: number; cx: number; cy: number; s: number; cam: { z: number; x: number; y: number; fy: number };
  bar: { bg: string; fg: string }; children?: React.ReactNode; over?: React.ReactNode; shadow?: number; dim?: number;
}> = ({ cx, cy, s, cam, bar, children, over, shadow = 1, dim = 0 }) => {
  const { lang } = useFilm();
  const k = clamp((cam.z - 1) / 0.5);
  // at rest the screen's centre is at (cx, cy); zoomed in, the camera's point is at (cx, focusY)
  const S = s * cam.z;
  const px = lerp(cx - (SCREEN.w / 2) * S, cx - cam.x * S, k);
  const py = lerp(cy - (SCREEN.h / 2) * S, cam.fy - cam.y * S, k);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: SCREEN.w, height: SCREEN.h, transform: `translate(${px}px, ${py}px) scale(${S})`, transformOrigin: "0 0" }}>
      <div style={{ position: "absolute", left: -BEZEL, top: -BEZEL, right: -BEZEL, bottom: -BEZEL, borderRadius: RADIUS + BEZEL, background: "#121110", boxShadow: `0 ${90 * shadow}px ${170 * shadow}px -60px rgba(31,29,26,${0.55 * shadow}), 0 30px 60px -30px rgba(31,29,26,${0.4 * shadow}), inset 0 0 0 3px #3a3733` }} />
      <div style={{ position: "absolute", right: -BEZEL - 7, top: 520, width: 8, height: 170, borderRadius: 4, background: "#2a2825" }} />
      <div style={{ position: "absolute", right: -BEZEL - 7, top: 760, width: 8, height: 120, borderRadius: 4, background: "#2a2825" }} />
      <div style={{ position: "absolute", inset: 0, borderRadius: RADIUS, overflow: "hidden", background: "#000", isolation: "isolate" }}>
        {children}
        <StatusBar rtl={lang === "ar"} bg={bar.bg} fg={bar.fg} />
        {over}
        {dim > 0 && <div style={{ position: "absolute", inset: 0, background: "#000", opacity: dim, zIndex: 9 }} />}
        <div style={{ position: "absolute", left: SCREEN.w / 2 - 17, top: 30, width: 34, height: 34, borderRadius: "50%", background: "#0d0c0b", zIndex: 10 }} />
      </div>
    </div>
  );
};
