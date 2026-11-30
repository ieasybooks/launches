import React from "react";
import { Freeze, OffthreadVideo, staticFile, useVideoConfig } from "remotion";
import { UI } from "../../lib/fonts";
import { DISPLAY } from "../../lib/fonts";
import { clamp, ease, lerp, ramp, spr } from "../../lib/motion";
import { C } from "../../theme";
import { SCREEN } from "../context";
import type { Shot } from "../edit";
import { ShotVideo } from "./Device";
import { Icon } from "./icons";
import { AppLogo } from "./Logos";

/** Where the video sits on the recorded screen: full screen (the landscape screen, letterboxed into the portrait
 *  recording; its 16:9 picture between the pillars), and in the small window Android puts over the home screen. The
 *  small window is inset a little so the recording's rounded corners (and the owner's wallpaper in them) stay out. */
export const FS_VIDEO = { x0: 108, y0: 957, x1: 972, y1: 1443 };
export const PIP = { x0: 499, y0: 2013, x1: 1031, y1: 2309, r: 22 };

/** A plain home screen, drawn in place of the owner's: a dusk wallpaper, the time, and a row of apps with Firefox. */
const HomeScreen: React.FC<{ rtl: boolean }> = ({ rtl }) => {
  const icon = (bg: string, glyph: React.ReactNode, key: string) => (
    <div key={key} style={{ width: 150, height: 150, borderRadius: "50%", background: bg, display: "grid", placeItems: "center", boxShadow: "0 8px 20px rgba(0,0,0,0.25)" }}>
      <svg width="76" height="76" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{glyph}</svg>
    </div>
  );
  const apps = [
    icon("#2f9e5b", <path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />, "phone"),
    icon("#3b6fd9", <path d="M4 5h16v11H9l-5 4Z" />, "msg"),
    icon("#5b5f6b", <><path d="M4 8h3l2-3h6l2 3h3v11H4Z" /><circle cx="12" cy="13" r="3.5" /></>, "cam"),
    <div key="ff" style={{ width: 150, height: 150, borderRadius: "50%", background: "#20123a", display: "grid", placeItems: "center", boxShadow: "0 8px 20px rgba(0,0,0,0.25)" }}>
      <AppLogo id="firefox" size={112} />
    </div>,
  ];
  return (
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(120% 70% at 30% 18%, #5d6f93 0%, #3a4766 38%, #222a40 70%, #161a27 100%)", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: -200, top: 1380, width: 1500, height: 900, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(244,237,224,0.12), rgba(244,237,224,0))" }} />
      <div style={{ position: "absolute", left: 90, right: 90, top: 300, direction: rtl ? "rtl" : "ltr", fontFamily: UI, color: "#fff" }}>
        <div style={{ fontSize: 190, fontWeight: 300, lineHeight: 1, letterSpacing: "-0.02em", direction: "ltr", textAlign: rtl ? "right" : "left" }}>10:24</div>
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, top: 1660, display: "flex", justifyContent: "space-between", direction: rtl ? "rtl" : "ltr" }}>{apps}</div>
    </div>
  );
};

/** From the moment Home is pressed (`shot.pip.at`): the home screen comes up, the full-screen video (a still of its
 *  last frame) shrinks into the small window, and the window then plays the recording's own small window. */
