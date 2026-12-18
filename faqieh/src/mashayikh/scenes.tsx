import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { DISPLAY, LATIN, UI } from "../lib/fonts";
import { clamp, ease, lerp, rand, ramp, soft, useStage } from "../lib/motion";
import { fakeComments } from "../parts/comments";
import { clean, SpokenWords } from "../parts/Kinetic";
import type { Drive } from "../parts/LivePage";
import { Logo } from "../parts/Logo";
import { domBox, PagePlane } from "../parts/Panel";
import { AndroidScreen, BrowserWindow, IPhoneScreen } from "../parts/screens";
import { C } from "../theme";
import { useFilm } from "../v2/context";
import { CELLS, D } from "../v2/scenes/Finale";
import { follow } from "../v2/scenes/Study";
import { Obj, path, type Pose, World } from "../v2/world";
import type { Mashayikh } from "./plan";
import type { Rect } from "./spec";
import { LessonVideo } from "./Study";

// The مشايخ film's own scenes: the greeting and the numbers on the wall of speakers; the lesson on the web, an iPhone
// and an Android phone, then the Android phone alone (listening with the screen off, قص الصوت and the share sheet);
// the ask. 9:16.

const F = 1800;
const look = (at: { x: number; y: number; z: number }, s: number, extra: Partial<Pose> = {}): Partial<Pose> => ({ x: at.x, y: at.y, z: at.z, s, focus: at.z, rx: 0, ry: 0, rz: 0, ...extra });

