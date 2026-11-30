import React from "react";
import { DISPLAY } from "../../lib/fonts";
import { clamp, ease, ramp, spr, useStage } from "../../lib/motion";
import { C } from "../../theme";
import { SCREEN, useFilm } from "../context";
import bars from "../../data/bars.json";
import { fastStretches } from "../fast";
import { Device, ShotVideo, Touches, camAt } from "../parts/Device";
import { FastBadge } from "../parts/FastBadge";
import { HomeButton, HomeWithPip } from "../parts/Home";
import { Icon } from "../parts/icons";
import { VoiceLine } from "../parts/VoiceLine";
import { AppLogo, type AppId } from "../parts/Logos";
import { Rise } from "./Rise";

type Step = { key: keyof ReturnType<typeof useFilm>["copy"]["steps"]; from: number; logos?: AppId[]; icon?: "pip" | "moon" | "play"; n?: number; note?: string };

/** Paper rises with the phone on it: the real recordings, step by step, with the step above the phone and what is
 *  said below it. The camera moves in on what is tapped. */
export const PhoneScene: React.FC = () => {
  const { W: win, L, copy, lang, dir, tl, edit, T } = useFilm();
  const { t, W, H } = useStage();
  if (t < win.phone[0] || t > win.phone[1]) return null;
  const u = L.u;

  const steps: Step[] = [
    { key: "play", from: tl.S("ff") - 0.5, logos: ["firefox"], n: 1 },
    { key: "musicless", from: tl.S("menu") - 0.25, logos: ["musicless"], n: 2 },
    { key: "extras", from: tl.S("extras") - 0.25, logos: ["ublock", "vbpf"], n: 3 },
    { key: "watch", from: tl.S("yt") - 0.25, icon: "play", n: 4 },
    // the small window is Firefox's own; the screen-off play is the extra's
    { key: "pip", from: tl.S("pip") - 0.25, icon: "pip", note: copy.by.pip },
    { key: "off", from: tl.S("off") - 0.2, icon: "moon", note: copy.by.off },
  ];
  const cur = steps.reduce((a, s, i) => (t >= s.from ? i : a), 0);

  const shot = edit.shots.find((s) => t >= s.start && t < s.end) ?? edit.shots[edit.shots.length - 1];
  const cam = camAt(edit.cams, t, 1000 * u);
  const dim = edit.dim ? Math.min(ramp(t, edit.dim[0], 0.35, ease.inOut), 1 - ramp(t, edit.dim[1], 0.35, ease.inOut)) : 0;
  const src = shot.srcAt(t);
  // the status bar takes the colour of the real one at this moment of the take; over the drawn home screen it is clear
  const home = !!shot.pip && t >= shot.pip.at;
  const tone = ((bars as Record<string, Record<string, string[]>>)[lang]?.[shot.take] ?? [])[Math.max(0, Math.round(src * 10))] ?? shot.bar[0];
  const barBg = home ? "rgba(0,0,0,0)" : tone;
  const leave = ramp(t, T.outro - 0.05, 0.5, ease.inOut);

  // what is being said, under the phone: a sentence split at its pauses is one caption, from its first part to its last
  const groups: { id: string; start: number; end: number; caption: string }[] = [];
  tl.order.filter((c) => !c.id.startsWith("hook") && c.id !== "cta").forEach((c) => {
    const g = groups[groups.length - 1];
    if (g && g.id === c.group) {
      g.end = c.end;
      g.caption += " " + c.caption;
    } else groups.push({ id: c.group, start: c.start, end: c.end, caption: c.caption });
  });
  const line = [...groups].reverse().find((g) => t >= g.start - 0.15 && t < g.end + 0.6);

  // a stretch of the take sped up says so (src/film/fast.ts)
  const fast = fastStretches(edit, lang).find((f) => t >= f.from - 0.1 && t < f.to);

  return (
    <Rise t={t} at={T.paper} color={C.paper} H={H} u={u}>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - leave }}>
        <Device t={t} cx={L.phone.cx} cy={L.phone.cy} s={L.phone.s} cam={cam} bar={{ bg: barBg, fg: "#ffffff" }} dim={dim}
          over={
            <>
              {shot.masks.filter((m) => src >= m.src[0] && src < m.src[1]).map((m, i) => (
                <div key={i} style={{ position: "absolute", left: m.rect[0], top: m.rect[1], width: m.rect[2] - m.rect[0], height: m.rect[3] - m.rect[1], background: m.fill, zIndex: 6 }} />
              ))}
              {edit.home !== null && <HomeButton at={edit.home} t={t} rtl={dir === "rtl"} label={copy.home} />}
              <Touches touches={edit.touches} t={t} />
              {dim > 0 && (
                // the screen is off; the sound goes on
                <div style={{ position: "absolute", inset: 0, zIndex: 11, opacity: dim }}>
                  <div style={{ position: "absolute", left: 0, right: 0, top: 760, display: "flex", justifyContent: "center" }}>
                    <Icon name="moon" size={170} color={C.paper} stroke={1.6} />
                  </div>
                  <div style={{ position: "absolute", left: 0, top: 1100 }}>
                    <VoiceLine t={t} y={110} width={1080} u={1.6} at={edit.dim![0] + 0.15} color={C.paper} amp={70} />
                  </div>
                </div>
              )}
            </>
          }>
          {edit.shots.map((s, i) => (s.pip && t >= s.pip.at + 0.6 ? null : <ShotVideo key={i} shot={s} lang={lang} />))}
          {edit.shots.filter((s) => s.pip).map((s, i) => <HomeWithPip key={`pip${i}`} shot={s} t={t} lang={lang} rtl={dir === "rtl"} />)}
        </Device>

        {/* paper bands the phone slides under when the camera moves in: the step above, what is said below */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: L.head.band + 40 * u, background: `linear-gradient(${C.paper} 0%, ${C.paper} ${(L.head.band / (L.head.band + 40 * u)) * 100}%, rgba(244,237,224,0) 100%)` }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: L.caption.band - 40 * u, bottom: 0, background: `linear-gradient(rgba(244,237,224,0) 0%, ${C.paper} ${(40 * u / (H - L.caption.band + 40 * u)) * 100}%, ${C.paper} 100%)` }} />

        {/* the step, above the phone */}
        {steps.map((s, i) => {
          const inK = spr(t, s.from, { stiffness: 210, damping: 18 });
          const next = steps[i + 1];
          const out = next ? ramp(t, next.from - 0.05, 0.3, ease.inOut) : 0;
          if (t < s.from - 0.05 || out >= 1 || i < cur - 1) return null;
          return (
            <div key={s.key} style={{ position: "absolute", left: 40 * u, right: 40 * u, top: L.head.top, height: L.head.height, display: "flex", alignItems: "center", justifyContent: "center", gap: 28 * u, direction: dir,
              opacity: clamp(inK * 1.5) * (1 - out), transform: `translateY(${(1 - inK) * 40 * u - out * 30 * u}px)` }}>
              <div style={{ flex: "none", filter: "drop-shadow(0 10px 18px rgba(31,29,26,0.18))" }}>
                {s.logos ? (
                  <div style={{ display: "flex", gap: 14 * u }}>{s.logos.map((id) => <AppLogo key={id} id={id} size={(s.logos!.length > 1 ? 96 : 112) * u} k={1} />)}</div>
                ) : (
                  <div style={{ width: 112 * u, height: 112 * u, borderRadius: 28 * u, background: C.ink, display: "grid", placeItems: "center" }}>
                    <Icon name={s.icon!} size={60 * u} color={C.paper} stroke={2} fill={s.icon === "play" ? C.paper : "none"} />
                  </div>
                )}
              </div>
              <div style={{ minWidth: 0 }}>
                {(s.n || s.note) && <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 34 * u, color: C.muted, lineHeight: 1.2, whiteSpace: "nowrap" }}>{s.n ? copy.stepOf(s.n) : s.note}</div>}
                <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: (copy.steps[s.key].length > 22 ? 46 : 58) * u, color: C.ink, lineHeight: 1.15, letterSpacing: dir === "ltr" ? "-0.02em" : 0 }}>
                  {copy.steps[s.key]}
                </div>
              </div>
            </div>
          );
        })}

        {/* sped up */}
        {fast && <FastBadge t={t} f={fast} u={u} top={L.head.band + 20 * u} />}

        {/* what is said */}
        {line && (
          <div key={line.id} style={{ position: "absolute", left: 50 * u, right: 50 * u, top: L.caption.top, textAlign: "center", direction: dir, fontFamily: DISPLAY, fontWeight: 500, fontSize: L.caption.size, lineHeight: dir === "rtl" ? 1.5 : 1.3, color: C.ink,
            opacity: Math.min(ramp(t, line.start - 0.15, 0.2), 1 - ramp(t, line.end + 0.4, 0.2)) }}>
            {line.caption}
          </div>
        )}
      </div>
    </Rise>
  );
};

export const SCREEN_W = SCREEN.w;
