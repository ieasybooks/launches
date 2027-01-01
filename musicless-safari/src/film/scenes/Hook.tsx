import React from "react";
import { DISPLAY } from "../../lib/fonts";
import { clamp, ease, lerp, ramp, spr, useStage } from "../../lib/motion";
import { C } from "../../theme";
import { useFilm } from "../context";
import { Lockup } from "../parts/Brand";
import { Device, rowOf, screenRect, type DeviceKind } from "../parts/Devices";
import { Land } from "../parts/Kinetic";
import { FlyingNote, Staff, streamNotes } from "../parts/Notes";
import { Player, playerButton } from "../parts/Player";
import { VoiceLine } from "../parts/VoiceLine";

/** Where each device's player sits on its screen (fractions of the screen), as on YouTube's own pages: on the phone,
 *  at the top; on the tablet, across; on the laptop, at the left with the list beside it. */
const PLAYER_ON: Record<DeviceKind, { x: number; y: number; w: number }> = {
  phone: { x: 0, y: 0.14, w: 1 },
  tablet: { x: 0.05, y: 0.08, w: 0.9 },
  laptop: { x: 0.04, y: 0.1, w: 0.62 },
};

/** The page around each small player: grey bars for the title and the list, drawn lightly. */
const PageBits: React.FC<{ kind: DeviceKind; w: number; h: number }> = ({ kind, w, h }) => {
  const p = PLAYER_ON[kind];
  const ph = p.w * w * (9 / 16);
  const below = p.y * h + ph;
  const bar = (x: number, y: number, bw: number, bh: number, o = 1) => (
    <div key={`${x}-${y}`} style={{ position: "absolute", left: x, top: y, width: bw, height: bh, borderRadius: bh / 2, background: "#2a2a2a", opacity: o }} />
  );
  const bits: React.ReactNode[] = [];
  const left = p.x * w;
  const pw = p.w * w;
  bits.push(bar(left + pw * 0.05, below + h * 0.04, pw * 0.7, h * 0.035));
  bits.push(bar(left + pw * 0.05, below + h * 0.1, pw * 0.45, h * 0.028, 0.7));
  if (kind === "phone") {
    for (let i = 0; i < 3; i++) {
      const y = below + h * (0.2 + i * 0.17);
      bits.push(<div key={`t${i}`} style={{ position: "absolute", left: w * 0.06, top: y, width: w * 0.88, height: h * 0.12, borderRadius: w * 0.04, background: "#1f1f1f" }} />);
    }
  }
  if (kind === "laptop") {
    const x = left + pw + w * 0.03;
    for (let i = 0; i < 5; i++) {
      const y = p.y * h + i * h * 0.15;
      bits.push(<div key={`l${i}`} style={{ position: "absolute", left: x, top: y, width: w * 0.13, height: h * 0.11, borderRadius: w * 0.01, background: "#1f1f1f" }} />);
      bits.push(bar(x + w * 0.145, y + h * 0.01, w * 0.14, h * 0.025, 0.8));
    }
  }
  return <>{bits}</>;
};