export const HomeWithPip: React.FC<{ shot: Shot; t: number; lang: string; rtl: boolean }> = ({ shot, t, lang, rtl }) => {
  const { fps } = useVideoConfig();
  const pip = shot.pip!;
  if (t < pip.at - 0.05) return null;
  const MOVE = 0.55;
  const k = ease.inOut(clamp((t - pip.at) / MOVE));
  const homeIn = ramp(t, pip.at - 0.05, 0.3, ease.out);
  const src = staticFile(`footage/${lang}/${shot.take}.mp4`);
  const r = {
    x0: lerp(FS_VIDEO.x0, PIP.x0, k), y0: lerp(FS_VIDEO.y0, PIP.y0, k),
    x1: lerp(FS_VIDEO.x1, PIP.x1, k), y1: lerp(FS_VIDEO.y1, PIP.y1, k),
  };
  const live = t >= pip.at + MOVE;
  const w = r.x1 - r.x0, h = r.y1 - r.y0;
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 3 }}>
      <div style={{ position: "absolute", inset: 0, opacity: homeIn, transform: `scale(${1.06 - 0.06 * homeIn})` }}>
        <HomeScreen rtl={rtl} />
      </div>
      <div style={{ position: "absolute", left: r.x0, top: r.y0, width: w, height: h, borderRadius: lerp(0, PIP.r, k), overflow: "hidden", background: "#000", boxShadow: `0 18px 40px rgba(0,0,0,${0.45 * k})` }}>
        {live ? (
          <div style={{ position: "absolute", left: -PIP.x0, top: -PIP.y0, width: SCREEN.w, height: SCREEN.h }}>
            <ShotVideo shot={shot} lang={lang} />
          </div>
        ) : (
          // the full-screen picture's last frame, stretched from its 16:9 box into the window as it moves
          <div style={{ position: "absolute", left: 0, top: 0, width: FS_VIDEO.x1 - FS_VIDEO.x0, height: FS_VIDEO.y1 - FS_VIDEO.y0, transform: `scale(${w / (FS_VIDEO.x1 - FS_VIDEO.x0)}, ${h / (FS_VIDEO.y1 - FS_VIDEO.y0)})`, transformOrigin: "0 0", overflow: "hidden" }}>
            <Freeze frame={0}>
              <OffthreadVideo src={src} trimBefore={Math.round(pip.fsFrame * fps)} muted style={{ position: "absolute", left: -FS_VIDEO.x0, top: -FS_VIDEO.y0, width: SCREEN.w, height: SCREEN.h }} />
            </Freeze>
          </div>
        )}
      </div>
    </div>
  );
};

/** The phone's buttons, drawn as Home is pressed (`at`). Full-screen video hides them, and Home was pressed from the
 *  computer, so the film shows the bar coming up with its middle button marked, and the touch lands there (the
 *  touch and its ring are the edit's, src/film/edit.ts). Drawn in recorded pixels. */
export const HomeButton: React.FC<{ at: number; t: number; rtl: boolean; label: string }> = ({ at, t, rtl, label }) => {
  const a = at - 1.5;
  if (t < a || t > at + 1) return null;
  const k = ramp(t, a, 0.35, ease.out) * (1 - ramp(t, at + 0.4, 0.45, ease.inOut));
  const chip = spr(t, a + 0.15, { stiffness: 260, damping: 16 }) * (1 - ramp(t, at + 0.1, 0.3, ease.inOut));
  const top = SCREEN.h - SCREEN.nav;
  const cy = SCREEN.h - SCREEN.nav / 2;
  const side = { stroke: "#fff", strokeWidth: 2.2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const recents = <svg width="64" height="64" viewBox="0 0 24 24" {...side}><path d="M7 6v12M12 6v12M17 6v12" /></svg>;
  const back = <svg width="64" height="64" viewBox="0 0 24 24" {...side}><path d={rtl ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} /></svg>;
  const homeKey = <svg width="76" height="76" viewBox="0 0 24 24" {...side} strokeWidth={2.6}><rect x="5" y="5" width="14" height="14" rx="4.5" /></svg>;
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 7, pointerEvents: "none", opacity: k }}>
      <div style={{ position: "absolute", left: 0, top, width: SCREEN.w, height: SCREEN.nav, background: "rgba(18,18,18,0.92)", transform: `translateY(${(1 - ease.out(clamp((t - a) / 0.35))) * 40}px)` }}>
        {[rtl ? back : recents, homeKey, rtl ? recents : back].map((g, i) => (
          <div key={i} style={{ position: "absolute", left: SCREEN.w * [0.2, 0.5, 0.8][i] - 50, top: SCREEN.nav / 2 - 50, width: 100, height: 100, display: "grid", placeItems: "center", opacity: i === 1 ? 1 : 0.45 }}>{g}</div>
        ))}
      </div>
      {/* the label, over the button */}
      <div style={{ position: "absolute", left: 0, right: 0, top: cy - 300, display: "flex", justifyContent: "center", opacity: clamp(chip * 1.6), transform: `translateY(${(1 - chip) * 30}px) scale(${0.85 + 0.15 * chip})`, transformOrigin: "50% 100%" }}>
        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 22, height: 128, padding: "0 46px 0 38px", borderRadius: 64, background: C.paper, color: C.ink, direction: rtl ? "rtl" : "ltr", boxShadow: "0 16px 40px rgba(0,0,0,0.5)" }}>
          <Icon name="home" size={68} color={C.ink} stroke={2.2} />
          <span style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 70, lineHeight: 1 }}>{label}</span>
          <div style={{ position: "absolute", left: "50%", bottom: -18, width: 36, height: 36, marginLeft: -18, background: C.paper, transform: "rotate(45deg)", borderRadius: 6 }} />
        </div>
      </div>
    </div>
  );
};
