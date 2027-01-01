import React from "react";
import { DISPLAY } from "../../lib/fonts";
import { clamp, ease, ramp, spr, useStage } from "../../lib/motion";
import { C } from "../../theme";
import { useFilm } from "../context";
import { Lockup } from "../parts/Brand";
import { Device, rowOf } from "../parts/Devices";
import { Icon } from "../parts/icons";
import { VoiceLine } from "../parts/VoiceLine";

// The end card: the lockup (its note snaps), "Now on Safari", the three devices with their names, "Free" on "free",
// and the website's address typed out as "Get it now" is said. The voice line runs along the bottom to the last frame.
export const typingOf = (T: { get: number }, url: string) => {
  const at = T.get - 0.05;
  return { at, step: Math.min(0.05, 1.05 / Array.from(url).length) };
};

export const Outro: React.FC = () => {
  const { T, W: win, L, copy, lang, dir } = useFilm();
  const { t, W } = useStage();
  const [a] = win.outro;
  if (t < a) return null;
  const u = L.u;
  const O = L.outro;
  const lock = spr(t, a + 0.25, { stiffness: 200, damping: 16 });
  const snap = ease.outQuint(ramp(t, a + 0.52, 0.56, ease.linear));
  const name = ramp(t, a + 0.35, 0.5, ease.out);
  const now = spr(t, a + 0.62, { stiffness: 170, damping: 18 });
  const row = rowOf(W, O.rowBase, O.rowS, O.rowGap, L.rtl);
  const freeK = spr(t, T.free - 0.12, { stiffness: 240, damping: 15 });
  const urlK = spr(t, T.get - 0.25, { stiffness: 200, damping: 16 });
  const typing = typingOf(T, copy.url);
  const typedN = Math.max(0, Math.floor((t - typing.at) / typing.step));
  const typed = Array.from(copy.url).slice(0, typedN).join("");
  return (
    <div style={{ position: "absolute", inset: 0, background: C.paper, opacity: clamp(ramp(t, a, 0.35, ease.inOut)) }}>
      <VoiceLine t={t} y={O.voiceY} width={W} u={u} at={a + 0.4} color={C.ink} amp={30} fade={1 - 0.55 * clamp(ramp(t, a + 0.4, 0.6))} />
      <div style={{ position: "absolute", left: 0, right: 0, top: O.lockTop, display: "flex", justifyContent: "center", opacity: clamp(lock * 1.5), transform: `scale(${0.85 + 0.15 * lock})` }}>
        <Lockup lang={lang} height={O.lockH} k={snap} name={name} color={C.ink} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: O.now, textAlign: "center", fontFamily: DISPLAY, fontWeight: 600, fontSize: 76 * u, lineHeight: 1.2, color: C.ink, direction: dir, letterSpacing: dir === "ltr" ? "-0.025em" : 0, opacity: clamp(now * 1.4), transform: `translateY(${(1 - now) * 20 * u}px)` }}>
        {copy.nowOn} <span style={{ direction: "ltr", unicodeBidi: "isolate" }}>Safari</span>
      </div>
      {/* the devices, with their names */}
      {row.map((d, i) => {
        const k = spr(t, a + 0.8 + i * 0.1, { stiffness: 230, damping: 17 });
        return (
          <React.Fragment key={d.kind}>
            <Device kind={d.kind} cx={d.cx} base={d.base} s={d.s} stroke={C.ink} screenBg={C.paperDeep} lineW={9} opacity={clamp(k * 1.5)} transform={`translateY(${(1 - k) * 30 * u}px)`} />
            <div style={{ position: "absolute", left: d.cx - 120 * u, width: 240 * u, top: d.base + 14 * u, textAlign: "center", fontFamily: DISPLAY, fontWeight: 500, fontSize: 40 * u, color: C.ink, opacity: clamp(k * 1.5), transform: `translateY(${(1 - k) * 16 * u}px)` }}>
              {copy.devices[i]}
            </div>
          </React.Fragment>
        );
      })}
      {/* free */}
      <div style={{ position: "absolute", left: 0, right: 0, top: O.free, display: "flex", justifyContent: "center", opacity: clamp(freeK * 1.5), transform: `scale(${0.7 + 0.3 * freeK})` }}>
        <div style={{ height: 88 * u, padding: `0 ${44 * u}px`, borderRadius: 44 * u, background: C.ink, color: C.paper, display: "flex", alignItems: "center", gap: 16 * u, direction: dir, fontFamily: DISPLAY, fontWeight: 600, fontSize: 46 * u }}>
          <Icon name="gift" size={40 * u} color={C.paper} stroke={2} />
          {copy.free}
        </div>
      </div>
      {/* the address, typed */}
      <div style={{ position: "absolute", left: 0, right: 0, top: O.url, display: "flex", justifyContent: "center", opacity: clamp(urlK * 1.5), transform: `translateY(${(1 - urlK) * 24 * u}px)` }}>
        <div
          style={{
            display: "flex", alignItems: "center", gap: 18 * u, height: 96 * u, minWidth: 820 * u, boxSizing: "border-box", padding: `0 ${36 * u}px`, borderRadius: 48 * u,
            background: C.white, boxShadow: "0 18px 40px -20px rgba(31,29,26,0.45), 0 2px 6px rgba(31,29,26,0.08)", direction: "ltr",
          }}
        >
          <Icon name="globe" size={36 * u} color={C.ink} stroke={2.2} />
          <span style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 44 * u, color: C.ink, whiteSpace: "nowrap" }}>
            {typed}
            <span style={{ display: "inline-block", width: 3 * u, height: 48 * u, marginInlineStart: 4 * u, verticalAlign: "-8%", background: C.ink, opacity: typedN >= Array.from(copy.url).length && Math.floor(t * 2.2) % 2 === 1 ? 0 : 1 }} />
          </span>
        </div>
      </div>
    </div>
  );
};
