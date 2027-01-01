import React from "react";
import { DISPLAY } from "../../lib/fonts";
import { ease, lerp, rand, ramp, spr, useStage } from "../../lib/motion";
import { C } from "../../theme";
import { useFilm } from "../context";
import { Land } from "../parts/Kinetic";
import { FlyingNote, type NoteSpec } from "../parts/Notes";
import { Player, playerButton } from "../parts/Player";
import { Rise } from "./Rise";

/** Paper rises with the player on it. "Want the original sound?": the camera moves in on Musicless's note in the
 *  player, its tooltip says "Restore original sound"; on "tap" it is tapped, the music comes back (notes rise out of
 *  the picture) and the tooltip says "Remove music"; after the line it is tapped again and every note snaps. */
export const Toggle: React.FC = () => {
  const { T, W: win, L, copy, lang, dir } = useFilm();
  const { t, W, H } = useStage();
  const [a, b] = win.toggle;
  if (t < a || t > b) return null;
  const u = L.u;
  const G = L.toggle;

  // the window the player zooms inside, below the words
  const view = { x: (W - G.w) / 2, y: G.viewY, w: G.w, h: G.viewH };
  const pw = G.w;
  const ph = (pw * 9) / 16;
  const p0 = { x: 0, y: (view.h - ph) / 2 }; // the player at rest, in the window
  const btn = playerButton(pw);
  const B = { x: p0.x + btn.x, y: p0.y + btn.y };
  // the player's bottom edge lands on the window's, so the picture fills it
  const F = { x: view.w / 2 + 40 * u, y: view.h - (ph - btn.y) * G.zoom + 4 * u };
  const zoom = ramp(t, T.original - 0.42, 0.85, ease.inOutSine);
  const s = lerp(1, G.zoom, zoom);
  const tx = lerp(B.x, F.x, zoom) - s * B.x;
  const ty = lerp(B.y, F.y, zoom) - s * B.y;

  // the taps: off on "tap", on again after the line
  const tap1 = T.tap + 0.06;
  const tap2 = T.retap;
  const on = t < tap1 || t >= tap2;
  const ripple = t >= tap2 ? ramp(t, tap2, 0.5, ease.out) : ramp(t, tap1, 0.5, ease.out);
  const hover = Math.min(ramp(t, T.original - 0.1, 0.2), 1 - ramp(t, tap2 + 0.9, 0.3));
  const tipText = t >= tap1 && t < tap2 ? copy.remove : copy.restore;
  // the tooltip re-lands each time its words change
  const tipAt = t >= tap2 ? tap2 + 0.08 : t >= tap1 ? tap1 + 0.08 : T.original - 0.05;
  const tipK = spr(t, tipAt, { stiffness: 260, damping: 18 }) * (1 - ramp(t, tap2 + 0.9, 0.3));

  // the music coming back: notes rise out of the picture after the first tap, and snap at the second
  const notes: NoteSpec[] = Array.from({ length: 9 }, (_, i) => {
    const born = tap1 + 0.1 + i * 0.06;
    const x = view.w * (0.08 + 0.84 * rand(i * 3.7 + 2));
    const y0 = view.h * (0.18 + 0.5 * rand(i * 6.1 + 1));
    const rise = Math.max(0, Math.min(t, tap2) - born) * (28 + 24 * rand(i)) * u;
    const snapAt = tap2 + Math.hypot(x - F.x, y0 - F.y) / (2600 * u);
    return { x, y: y0 - rise, size: (66 + 40 * rand(i * 2.3)) * u, rot: (rand(i * 5.1) - 0.5) * 30, seed: 100 + i, born, snapAt };
  });

  // the words: the question as it is asked, then "Tap the note." on "tap"
  const q = copy.toggle;
  const qAt = (r: number, i: number) => (r === 0 ? lerp(T.paper + 0.75, T.original, i / Math.max(1, q[0].length - 1)) : T.tap - 0.05 + i * 0.1);
  const out = ramp(t, T.devicesIn - 0.05, 0.5, ease.inOut);
  return (
    <Rise t={t} at={T.paper} color={C.paper} H={H} u={u}>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - out, transform: `translateY(${-out * 60 * u}px)` }}>
        <div style={{ position: "absolute", left: 40 * u, right: 40 * u, top: G.top, fontFamily: DISPLAY, fontWeight: 600, fontSize: G.size, lineHeight: L.lh, letterSpacing: dir === "ltr" ? "-0.025em" : 0, color: C.ink, textAlign: "center", direction: dir }}>
          {q.map((r, ri) => (
            <div key={ri} style={{ color: ri === 1 ? C.ink : C.muted }}>
              {r.map((w, i) => (
                <React.Fragment key={i}>
                  {i > 0 && " "}
                  <Land at={qAt(ri, i)} t={t}>{w}</Land>
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: view.x, top: view.y, width: view.w, height: view.h, overflow: "hidden", borderRadius: lerp(0, 36, zoom) * u }}>
          <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${s})`, filter: "drop-shadow(0 30px 50px rgba(31,29,26,0.35))" }}>
            <div style={{ position: "absolute", left: p0.x, top: p0.y }}>
              <Player w={pw} t={t} on={on} lang={lang} radius={18} hover={hover} ripple={t > tap1 - 0.01 ? ripple : 0} tip={{ text: tipText, k: tipK }} />
            </div>
          </div>
          {notes.map((n) => (
            <FlyingNote key={n.seed} spec={n} t={t} color={C.paper} u={u} />
          ))}
        </div>
      </div>
    </Rise>
  );
};
