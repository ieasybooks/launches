import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import speakers from "../../data/speakers.json";
import { DISPLAY, LATIN, UI } from "../../lib/fonts";
import { clamp, ease, lerp, rand, ramp, useStage } from "../../lib/motion";
import { C } from "../../theme";
import { useMain } from "../context";

// From one sheikh to all of them: the camera pulls back from Sheikh Al-Badr's portrait to the wall of every speaker
// on Faqieh (real portraits from the API), then the numbers land on their words.
const CENTRE_ID = 20; // Abdul Razzaq Al-Badr, whose lesson the search found

type Cell = { x: number; y: number; dist: number; speaker: (typeof speakers)[number] };

const layout = (W: number, H: number, pitch: number): Cell[] => {
  const cols = Math.ceil(W / pitch) + 3;
  const rows = Math.ceil(H / (pitch * 0.88)) + 3;
  const cells: Omit<Cell, "speaker">[] = [];
  for (let r = -Math.floor(rows / 2); r <= Math.floor(rows / 2); r++) {
    for (let c = -Math.floor(cols / 2); c <= Math.floor(cols / 2); c++) {
      const x = W / 2 + (c + (Math.abs(r) % 2 ? 0.5 : 0)) * pitch;
      const y = H / 2 + r * pitch * 0.88;
      cells.push({ x, y, dist: Math.hypot(x - W / 2, y - H / 2) });
    }
  }
  cells.sort((a, b) => a.dist - b.dist);
  const centre = speakers.find((s) => s.id === CENTRE_ID)!;
  const rest = speakers.filter((s) => s.id !== CENTRE_ID);
  return cells.map((cell, i) => ({ ...cell, speaker: i === 0 ? centre : rest[(i - 1) % rest.length] }));
};

const Stat: React.FC<{ k: number; value: string; label: string; u: number; display?: boolean }> = ({ k, value, label, u, display }) => (
  <div style={{ flex: 1, textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * 30 * u}px)` }}>
    <div style={{ fontFamily: display ? DISPLAY : LATIN, fontWeight: 700, fontSize: (display ? 78 : 92) * u, lineHeight: 1.15, color: C.primary, whiteSpace: "nowrap" }}>
      {display ? value : <bdi dir="ltr">{value}</bdi>}
    </div>
    <div style={{ fontFamily: UI, fontSize: 32 * u, color: C.sub, marginTop: 6 * u }}>{label}</div>
  </div>
);

export const Wall: React.FC = () => {
  const { t } = useStage();
  const { T, W: win, L, text, lang } = useMain();
  if (t < win.wall[0] || t > win.wall[1]) return null;
  const { W, H, u, rtl } = L;
  const pitch = 136 * u;
  const D = 112 * u;
  const cells = layout(W, H, pitch);
  const maxDist = Math.hypot(W, H) / 2;
  const open = ramp(t, T.sheikhEnd + 0.05, T.scale + 0.6 - T.sheikhEnd, ease.inOut);
  const zoom = lerp(4.2, 1, open) * lerp(1, 0.94, ramp(t, T.scale + 0.6, 7, ease.linear));
  const appear = ramp(t, T.sheikhEnd - 0.1, 0.35);
  const out = ramp(t, win.wall[1] - 0.35, 0.35);
  const count = (to: number, at: number) => Math.round(to * ease.out(ramp(t, at, 0.8, ease.linear)));
  const k1 = ramp(t, T.speakers - 0.1, 0.4, ease.outQuint);
  const k2 = ramp(t, T.million - 0.1, 0.4, ease.outQuint);
  const k3 = ramp(t, T.hours - 0.1, 0.4, ease.outQuint);
  const stats =
    lang === "ar"
      ? [
          { k: k1, value: `+${count(200, T.speakers)}`, label: "متحدث" },
          { k: k2, value: "قرابة مليون", label: "مادة", display: true },
          { k: k3, value: `+${count(100, T.hours)}`, label: "ألف ساعة مفرّغة" },
        ]
      : [
          { k: k1, value: `${count(200, T.speakers)}+`, label: "speakers" },
          { k: k2, value: "~1M", label: "media" },
          { k: k3, value: `${count(100, T.hours)}K+`, label: "transcribed hours" },
        ];
  const veil = text ? ramp(t, T.speakers - 0.25, 0.5) : 0;
  return (
    <AbsoluteFill style={{ background: C.paper, opacity: appear * (1 - out) }}>
      <AbsoluteFill style={{ transformOrigin: "50% 50%", transform: `scale(${zoom})` }}>
        {cells.map((c, i) => {
          const show = i === 0 ? 1 : ramp(t, T.sheikhEnd + 0.1 + (c.dist / maxDist) * 1.1 + rand(i) * 0.15, 0.35, ease.out);
          if (show <= 0) return null;
          return (
            <div
              key={i}
              style={{
                position: "absolute", left: c.x - D / 2, top: c.y - D / 2, width: D, height: D, borderRadius: "50%", overflow: "hidden",
                opacity: show, transform: `scale(${lerp(0.6, 1, show)})`, boxShadow: `0 ${6 * u}px ${16 * u}px rgba(7,30,27,0.18)`,
                border: `${3 * u}px solid ${i === 0 ? C.accent : C.white}`, background: C.muted,
              }}
            >
              <Img src={staticFile(`images/speakers/${c.speaker.id}.webp`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          );
        })}
      </AbsoluteFill>
      {/* the first sheikh's name, while the camera is still close */}
      <div dir="rtl" style={{ position: "absolute", left: 0, right: 0, top: H / 2 + 260 * u, textAlign: "center", fontFamily: UI, fontWeight: 600, fontSize: 40 * u, color: C.ink, opacity: appear * (1 - ramp(t, T.sheikhEnd + 0.3, 0.4)) }}>
        عبدالرزاق البدر
      </div>
      {text && (
        <>
          <AbsoluteFill style={{ background: `rgba(246,249,248,${0.55 * veil})` }} />
          <div
            dir={rtl ? "rtl" : "ltr"}
            style={{
              position: "absolute", left: W * 0.07, right: W * 0.07, top: H / 2, transform: `translateY(-50%) scale(${lerp(0.96, 1, veil)})`, opacity: veil,
              display: "flex", flexDirection: L.P ? "column" : "row", gap: (L.P ? 50 : 20) * u, padding: `${(L.P ? 60 : 44) * u}px ${30 * u}px`,
              background: "rgba(255,255,255,0.94)", borderRadius: 40 * u, boxShadow: `0 ${30 * u}px ${80 * u}px rgba(7,30,27,0.18)`,
            }}
          >
            {stats.map((s, i) => (
              <Stat key={i} {...s} u={u} />
            ))}
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};