/** A line's words at the top of the frame, as the study window shows them. */
const Heading: React.FC<{ id: string; k: number; size?: number }> = ({ id, k, size = 70 }) => {
  const { t } = useStage();
  const { W, u, tl } = useFilm();
  if (k <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: W * 0.07, right: W * 0.07, top: 140 * u, textAlign: "center", fontFamily: DISPLAY, fontSize: size * u, color: C.ink, opacity: k, lineHeight: 1.32 }}>
      <SpokenWords words={tl.words(id)} t={t} rtl />
    </div>
  );
};
// ── «أصحاب الفضيلة»: the wall of speakers, the greeting, the numbers ───────────────────────────────────────────
export const GreetingWall: React.FC<{ m: Mashayikh }> = ({ m }) => {
  const { t } = useStage();
  const { W, H, u, tl } = useFilm();
  const { from, to, greeting, numbers, counts } = m.wall;
  const [atSpeakers, million] = counts;
  if (t > to + 0.2) return null;
  if (m.spec.speaker) return <PortraitWall m={m} />;
  const cam = path([
    { t: from, pose: look({ x: 0, y: 0, z: 0 }, 1.12) },
    { t: numbers + 1.5, pose: look({ x: -20, y: 18, z: 0 }, 0.8, { ry: 1.5, rx: 1.5 }) },
    { t: to + 0.2, pose: look({ x: -46, y: 26, z: 0 }, 0.75, { ry: 2.5, rx: 2 }) },
  ])(t);
  const out = ramp(t, to - 0.6, 0.6);
  // the band: the greeting, then the two numbers in its place
  const band = ramp(t, greeting - 0.45, 0.5);
  const swap = ramp(t, numbers - 0.35, 0.45);
  const words = tl.words("open");
  const count = (n: number, at: number) => Math.round(n * ease.out(ramp(t, at, 0.8, ease.linear)));
  const k1 = ramp(t, atSpeakers - 0.1, 0.45, ease.outQuint);
  const k2 = ramp(t, million - 0.1, 0.45, ease.outQuint);
  const stats = [
    { k: k1, value: `+${count(200, atSpeakers)}`, label: "متحدث", ltr: true },
    { k: k2, value: "قرابة مليون", label: "مادة", ltr: false },
  ];
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <World cam={cam} W={W} H={H} f={F}>
        {CELLS.map((c, i) => {
          const show = ramp(t, from + 0.15 + (c.dist / 2400) * 1.6 + rand(i) * 0.15, 0.45, ease.out);
          if (show <= 0) return null;
          if (Math.abs(c.x - cam.x) * cam.s > W / 2 + D * cam.s + 260 || Math.abs(c.y - cam.y) * cam.s > H / 2 + D * cam.s + 200) return null;
          return (
            <Obj key={i} x={c.x} y={c.y} z={0} w={D} h={D} s={lerp(0.7, 1, show)} opacity={show} flat>
              <div style={{ width: D, height: D, borderRadius: "50%", overflow: "hidden", border: "4px solid #fff", boxShadow: "0 10px 26px rgba(20,60,50,0.2)", background: C.muted, boxSizing: "border-box" }}>
                <Img src={staticFile(`images/speakers/${c.speaker.id}.webp`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            </Obj>
          );
        })}
      </World>
      <div
        dir="rtl"
        style={{
          position: "absolute", left: 0, right: 0, top: H / 2, transform: `translateY(-50%) scaleY(${lerp(0.6, 1, band)})`, opacity: band,
          padding: `${70 * u}px ${60 * u}px`, background: "rgba(246,249,248,0.94)", boxShadow: `0 ${20 * u}px ${60 * u}px rgba(20,60,50,0.14)`,
          display: "grid", placeItems: "center",
        }}
      >
        {/* the greeting and the numbers share the band's one cell, crossing over */}
        <div style={{ gridArea: "1 / 1", textAlign: "center", fontFamily: DISPLAY, opacity: 1 - swap, lineHeight: 1.35 }}>
          <div style={{ fontSize: 112 * u, color: C.primary }}>
            <SpokenWords words={words.slice(0, 2).map((w) => ({ ...w, word: clean(w.word) }))} t={t} rtl dur={0.5} />
          </div>
          <div style={{ fontSize: 60 * u, color: C.ink, marginTop: 14 * u }}>
            <SpokenWords words={words.slice(2)} t={t} rtl />
          </div>
        </div>
        <div style={{ gridArea: "1 / 1", display: "flex", flexDirection: "column", alignItems: "center", gap: 40 * u, opacity: swap }}>
          {stats.map((s, i) => (
            <div key={i} style={{ textAlign: "center", minWidth: 360 * u, opacity: soft(s.k), transform: `translateY(${(1 - s.k) * 26 * u}px)` }}>
              <div style={{ height: 115 * u, fontFamily: s.ltr ? LATIN : DISPLAY, fontWeight: 700, fontSize: (s.ltr ? 100 : 84) * u, lineHeight: 1.15, color: C.primary, whiteSpace: "nowrap" }}>
                {s.ltr ? <bdi dir="ltr">{s.value}</bdi> : s.value}
              </div>
              <div style={{ fontFamily: UI, fontSize: 32 * u, color: C.sub, marginTop: 4 * u }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── A personal film's opening: «فضيلةَ الشيخ …، السلامُ عليكم…» over the same wall of speakers, his own portrait in
//    front of it and his name under it; then his own numbers on Faqieh in the greeting's place ──────────────────────
/** The speaker dealt to a far-off cell (97 on in the wall's order), not him: fills one of his own circles. */
const standIn = (i: number, not: number) => {
  for (let k = 97; ; k++) {
    const s = CELLS[(i + k) % CELLS.length].speaker;
    if (s.id !== not) return s;
  }
};

const PortraitWall: React.FC<{ m: Mashayikh }> = ({ m }) => {
  const { t } = useStage();
  const { W, H, u, tl } = useFilm();
  const speaker = m.spec.speaker!;
  const { from, to, greeting, numbers, counts } = m.wall;
  const cam = path([
    { t: from, pose: look({ x: 0, y: 0, z: 0 }, 1.12) },
    { t: numbers + 1.5, pose: look({ x: -20, y: 18, z: 0 }, 0.8, { ry: 1.5, rx: 1.5 }) },
    { t: to + 0.2, pose: look({ x: -46, y: 26, z: 0 }, 0.75, { ry: 2.5, rx: 2 }) },
  ])(t);
  const out = ramp(t, to - 0.6, 0.6);
  // the portrait settles in first, then the band under it: the greeting, then the numbers in its place
  const face = ramp(t, from + 0.25, 1.1, ease.outQuint);
  const band = ramp(t, greeting - 0.45, 0.5);
  const swap = ramp(t, numbers - 0.35, 0.45);
  const words = tl.words("open");
  // his name as it is said: the words after the two-word address («فضيلةَ الشيخ», «حضرةَ الأستاذ») up to the comma
  // («عبدِ الله العُجَيري،» is three)
  const nameEnd = words.findIndex((w, i) => i >= 2 && /[،,]$/.test(w.word));
  const nameLen = nameEnd >= 2 ? nameEnd - 1 : speaker.name.split(" ").length;
  const D_FACE = 420 * u;
  const faceY = H * 0.31;
  const bandTop = faceY + D_FACE / 2 + 64 * u;
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <World cam={cam} W={W} H={H} f={F}>
        {CELLS.map((c, i) => {
          const show = ramp(t, from + 0.15 + (c.dist / 2400) * 1.6 + rand(i) * 0.15, 0.45, ease.out);
          if (show <= 0) return null;
          if (Math.abs(c.x - cam.x) * cam.s > W / 2 + D * cam.s + 260 || Math.abs(c.y - cam.y) * cam.s > H / 2 + D * cam.s + 200) return null;
          // his own circles (each speaker is dealt about three) hold someone else's face: his would repeat beside his
          // portrait, and an emptied circle shows as a hole in the wall
          const who = c.speaker.id === speaker.id ? standIn(i, speaker.id) : c.speaker;
          return (
            <Obj key={i} x={c.x} y={c.y} z={0} w={D} h={D} s={lerp(0.7, 1, show)} opacity={show} flat>
              <div style={{ width: D, height: D, borderRadius: "50%", overflow: "hidden", border: "4px solid #fff", boxShadow: "0 10px 26px rgba(20,60,50,0.2)", background: C.muted, boxSizing: "border-box" }}>
                <Img src={staticFile(`images/speakers/${who.id}.webp`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            </Obj>
          );
        })}
      </World>
      {/* the wall stays, quieter, behind him */}
      <div style={{ position: "absolute", inset: 0, background: "rgba(246,249,248,0.5)", opacity: face }} />
      <div
        style={{
          position: "absolute", left: W / 2 - D_FACE / 2, top: faceY - D_FACE / 2, width: D_FACE, height: D_FACE, borderRadius: "50%", overflow: "hidden",
          border: `${9 * u}px solid #fff`, boxSizing: "border-box", background: C.muted, opacity: soft(face),
          transform: `translateY(${(1 - face) * 36 * u}px) scale(${lerp(0.9, 1, face) * lerp(1, 1.03, ramp(t, from, to - from, ease.linear))})`,
          boxShadow: `0 0 0 ${2 * u}px rgba(50,185,180,0.35), 0 ${28 * u}px ${70 * u}px rgba(20,60,50,0.28)`,
        }}
      >
        <Img src={staticFile(speaker.image)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
      <div
        dir="rtl"
        style={{
          position: "absolute", left: 0, right: 0, top: bandTop, transform: `scaleY(${lerp(0.6, 1, band)})`, transformOrigin: "top", opacity: band,
          padding: `${54 * u}px ${60 * u}px`, background: "rgba(246,249,248,0.94)", boxShadow: `0 ${20 * u}px ${60 * u}px rgba(20,60,50,0.14)`,
          display: "grid", placeItems: "center",
        }}
      >
        <div style={{ gridArea: "1 / 1", textAlign: "center", fontFamily: DISPLAY, opacity: 1 - swap, lineHeight: 1.35 }}>
          <div style={{ fontSize: 54 * u, color: C.ink }}>
            <SpokenWords words={words.slice(0, 2)} t={t} rtl />
          </div>
          <div style={{ fontSize: 104 * u, color: C.primary, lineHeight: 1.25 }}>
            <SpokenWords words={words.slice(2, 2 + nameLen).map((w) => ({ ...w, word: clean(w.word) }))} t={t} rtl dur={0.5} />
          </div>
          <div style={{ fontSize: 54 * u, color: C.ink, marginTop: 10 * u }}>
            <SpokenWords words={words.slice(2 + nameLen)} t={t} rtl />
          </div>
        </div>
        <div style={{ gridArea: "1 / 1", display: "flex", flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 90 * u, opacity: swap }}>
          {speaker.numbers.map((n, i) => {
            const k = ramp(t, counts[i] - 0.1, 0.45, ease.outQuint);
            const target = Number(n.value.replace(/\D/g, ""));
            const shown = Math.round(target * ease.out(ramp(t, counts[i], 0.55, ease.linear)));
            return (
              <div key={i} style={{ textAlign: "center", minWidth: 320 * u, opacity: soft(k), transform: `translateY(${(1 - k) * 26 * u}px)` }}>
                <div style={{ height: 115 * u, fontFamily: LATIN, fontWeight: 700, fontSize: 100 * u, lineHeight: 1.15, color: C.primary, whiteSpace: "nowrap" }}>
                  <bdi dir="ltr">{n.value.startsWith("+") ? "+" : ""}{shown.toLocaleString("en-US")}</bdi>
                </div>
                <div style={{ fontFamily: UI, fontSize: 34 * u, color: C.sub, marginTop: 4 * u }}>{n.label}</div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── «وهذه صفحتُكم فيه…»: his page on Faqieh in a browser, its address under it ───────────────────────────────────
export const PageM: React.FC<{ m: Mashayikh }> = ({ m }) => {
  const { t } = useStage();
  const { W, H, u, text } = useFilm();
  const page = m.page;
  const speaker = m.spec.speaker;
  if (!page || !speaker || t < page.from || t > page.to + 0.45) return null;
  const k = ramp(t, page.from, 0.7, ease.outQuint);
  const out = ramp(t, page.to - 0.1, 0.45);
  const url = `faqieh.com/ar/speakers/${speaker.id}`;
  const bw = 1000 * u;
  const viewH = 1400; // capture/pages.mjs: m<id>-speaker
  const bh = (46 * bw) / 1500 + (bw * viewH) / 1440;
  const top = 430 * u;
  const drift = lerp(1, 1.025, ramp(t, page.from, page.to - page.from + 0.45, ease.linear));
  return (
    <AbsoluteFill style={{ opacity: soft(k) * (1 - out) }}>
      <div style={{ position: "absolute", left: W / 2 - bw / 2, top, transform: `translateY(${(1 - k) * 80 * u}px) scale(${drift})`, transformOrigin: "50% 0" }}>
        <BrowserWindow w={bw} url={url} viewH={viewH}>
          <PagePlane id={`${m.spec.prefix}speaker`} width={bw} drive={({ doc }) => fakeComments(doc)} />
        </BrowserWindow>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: top + bh + 64 * u, textAlign: "center", opacity: ramp(t, page.from + 0.35, 0.5) }}>
        <bdi dir="ltr" style={{ fontFamily: LATIN, fontWeight: 600, fontSize: 50 * u, color: C.primary, padding: `${14 * u}px ${30 * u}px`, borderRadius: 18 * u, background: "rgba(50,185,180,0.12)" }}>
          {url}
        </bdi>
      </div>
      {text && <Heading id="page" k={ramp(t, page.from + 0.1, 0.35) * (1 - out)} size={66} />}
    </AbsoluteFill>
  );
};

// ── «على الويب أو آيفون أو أندرويد.» The lesson, at the same minute and still playing, on the three; then the Android
//    phone alone: «ويستمع في طريقه، ولو أغلق شاشةَ هاتفه.» «صوتيات» tapped, the screen off, the lock screen still playing
//    it; «وإذا مرّت به فائدة، قصّها بصوتكم وأرسلها إلى غيره.» unlocked on قص الصوت (his answer, 3:59 to 4:08, set),
//    «تنزيل الاختيار» tapped, the share sheet. Real captures (capture/android/capture.py capture_m, capture/ios), the
//    lesson studying on each (its transcript under the player), the iPhone on its video («فيديو»);
//    the video is the lesson's own, laid into each player.
const BW = 1280; // the browser's width (world px)
const BAR = 46 * (BW / 1500);
const BH = BAR + (BW * 900) / 1440;
const PW = 440; // the phones' screens' width
const LAY = { web: { x: 0, y: -480 }, phone: { x: 262, y: 547 }, s: 0.79, y: 37, label: 38 }; // as the main film's 9:16 devices
/** A phone capture: its file and size (px), its player, its «صوتيات | يوتيوب» switch (kept over the video). */
type Shot = { src: string; px: [number, number]; player: Rect; pill: Rect };
// the phones' layouts, the same on every lesson's page; the captures are the film's own (spec.shots)
const IOS_LAYOUT: Omit<Shot, "src"> = { px: [1206, 2622], player: { x: 0, y: 348, w: 1206, h: 678 }, pill: { x: 833, y: 383, w: 338, h: 91 } }; // «صوتيات | فيديو»
const AND_LAYOUT: Omit<Shot, "src"> = { px: [1080, 2400], player: { x: 0, y: 210, w: 1080, h: 608 }, pill: { x: 731, y: 243, w: 338, h: 75 } };
const ANDROID = {
  audioTab: { x: 968, y: 280 }, // «صوتيات» (android-m-rects.json: audioTab, at 2.625 px per CSS px below the 210 px app bar)
  download: { x: 540, y: 2064 }, // «تنزيل الاختيار» (clipDownload), at the screen's foot since 2026-12
  sheetTop: 1391, // where the share sheet begins in android-m-share
};
const AH = PW * (AND_LAYOUT.px[1] / AND_LAYOUT.px[0]);
const IH = PW * (IOS_LAYOUT.px[1] / IOS_LAYOUT.px[0]);

/** A capture filling the phone's screen, or the part of it in `crop` (px), placed where it is. */
const Shot: React.FC<{ src: string; px: [number, number]; crop?: Rect; radius?: number; style?: React.CSSProperties }> = ({ src, px, crop, radius, style }) => {
  const k = PW / px[0];
  const c = crop ?? { x: 0, y: 0, w: px[0], h: px[1] };
  return (
    <div style={{ position: "absolute", left: c.x * k, top: c.y * k, width: c.w * k, height: c.h * k, overflow: "hidden", borderRadius: radius === undefined ? 0 : radius * k, ...style }}>
      <Img src={staticFile(src)} style={{ position: "absolute", left: -c.x * k, top: -c.y * k, width: px[0] * k, height: px[1] * k, maxWidth: "none" }} />
    </div>
  );
};

/** The lesson playing in a phone capture's player, its source switch over it as the app draws it. */
const PlayingPhone: React.FC<{ shot: Shot; m: Mashayikh; t: number }> = ({ shot, m, t }) => {
  const k = PW / shot.px[0];
  return (
    <>
      <Shot src={shot.src} px={shot.px} />
      <div style={{ position: "absolute", left: shot.player.x * k, top: shot.player.y * k, width: shot.player.w * k, height: shot.player.h * k, overflow: "hidden", background: "#000" }}>
        <LessonVideo lesson={m.spec.lesson} clock={m.clock} runs={[m.lesson.C.back]} t={t} />
      </div>
      <Shot src={shot.src} px={shot.px} crop={shot.pill} radius={shot.pill.h / 2} />
    </>
  );
};

/** A touch on the phone's screen, as Android's "show taps" draws it. */
const Touch: React.FC<{ at: { x: number; y: number }; t: number; when: number }> = ({ at, t, when }) => {
  const k = PW / AND_LAYOUT.px[0];
  const p = (t - when + 0.12) / 0.55;
  if (p <= 0 || p >= 1) return null;
  const r = 46 * k;
  const o = p < 0.22 ? p / 0.22 : 1 - (p - 0.22) / 0.78;
  return (
    <div
      style={{
        position: "absolute", left: at.x * k - r, top: at.y * k - r, width: 2 * r, height: 2 * r, borderRadius: "50%",
        background: "rgba(255,255,255,0.55)", boxShadow: `0 0 0 ${1.5 * k}px rgba(0,0,0,0.18)`, opacity: 0.9 * o, transform: `scale(${lerp(0.7, 1.08, ease.out(clamp(p * 1.4)))})`,
      }}
    />
  );
};

export const PhoneM: React.FC<{ m: Mashayikh }> = ({ m }) => {
  const { t } = useStage();
  const { W, H, u, text } = useFilm();
  const P = m.phone;
  if (t < P.from || t > P.to + 0.45) return null;
  const shots = m.spec.shots;
  const IOS: Shot = { ...IOS_LAYOUT, src: shots.ios };
  const AND: Shot = { ...AND_LAYOUT, src: shots.media };
  const PLAYER = domBox(`${m.spec.prefix}devices`, "player");
  const solo =ease.inOut(ramp(t, P.solo, 1.25, ease.linear)); // the browser and the iPhone leave, the Android phone comes forward
  // the Android phone's screen centred at world y ≈ phone.y − 60 (its label below it); seen at 1.45, its top ~430 px down
  const phoneAt = { x: -LAY.phone.x, y: LAY.phone.y, z: 140 };
  const close = (s: number, dy = 0) => look({ x: phoneAt.x, y: phoneAt.y - 60 - (1139 - H / 2) / s + dy, z: phoneAt.z }, s);
  const cam = path([
    { t: P.from, pose: look({ x: 0, y: LAY.y + 20, z: 0 }, LAY.s * 1.05, { ry: -5, rx: 2 }) },
    { t: P.solo, pose: look({ x: 0, y: LAY.y + 4, z: 0 }, LAY.s * 1.01, { ry: 1.4, rx: 1.6 }) },
    // then still: a phone capture under a slow creep of the zoom crawls from pixel to pixel (qa_motion: stutter)
    { t: P.solo + 1.45, pose: close(1.46) },
  ])(t);
  const kWeb = ramp(t, Math.min(P.web - 0.4, P.from + 0.3), 0.8, ease.outQuint);
  const kIos = ramp(t, P.iphone - 0.3, 0.65, ease.outQuint);
  const kAnd = ramp(t, P.android - 0.3, 0.65, ease.outQuint);
  const appear = ramp(t, P.from, 0.4);
  const out = ramp(t, P.to - 0.1, 0.45);
  const away = ramp(t, P.solo, 0.7); // the browser and the iPhone
  const label = (s: string, k: number, w: number) =>
    text ? <div style={{ width: w, marginTop: 26, textAlign: "center", fontFamily: UI, fontWeight: 600, fontSize: LAY.label, color: C.primary, opacity: soft(k) * (1 - away) }}>{s}</div> : null;
  const kp = PW / AND.px[0];

  // the phone's screen through the listening and the clip
  const playing = ramp(t, P.audio + 0.1, 0.25);
  const dark = ramp(t, P.off, 0.15);
  const lock = ramp(t, P.lock - 0.2, 0.35);
  const unlock = ramp(t, P.clip - 0.1, 0.45);
  const sheetIn = ramp(t, P.sheet, 0.3);
  const sheetUp = ease.outQuint(ramp(t, P.sheet, 0.5, ease.linear));
  const devicesDrive: Drive = ({ doc, q }) => {
    fakeComments(doc);
    follow(q("segments"), m.clock(t));
  };

  return (
    <AbsoluteFill style={{ opacity: appear * (1 - out) }}>
      <World cam={cam} W={W} H={H} f={F}>
        {away < 0.999 && (
          <Obj x={LAY.web.x} y={lerp(LAY.web.y + 120, LAY.web.y, kWeb) - 60 * away} z={-160} w={BW} h={BH + 70} opacity={soft(kWeb) * (1 - away)} flat>
            <BrowserWindow w={BW} url={`faqieh.com/ar/media/${m.spec.lesson.id}`}>
              <PagePlane id={`${m.spec.prefix}devices`} width={BW} drive={devicesDrive}>
                <div style={{ position: "absolute", left: (PLAYER.x * BW) / 1440, top: (PLAYER.y * BW) / 1440, width: (PLAYER.w * BW) / 1440, height: (PLAYER.h * BW) / 1440, borderRadius: (12 * BW) / 1440, overflow: "hidden", background: "#000" }}>
                  <LessonVideo lesson={m.spec.lesson} clock={m.clock} runs={[m.lesson.C.back]} t={t} />
                </div>
              </PagePlane>
            </BrowserWindow>
            {label("الويب", kWeb, BW)}
          </Obj>
        )}
        {away < 0.999 && (
          <Obj x={LAY.phone.x + 140 * away} y={lerp(LAY.phone.y + 130, LAY.phone.y, kIos)} z={140} ry={-10} w={PW * 1.09} h={IH * 1.09 + 70} opacity={soft(kIos) * (1 - away)} flat>
            <IPhoneScreen w={PW}>
              <PlayingPhone shot={IOS} m={m} t={t} />
            </IPhoneScreen>
            {label("آيفون", kIos, PW * 1.09)}
          </Obj>
        )}
        <Obj x={phoneAt.x} y={lerp(phoneAt.y + 130, phoneAt.y, kAnd)} z={phoneAt.z} ry={10 * (1 - solo)} w={PW * 1.09} h={AH * 1.09 + 70} opacity={soft(kAnd)} flat>
          <AndroidScreen w={PW} h={AH}>
            {t < P.lock + 0.2 && <PlayingPhone shot={AND} m={m} t={t} />}
            {playing > 0.001 && t < P.lock + 0.2 && <Shot src={shots.playing} px={AND.px} style={{ opacity: playing }} />}
            {t >= P.clip - 0.1 && <Shot src={shots.clip} px={AND.px} />}
            {dark * (1 - unlock) > 0.001 && <div style={{ position: "absolute", inset: 0, background: "#000", opacity: dark * (1 - unlock) }} />}
            {lock * (1 - unlock) > 0.001 && <Shot src={shots.lock} px={AND.px} style={{ opacity: lock * (1 - unlock), transform: `translateY(${-unlock * 0.12 * AH}px)` }} />}
            {sheetIn > 0.001 && (
              <>
                {/* the system's scrim: android-m-share above its sheet is android-m-clip × 0.30 (measured), black at 70% */}
                <div style={{ position: "absolute", inset: 0, background: "#000", opacity: 0.7 * sheetIn }} />
                <Shot src={shots.share} px={AND.px} crop={{ x: 0, y: ANDROID.sheetTop, w: AND.px[0], h: AND.px[1] - ANDROID.sheetTop }} style={{ transform: `translateY(${(1 - sheetUp) * (AND.px[1] - ANDROID.sheetTop) * kp}px)` }} />
              </>
            )}
            <Touch at={ANDROID.audioTab} t={t} when={P.audio} />
            <Touch at={ANDROID.download} t={t} when={P.download} />
          </AndroidScreen>
          {label("أندرويد", kAnd, PW * 1.09)}
        </Obj>
      </World>
      <Heading id="listen" k={ramp(t, m.tl.S("listen") - 0.15, 0.3) * (1 - ramp(t, m.tl.S("share") - 0.45, 0.3))} size={66} />
      <Heading id="share" k={ramp(t, m.tl.S("share") - 0.15, 0.3) * (1 - out)} size={64} />
    </AbsoluteFill>
  );
};

// ── «ويسعدنا أن تدلّوا طلابكم ومتابعيكم على فقيه»: the mark, the words under it ─────────────────────────────────────
export const AskM: React.FC<{ m: Mashayikh }> = ({ m }) => {
  const { t } = useStage();
  const { W, H, u, tl } = useFilm();
  const { from, to } = m.ask;
  if (t < from || t > to + 0.45) return null;
  const k = ramp(t, from, 0.6);
  const out = ramp(t, to - 0.1, 0.45);
  const draw = clamp((t - from - 0.1) / 1.2);
  const logoW = 520 * u;
  return (
    <AbsoluteFill style={{ opacity: k * (1 - out) }}>
      <div style={{ position: "absolute", left: W / 2 - logoW / 2, top: H * 0.3, transform: `scale(${lerp(0.97, 1, ramp(t, from, 2, ease.outQuint))})` }}>
        <Logo k={draw} width={logoW} />
      </div>
      <div style={{ position: "absolute", left: W * 0.08, right: W * 0.08, top: H * 0.3 + logoW * 0.37 + 90 * u, textAlign: "center", fontFamily: DISPLAY, fontSize: 64 * u, color: C.primary, lineHeight: 1.4 }}>
        <SpokenWords words={tl.words("ask")} t={t} rtl />
      </div>
    </AbsoluteFill>
  );
};
