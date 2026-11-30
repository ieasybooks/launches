import React from "react";
import { DISPLAY } from "../../lib/fonts";
import { clamp, ease, ramp, spr, useStage } from "../../lib/motion";
import { C } from "../../theme";
import { useFilm } from "../context";
import { Lockup } from "../parts/Brand";
import { Land } from "../parts/Kinetic";
import { AppLogo, type AppId } from "../parts/Logos";
import { VoiceLine } from "../parts/VoiceLine";

/** The end card, on ink: Musicless's lockup (its note snapping), "on your Android phone", then Firefox and the two
 *  free extras. The voice line runs along the bottom to the last frame. */
export const Outro: React.FC = () => {
  const { T, W: win, L, copy, lang, dir } = useFilm();
  const { t, W } = useStage();
  const [a] = win.outro;
  if (t < a) return null;
  const u = L.u;
  const bg = ramp(t, a, 0.5, ease.inOut);
  // the lockup arrives with the card (or on its word, if that comes first) and snaps as the name is said
  const lockAt = Math.min(T.ctaMusicless - 0.15, a + 0.35);
  const lock = spr(t, lockAt, { stiffness: 200, damping: 16 });
  const snap = ease.outQuint(ramp(t, T.ctaMusicless + 0.25, 0.56, ease.linear));
  const name = ramp(t, lockAt + 0.2, 0.5, ease.out);
  const ids: AppId[] = ["firefox", "ublock", "vbpf"];
  const withK = ramp(t, T.ctaSet + 0.25, 0.4, ease.out);
  return (
    <div style={{ position: "absolute", inset: 0, background: C.ink, opacity: bg }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 420 * u, display: "flex", justifyContent: "center", opacity: clamp(lock * 1.5), transform: `scale(${0.85 + 0.15 * lock})` }}>
        <Lockup lang={lang} height={170 * u} k={snap} name={name} color={C.paper} />
      </div>
      <div style={{ position: "absolute", left: 40 * u, right: 40 * u, top: 690 * u, textAlign: "center", fontFamily: DISPLAY, fontWeight: 500, fontSize: 64 * u, color: C.paper, direction: dir }}>
        <Land at={T.ctaPhone} t={t}>{copy.outro.sub}</Land>
      </div>
      {/* Firefox and the two free extras */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 960 * u, display: "flex", justifyContent: "center", gap: 56 * u, direction: "ltr" }}>
        {ids.map((id, i) => {
          const k = spr(t, T.ctaSet - 0.2 + i * 0.13, { stiffness: 240, damping: 16 });
          return (
            <div key={id} style={{ opacity: clamp(k * 1.6), transform: `scale(${0.7 + 0.3 * k}) translateY(${(1 - k) * 30 * u}px)`, filter: "drop-shadow(0 18px 30px rgba(0,0,0,0.45))" }}>
              <AppLogo id={id} size={150 * u} k={1} />
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 60 * u, right: 60 * u, top: 1170 * u, textAlign: "center", fontFamily: DISPLAY, fontWeight: 500, fontSize: 46 * u, color: C.paper, direction: dir, opacity: 0.85 * withK, transform: `translateY(${(1 - withK) * 20 * u}px)` }}>
        {copy.outro.with}
      </div>
      <div style={{ position: "absolute", left: 0, top: 1700 * u }}>
        <VoiceLine t={t} y={60 * u} width={W} u={u} at={a + 0.5} color={C.paper} amp={30} />
      </div>
    </div>
  );
};
