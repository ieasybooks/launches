import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import { DISPLAY, UI } from "../../lib/fonts";
import { clamp, ease, lerp, pop, ramp, spr, useStage } from "../../lib/motion";
import { C } from "../../theme";
import { useFilm } from "../context";
import { Note } from "../parts/Brand";
import { Icon, type IconName } from "../parts/icons";
import { AppLogo } from "../parts/Logos";
import { FlyingNote, Staff } from "../parts/Notes";
import { VoiceLine } from "../parts/VoiceLine";
import { streamNotes } from "./notes";

/** The hook, on ink. Musicless first: a YouTube player with music streaming around it; the notes snap the way
 *  Musicless's note does and a voice line stays. Then the player goes into a phone, and the two free extras each
 *  land on their word: an ad pops up and uBlock Origin blocks it; the screen goes dark while the voice plays on (Video
 *  Background Play Fix). Then Firefox's own small window: the screen wakes and the player shrinks into its corner. */
export const Hook: React.FC = () => {
  const { T, W: win, L, copy, lang, dir } = useFilm();
  const { t, W } = useStage();
  if (t > win.hook[1]) return null;
  const u = L.u;
  const cx = W / 2;

  // everything leaves as the paper rises
  const leave = ramp(t, T.paper - 0.45, 0.45, ease.inOut);

  // the player: big, then at the top of a phone's screen, then a small window in its corner
  const phone = { w: 600 * u, h: 1200 * u, cy: 1190 * u };
  const big = { w: 960 * u, cx, cy: 1090 * u };
  const inW = phone.w - 40 * u;
  const inPhone = { w: inW, cx, cy: phone.cy - phone.h / 2 + 70 * u + (inW * 9) / 32 };
  const small = { w: 330 * u, cx: cx + phone.w / 2 - 36 * u - 165 * u, cy: phone.cy + phone.h / 2 - 150 * u - 93 * u };
  const phoneK = ramp(t, T.phone - 0.15, 0.7, ease.inOut);
  const pipK = ramp(t, T.window - 0.08, 0.7, ease.inOut);
  // the screen goes off on "screen", and wakes for the small window
  const pw = lerp(lerp(big.w, inPhone.w, phoneK), small.w, pipK);
  const ph = (pw * 9) / 16;
  const pcx = lerp(lerp(big.cx, inPhone.cx, phoneK), small.cx, pipK);
  const pcy = lerp(lerp(big.cy, inPhone.cy, phoneK), small.cy, pipK);
  const f = pw / big.w;
  const dark = ramp(t, T.screen - 0.05, 0.45, ease.inOut) * (1 - ramp(t, T.window - 0.4, 0.35, ease.inOut));

  // the music: two staves of notes, snapping on "music"; the voices stay
  const staffY = [big.cy - 395 * u, big.cy + 400 * u];
  const notes = [
    ...streamNotes(W, staffY[0], 44 * u, u, t, T.music, { x: cx, y: big.cy }, 12),
    ...streamNotes(W, staffY[1], 44 * u, u, t, T.music, { x: cx, y: big.cy }, 12, 3.3).map((n) => ({ ...n, seed: n.seed + 40 })),
  ];
  const part = ramp(t, T.music + 0.05, 0.75, ease.inOut);
  const staffFade = 1 - ramp(t, T.music + 0.55, 0.3);
  const voiceOut = ramp(t, T.phone - 0.2, 0.4, ease.inOut);

  // an ad pops up and uBlock Origin blocks it, on "ads"
  const adIn = ramp(t, T.ads - 0.55, 0.2, ease.out);
  const adOut = ramp(t, T.ads + 0.05, 0.35, ease.inOut);
  const ad = adIn * (1 - adOut);
  const shield = pop(t, T.ads - 0.08, 300, 14);
  const shieldOut = ramp(t, T.ads + 0.8, 0.35, ease.inOut);
  // Video Background Play Fix keeps it playing with the screen off; the small window is Firefox's own
  const vb = pop(t, T.screen + 0.3, 260, 15);
  const ff = pop(t, T.window + 0.25, 260, 15);

  const titleStyle: React.CSSProperties = {
    position: "absolute", left: 50 * u, right: 50 * u, top: 120 * u, fontFamily: DISPLAY, fontWeight: 600, fontSize: 86 * u, lineHeight: L.lh,
    letterSpacing: dir === "ltr" ? "-0.025em" : 0, color: C.paper, textAlign: "center", direction: dir,
  };
  const perkIcon = (name: string, size: number, k: number) =>
    name === "note" ? <Note size={size} k={k} fill={C.paper} /> : <Icon name={name as IconName} size={size} color={C.paper} stroke={2.1} />;

  return (
    <div style={{ position: "absolute", inset: 0, background: C.ink, overflow: "hidden", opacity: 1 - leave }}>
      {/* the staves and their notes */}
      <div style={{ position: "absolute", inset: 0, opacity: staffFade }}>
        {staffY.map((y, i) => <Staff key={i} y={y} gap={44 * u} width={W} part={part} color={C.paper} opacity={0.15} thickness={2.4 * u} />)}
      </div>
      {notes.map((n) => <FlyingNote key={n.seed} spec={n} t={t} color={C.paper} u={u} />)}

      {/* the title, already there on the first frame */}
      <div style={titleStyle}>
        {copy.title.map((row, i) => <div key={i}>{row}</div>)}
      </div>

      {/* the four promises, each landing on its word */}
      <div style={{ position: "absolute", left: 70 * u, right: 70 * u, top: 365 * u, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22 * u, direction: dir }}>
        {copy.perks.map((p, i) => {
          const at = T.perks[i];
          const k = spr(t, at - 0.06, { stiffness: 260, damping: 17 });
          const lit = t > at - 0.06;
          return (
            <div key={i} style={{ height: 96 * u, borderRadius: 48 * u, border: `${2.4 * u}px solid ${lit ? C.paper : C.inkLine}`, background: lit ? "rgba(244,237,224,0.08)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", gap: 18 * u, opacity: 0.25 + 0.75 * clamp(k * 1.4), transform: `scale(${0.92 + 0.08 * k})` }}>
              {perkIcon(p.icon, 40 * u, p.icon === "note" ? ease.outQuint(ramp(t, T.music, 0.5, ease.linear)) : 0)}
              <span style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 40 * u, color: C.paper, whiteSpace: "nowrap" }}>{p.text}</span>
            </div>
          );
        })}
      </div>

      {/* the voices stay: a voice line under the player once the music is gone */}
      {voiceOut < 1 && (
        <div style={{ position: "absolute", left: 0, top: big.cy + (big.w * 9) / 32 + 90 * u, opacity: 1 - voiceOut }}>
          <VoiceLine t={t} y={60 * u} width={W} u={u} at={T.voices - 0.1} color={C.paper} amp={44} />
        </div>
      )}

      {/* the phone, around the player */}
      <div style={{ position: "absolute", left: cx - phone.w / 2, top: phone.cy - phone.h / 2, width: phone.w, height: phone.h, borderRadius: 70 * u, border: `${3 * u}px solid rgba(244,237,224,${0.4 * phoneK})`, background: `rgba(0,0,0,${0.85 * dark})`, opacity: phoneK, transform: `scale(${0.94 + 0.06 * phoneK})` }}>
        {/* the video's page under the player, then a home screen's rows once it is a small window */}
        <div style={{ position: "absolute", left: 30 * u, right: 30 * u, top: 110 * u + (inW * 9) / 16, opacity: 0.6 * (1 - pipK) }}>
          {[0.85, 0.55, 0, 1, 0.9, 0.7, 0, 1, 0.8].map((w, i) => (
            <div key={i} style={{ height: (w ? 26 : 30) * u, width: `${w * 100}%`, borderRadius: 13 * u, background: w ? "rgba(244,237,224,0.13)" : "transparent", marginBottom: 22 * u }} />
          ))}
        </div>
        <div style={{ position: "absolute", left: 60 * u, right: 60 * u, top: 140 * u, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 46 * u, opacity: 0.5 * pipK * (1 - dark) }}>
          {Array.from({ length: 16 }, (_, i) => <div key={i} style={{ aspectRatio: "1", borderRadius: 26 * u, background: "rgba(244,237,224,0.13)" }} />)}
        </div>
        {dark > 0 && (
          <div style={{ position: "absolute", left: 0, top: 0, width: phone.w, height: phone.h, opacity: dark }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: phone.h * 0.32, display: "flex", justifyContent: "center" }}>
              <Icon name="moon" size={92 * u} color={C.paper} stroke={1.8} />
            </div>
            <div style={{ position: "absolute", left: 0, top: phone.h * 0.55 - 100 * u }}>
              <VoiceLine t={t} y={100 * u} width={phone.w} u={u} at={T.screen + 0.1} color={C.paper} amp={40} />
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: phone.h * 0.74, display: "flex", justifyContent: "center", transform: `scale(${vb})`, filter: "drop-shadow(0 16px 30px rgba(0,0,0,0.5))" }}>
              <AppLogo id="vbpf" size={130 * u} k={1} />
            </div>
          </div>
        )}
      </div>

      {/* the player */}
      <div style={{ position: "absolute", left: pcx - pw / 2, top: pcy - ph / 2, width: pw, height: ph, borderRadius: lerp(30, 18, Math.max(phoneK, pipK)) * u, overflow: "hidden", background: "#000", boxShadow: "0 40px 90px -30px rgba(0,0,0,0.8)", opacity: 1 - dark }}>
        <OffthreadVideo src={staticFile(`media/largest-star-${lang}.mp4`)} trimBefore={Math.round(17.75 * 60)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        {/* YouTube's progress bar: an ad's is yellow */}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 7 * u * Math.max(f, 0.6), background: "rgba(255,255,255,0.3)" }}>
          <div style={{ width: `${8 + t * 3}%`, height: "100%", background: ad > 0.5 ? "#ffcc00" : C.ytRed }} />
        </div>
        {ad > 0 && (
          <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${0.35 * ad})`, opacity: ad, transform: `scale(${1 - 0.06 * adOut})` }}>
            <div style={{ position: "absolute", left: 24 * u * f, bottom: 30 * u * f, display: "flex", alignItems: "center", gap: 12 * u * f, fontFamily: UI, fontSize: 30 * u * f, color: "#fff", direction: "ltr" }}>
              <span style={{ background: "#ffcc00", color: "#0f0f0f", fontWeight: 700, borderRadius: 6 * u * f, padding: `${2 * u * f}px ${12 * u * f}px` }}>Ad</span>
              <span style={{ textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}>0:15</span>
            </div>
            <div style={{ position: "absolute", right: 0, bottom: 30 * u * f, background: "rgba(0,0,0,0.72)", color: "#fff", fontFamily: UI, fontSize: 30 * u * f, padding: `${16 * u * f}px ${26 * u * f}px`, borderRadius: `${6 * u * f}px 0 0 ${6 * u * f}px`, direction: "ltr" }}>
              Skip in 5 ▸
            </div>
          </div>
        )}
      </div>
      {/* uBlock Origin blocks it */}
      {t > T.ads - 0.1 && shieldOut < 1 && (
        <div style={{ position: "absolute", left: pcx - 80 * u, top: pcy - 80 * u, width: 160 * u, height: 160 * u, transform: `scale(${shield})`, opacity: 1 - shieldOut, filter: "drop-shadow(0 20px 40px rgba(0,0,0,0.5))" }}>
          <AppLogo id="ublock" size={160 * u} />
        </div>
      )}
      {/* Firefox, beside its small window */}
      {t > T.window + 0.2 && (
        <div style={{ position: "absolute", left: small.cx - small.w / 2 - 150 * u, top: small.cy - 60 * u, width: 120 * u, height: 120 * u, transform: `scale(${ff})`, filter: "drop-shadow(0 16px 30px rgba(0,0,0,0.5))" }}>
          <AppLogo id="firefox" size={120 * u} k={1} />
        </div>
      )}
    </div>
  );
};