export const Hook: React.FC = () => {
  const { T, W: win, L, copy, lang, dir } = useFilm();
  const { t, W } = useStage();
  if (t > win.hook[1]) return null;
  const u = L.u;
  const D = L.devices;
  const row = rowOf(W, D.base, D.s, D.gap, L.rtl);

  // the iPad's player comes forward; the other devices and the title make way
  const fwd = ramp(t, T.forward, 0.9, ease.inOutSine);
  const settle = lerp(0.965, 1, ramp(t, 0, 0.7, ease.out));
  // each device lifts a little as it is named
  const bumpOf = (i: number) => Math.sin(Math.min(1, spr(t, T.devices[i] - 0.08, { stiffness: 260, damping: 13 })) * Math.PI) * 0.05;
  const tablet = row.find((d) => d.kind === "tablet")!;
  const tabletK = settle * (1 + bumpOf(1));
  const scr = screenRect("tablet", tablet.cx, tablet.base, tablet.s);
  const small = { x: scr.x + PLAYER_ON.tablet.x * scr.w, y: scr.y + PLAYER_ON.tablet.y * scr.h, w: PLAYER_ON.tablet.w * scr.w };
  const big = { w: L.player.w, x: (W - L.player.w) / 2, y: L.player.cy - (L.player.w * 9) / 16 / 2 };
  // before it comes forward, the player rides the tablet's settle (which scales about the tablet's foot)
  const from = { x: tablet.cx + (small.x - tablet.cx) * tabletK, y: tablet.base + (small.y - tablet.base) * tabletK, w: small.w * tabletK };
  const cur = { x: lerp(from.x, big.x, fwd), y: lerp(from.y, big.y, fwd), w: lerp(from.w, big.w, fwd) };
  const pScale = cur.w / big.w;

  // the note in the player is tapped on "music": every note snaps, from the button outwards
  const btn = playerButton(big.w);
  const origin = { x: cur.x + btn.x * pScale, y: cur.y + btn.y * pScale };
  const on = t > T.music - 0.04;
  const ripple = ramp(t, T.music - 0.12, 0.5, ease.out);
  const notes = [
    ...streamNotes(W, L.stage, L.staffGap, u, t, T.music, origin, 16, { min: 58, spread: 50 }),
    ...streamNotes(W, L.stage, L.staffGap, u, t, T.music, origin, 6, { lead: 4.1, min: 50, spread: 30, seed: 60 }),
  ];
  const part = ramp(t, T.music + 0.05, 0.75, ease.inOut);
  const staffFade = 1 - ramp(t, T.music + 0.55, 0.3);

  // the title, then what Musicless does
  const titleOut = ramp(t, T.forward - 0.05, 0.55, ease.inOut);
  const safariPulse = spr(t, T.safari - 0.06, { stiffness: 300, damping: 12 });
  const safariK = 1 + 0.045 * Math.sin(Math.min(1, safariPulse) * Math.PI) * (t < T.safari + 0.6 ? 1 : 0);
  const V = L.value;
  const isMusic = (w: string) => /^music$|^موسيقى$/.test(w);
  // "music" shrinks to "less" as its notes snap
  const less = ramp(t, T.music + 0.02, 0.45, ease.inOut);
  const rowAt = (r: number, i: number) => (r === 0 ? (i < 2 ? T.most - 0.04 + i * 0.09 : T.youtube - 0.06 + (i - 2) * 0.1) : T.voices - 0.3 + i * 0.16);

  return (
    <div style={{ position: "absolute", inset: 0, background: C.ink, overflow: "hidden" }}>
      {/* the staff, behind the devices */}
      <div style={{ position: "absolute", inset: 0, opacity: staffFade }}>
        <Staff y={L.stage} gap={L.staffGap} width={W} part={part} color={C.paper} opacity={0.14} thickness={2.4 * u} />
      </div>
      {/* the devices, each named as it is said */}
      {row.map((d, i) => {
        const named = T.devices[i];
        const bump = bumpOf(i);
        const away = d.kind === "tablet" ? fwd : clamp(fwd * 1.25);
        const label = spr(t, named - 0.08, { stiffness: 220, damping: 17 });
        return (
          <React.Fragment key={d.kind}>
            <Device
              kind={d.kind} cx={d.cx} base={d.base} s={d.s} stroke={C.paper} screenBg="#0f0f0f" lineW={5}
              opacity={1 - away} transform={`translateY(${away * 70 * u * (d.kind === "tablet" ? 0 : 1)}px) scale(${settle * (1 + bump)})`}
            >
              {(() => {
                const s = screenRect(d.kind, d.cx, d.base, d.s);
                return <PageBits kind={d.kind} w={s.w} h={s.h} />;
              })()}
              {d.kind !== "tablet" &&
                (() => {
                  const s = screenRect(d.kind, d.cx, d.base, d.s);
                  const p = PLAYER_ON[d.kind];
                  const pw = p.w * s.w;
                  return (
                    <div style={{ position: "absolute", left: p.x * s.w, top: p.y * s.h, width: big.w, transformOrigin: "0 0", transform: `scale(${pw / big.w})` }}>
                      <Player w={big.w} t={t + i * 40} on={false} controls={0} lang={lang} radius={d.kind === "phone" ? 0 : 20} />
                    </div>
                  );
                })()}
            </Device>
            <div
              style={{
                position: "absolute", left: d.cx - 150 * u, width: 300 * u, top: d.base + 22 * u, textAlign: "center", fontFamily: DISPLAY, fontWeight: 500, fontSize: D.label,
                color: C.paper, opacity: clamp(label * 1.5) * (1 - clamp(fwd * 1.6)), transform: `translateY(${(1 - label) * 18 * u}px)`,
              }}
            >
              {copy.devices[i]}
            </div>
          </React.Fragment>
        );
      })}
      {/* the iPad's player, coming forward */}
      <div style={{ position: "absolute", left: cur.x, top: cur.y, width: big.w, transformOrigin: "0 0", transform: `scale(${pScale})`, filter: fwd > 0 ? `drop-shadow(0 ${30 * fwd}px ${60 * fwd}px rgba(0,0,0,${0.5 * fwd}))` : undefined }}>
        <Player w={big.w} t={t} on={on} controls={ramp(t, T.forward + 0.45, 0.4)} lang={lang} radius={lerp(34, 20, fwd)} ripple={ripple} hover={life01(t, T.music - 0.35, T.music + 0.5)} />
      </div>
      {/* the voice that stays */}
      <VoiceLine t={t} y={L.stage} width={W} u={u} at={T.music + 0.35} color={C.paper} amp={40} />
      {notes.map((n) => (
        <FlyingNote key={n.seed} spec={n} t={t} color={C.paper} u={u} />
      ))}
      {/* the lockup, and "Now on Safari" */}
      <div style={{ position: "absolute", left: 0, right: 0, top: L.title.lockTop, display: "flex", justifyContent: "center" }}>
        <Lockup lang={lang} height={L.title.lockH} k={1} name={1} color={C.paper} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: L.title.nowTop, textAlign: "center", fontFamily: DISPLAY, fontWeight: 500, fontSize: L.title.now, color: C.paper, opacity: 0.72 * (1 - titleOut), transform: `translateY(${-titleOut * 40 * u}px)`, direction: dir }}>
        {copy.nowOn}
      </div>
      <div
        style={{
          position: "absolute", left: 0, right: 0, top: L.title.safariTop, textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: L.title.safari, lineHeight: 1.1,
          letterSpacing: "-0.035em", color: C.paper, opacity: 1 - titleOut, transform: `translateY(${-titleOut * 50 * u}px) scale(${safariK * (1 - 0.08 * titleOut)})`, direction: "ltr",
        }}
      >
        Safari
      </div>
      {/* what it does: "music" shrinks as its notes snap */}
      {t > T.most - 0.2 && (
        <div style={{ position: "absolute", left: 40 * u, right: 40 * u, top: V.top, fontFamily: DISPLAY, fontWeight: 600, fontSize: V.size, lineHeight: L.lh, letterSpacing: dir === "ltr" ? "-0.025em" : 0, color: C.paper, textAlign: "center", direction: dir }}>
          {copy.value.map((r, ri) => (
            <div key={ri}>
              {r.map((w, i) => (
                <React.Fragment key={i}>
                  {i > 0 && " "}
                  <Land at={rowAt(ri, i)} t={t}>
                    <span style={ri === 0 && isMusic(w) ? { fontSize: `${1 - 0.34 * less}em`, opacity: 1 - 0.4 * less } : undefined}>{w}</span>
                  </Land>
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const life01 = (t: number, a: number, b: number) => Math.min(ramp(t, a, 0.2), 1 - ramp(t, b, 0.3));
