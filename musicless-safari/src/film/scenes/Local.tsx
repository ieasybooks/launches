import React from "react";
import { DISPLAY } from "../../lib/fonts";
import { clamp, ease, ramp, spr, useStage } from "../../lib/motion";
import { C } from "../../theme";
import { useFilm } from "../context";
import { Device, rowOf, screenRect } from "../parts/Devices";
import { Icon } from "../parts/icons";
import { Land } from "../parts/Kinetic";
import { VoiceLine } from "../parts/VoiceLine";

/** "It all runs on your device, and your audio is never uploaded." The three devices again, in ink: on "device" a
 *  lock settles on each screen over its voice line; on "never" the cloud above them, with its upload arrow, is struck
 *  through and fades. */
export const Local: React.FC = () => {
  const { T, W: win, L, copy, dir } = useFilm();
  const { t, W } = useStage();
  const [a, b] = win.local;
  if (t < a || t > b) return null;
  const u = L.u;
  const G = L.local;
  const row = rowOf(W, G.base, G.s, G.gap, L.rtl);
  const inK = ramp(t, a, 0.6, ease.out);
  const out = ramp(t, T.outro - 0.05, 0.5, ease.inOut);
  const cloudK = spr(t, a + 0.35, { stiffness: 200, damping: 18 });
  const cut = ramp(t, T.never + 0.02, 0.3, ease.out);
  const rows = copy.local;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - out, transform: `scale(${1 - 0.04 * out})` }}>
      {/* the words */}
      <div style={{ position: "absolute", left: 40 * u, right: 40 * u, top: G.top, fontFamily: DISPLAY, fontWeight: 600, fontSize: G.size, lineHeight: L.lh, letterSpacing: dir === "ltr" ? "-0.025em" : 0, textAlign: "center", direction: dir }}>
        <div style={{ color: C.ink }}>
          <Land at={T.device - 0.2} t={t}>{rows[0]}</Land>
        </div>
        <div style={{ color: C.muted }}>
          <Land at={T.never - 0.05} t={t}>{rows[1]}</Land>
        </div>
      </div>
      {/* the cloud, which never gets the audio */}
      <div style={{ position: "absolute", left: W / 2 - 90 * u, top: G.cloudY - 90 * u, width: 180 * u, height: 180 * u, opacity: clamp(cloudK * 1.4) * (1 - 0.7 * cut), transform: `scale(${0.8 + 0.2 * cloudK})` }}>
        <Icon name="cloudUp" size={180 * u} color={C.ink} stroke={1.6} />
        <div style={{ position: "absolute", left: 90 * u - 125 * u, top: 92 * u - 4.5 * u, width: 250 * u, height: 9 * u, borderRadius: 5 * u, background: C.ink, transform: `rotate(${dir === "rtl" ? 35 : -35}deg) scaleX(${cut})` }} />
      </div>
      {/* the devices, each working on its own */}
      {row.map((d, i) => {
        const k = spr(t, a + 0.05 + i * 0.07, { stiffness: 190, damping: 18 });
        const lock = spr(t, T.device - 0.12 + i * 0.08, { stiffness: 280, damping: 15 });
        const sr = screenRect(d.kind, d.cx, d.base, d.s);
        const size = Math.min(sr.w, sr.h) * 0.42;
        return (
          <Device key={d.kind} kind={d.kind} cx={d.cx} base={d.base} s={d.s} stroke={C.ink} screenBg={C.ink} lineW={5} opacity={clamp(k * 1.5) * inK} transform={`translateY(${(1 - k) * 80 * u}px)`}>
            <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
              <VoiceLine t={t} y={sr.h * (d.kind === "phone" ? 0.66 : 0.72)} width={sr.w} u={u * 0.5} at={a + 0.35 + i * 0.1} color={C.paper} amp={26} />
            </div>
            <div
              style={{
                position: "absolute", left: sr.w / 2 - size / 2, top: sr.h * (d.kind === "phone" ? 0.38 : 0.36) - size / 2, width: size, height: size, borderRadius: "50%",
                background: C.paper, display: "grid", placeItems: "center", opacity: clamp(lock * 1.6), transform: `scale(${0.5 + 0.5 * lock})`,
              }}
            >
              <Icon name="lock" size={size * 0.52} color={C.ink} stroke={2.2} />
            </div>
          </Device>
        );
      })}
    </div>
  );
};
