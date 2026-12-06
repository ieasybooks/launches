import React from "react";
import { staticFile } from "remotion";
import dayShot from "../../data/shots/lesson-day.json";
import nightShot from "../../data/shots/lesson-night.json";
import newWords from "../../data/shots/lesson-day.words.json";
import { AMIRI, MATERIAL, useFontsReady } from "../../lib/fonts";
import { clamp, ease, lerp, ramp, wipe } from "../../lib/motion";
import { findAll, Shot, within, type AnyNode, type Mod, type ShotData } from "../parts/Shot";
import { useMeasured, type Box, type Word } from "./words";

// Question 1's page, from the 2022 app to the 2026 app, one layer at a time. The 2022 page is drawn from the
// Flutter source (lib/pages/section_page.dart and its cards, at commit 03940c6) with the geometry of its own web
// build at 393 pt; the 2026 page is the live app as recorded (capture/capture.mjs). The question and the answer
// are the same words in both: each word travels from where the 2022 card set it to where the 2026 page sets it.
//
// Four steps, each 0 → 1, in order:
//   c  chrome   the brown bar, the previous/next row and the title card leave
//   v  video    the lesson rises from the bottom of the page to its top, YouTube's box becoming the app's player,
//               the two tabs becoming Watch / Listen, and the actions arriving
//   t  text     the cards let go of the words, which settle into the new page
//   n  night    night falls down the page

export type Steps = { c: number; v: number; t: number; n: number };
/** Before the change: how far the 2022 page is scrolled (pt), its two cards picked out (0–1), and how lit each of
 *  the answer's words is (0–1, by its place in the answer, «جـ:» being 0) as the sheikh reads them. */
export type Extras = { scroll?: number; hiQ?: number; hiA?: number; lit?: (i: number) => number };

const DAY = dayShot as unknown as ShotData;
const NIGHT = nightShot as unknown as ShotData;

// 2022 (Flutter Material 2, primarySwatch Palette.brown)
const BROWN = "#7f6142";
const PAGE22 = "#fafafa";
const INK22 = "rgba(0, 0, 0, 0.87)";
const BAR_SHADOW = "0 2px 4px -1px rgba(0,0,0,.2), 0 4px 5px 0 rgba(0,0,0,.14), 0 1px 10px 0 rgba(0,0,0,.12)";
const BTN_SHADOW = "0 3px 1px -2px rgba(0,0,0,.2), 0 2px 2px 0 rgba(0,0,0,.14), 0 1px 5px 0 rgba(0,0,0,.12)";
// 2026 day (apps/app/src/lib/palette.ts)
const PAGE26 = "#F4F3F0";
const INK26 = "#1B1714";

const M = 393 * 0.025; // the page's side margin
const OLD = {
  appBar: { y: 59, h: 56 },
  nav: { y: 125, h: 50 },
  title: { x: M, y: 179, w: 393 - 2 * M, h: 80 },
  q: { x: M, y: 267, w: 393 - 2 * M, h: 74 },
  a: { x: M, y: 349, w: 393 - 2 * M, h: 368 },
  expl: { x: M, y: 725, w: 393 - 2 * M, h: 258.9 },
  tabs: { x: M + 1, y: 726, w: 393 - 2 * M - 2, h: 48 },
  yt: { x: M + 1, y: 774, w: 393 - 2 * M - 2, h: 208.9 },
};
/** how far the page moves up once the chrome has gone, and down once the player sits on top */
const UP = 194;
const DOWN = 279;
const VIDEO: Box = { x: 0, y: 59, w: 393, h: 221 };
const SEG: Box = { x: 199, y: 292, w: 182, h: 44 };

const QUESTION = ["س:", "ما", "أول", "ما", "يجب", "على", "العباد؟"];
const ANSWER = ["جـ:", ...newWords.a[0]!.words.map((w) => w.text)];
const OLD_TEXT: React.CSSProperties = { fontFamily: AMIRI, fontSize: 24, lineHeight: "42px", textAlign: "justify", color: INK22 };
const PREFIX: React.CSSProperties = { fontWeight: 700, color: BROWN };

const mix = (a: string, b: string, k: number) => `color-mix(in srgb, ${b} ${(clamp(k) * 100).toFixed(2)}%, ${a})`;
const lerpBox = (a: Box, b: Box, k: number): Box => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });
const at = (b: Box): React.CSSProperties => ({ position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h });
const shift = (b: Box, dy: number): Box => ({ ...b, y: b.y + dy });

// Parts of a recorded screen ---------------------------------------------------------------------------------

const paths = (shot: ShotData, pred: (n: AnyNode) => boolean, first = true) => {
  const all = findAll(shot.root, pred);
  return (first ? all.slice(0, 1) : all).map((x) => x.path);
};
const isBox = (b: Box) => (n: AnyNode) => n.t === "box" && Math.abs(n.x - b.x) < 1 && Math.abs(n.y - b.y) < 1 && Math.abs(n.w - b.w) < 1 && Math.abs(n.h - b.h) < 1;
const GROUPS = (shot: ShotData) => ({
  video: paths(shot, isBox(VIDEO)),
  actions: paths(shot, (n) => n.t === "box" && Math.abs(n.y - 280) < 1 && Math.abs(n.h - 64) < 1).flatMap((p) =>
    // the bar's buttons other than Watch / Listen
    findAll(shot.root, (n) => n.t === "box" && !!n.label && ["حفظ", "تنزيل", "مشاركة"].includes(n.label)).map((x) => x.path).filter((x) => within(x, p)),
  ),
  seg: paths(shot, isBox(SEG)),
  meta: paths(shot, (n) => n.t === "text" && n.y > 340 && n.y < 400, false),
  words: paths(shot, (n) => n.t === "text" && n.y > 400 && n.y < 720, false),
  next: paths(shot, (n) => n.t === "box" && Math.abs(n.y - 744) < 1 && Math.abs(n.h - 94) < 1),
});
const G_DAY = GROUPS(DAY);
const G_NIGHT = GROUPS(NIGHT);

/** Draws only the nodes under `keep` (their ancestors placed but not painted). */
const only = (keep: string[]): Mod => (_n, path) => {
  if (keep.some((k) => within(path, k))) return undefined;
  if (keep.some((k) => k.startsWith(path + "."))) return { background: "none", backgroundImage: "none", border: "none", boxShadow: "none" };
  return null;
};
/** Draws everything but the nodes under `drop`. */
const without = (drop: string[]): Mod => (_n, path) => (drop.some((k) => within(path, k)) ? null : undefined);

const Part: React.FC<{ shot: ShotData; keep: string[]; from: Box; to: Box; style?: React.CSSProperties }> = ({ shot, keep, from, to, style }) => {
  // drawn where the recording has it (`from`), then moved and scaled onto `to`
  const s = to.w / from.w;
  return (
    <div style={{ position: "absolute", inset: 0, transformOrigin: "0 0", transform: `translate(${to.x - from.x * s}px, ${to.y - from.y * s}px) scale(${s})`, ...style }}>
      <Shot shot={shot} mod={only(keep)} />
    </div>
  );
};

// The 2022 page's pieces -------------------------------------------------------------------------------------

const Icon22: React.FC<{ code: string; size: number; color: string; style?: React.CSSProperties }> = ({ code, size, color, style }) => (
  <span style={{ fontFamily: MATERIAL, fontSize: size, lineHeight: `${size}px`, color, position: "absolute", width: size, height: size, ...style }}>{code}</span>
);

const AppBar22: React.FC = () => (
  <div style={{ ...at({ x: 0, y: OLD.appBar.y, w: 393, h: OLD.appBar.h }), background: BROWN, boxShadow: BAR_SHADOW }}>
    <Icon22 code={""} size={24} color="#fff" style={{ right: 16, top: 16 }} />
    <div style={{ position: "absolute", right: 72, top: 0, height: 56, display: "flex", alignItems: "center", fontFamily: AMIRI, fontSize: 20, color: "#fff", direction: "rtl" }}>
      الإسلام في ٢٠٠ سؤال وجواب
    </div>
    <Icon22 code={""} size={24} color="#fff" style={{ left: 12, top: 16 }} />
  </div>
);

const Button22: React.FC<{ label: string; style: React.CSSProperties }> = ({ label, style }) => (
  <div style={{ position: "absolute", top: OLD.nav.y + 7.7, height: 34.6, minWidth: 63.3, padding: "0 16px", boxSizing: "border-box", borderRadius: 4, background: BROWN, boxShadow: BTN_SHADOW, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: AMIRI, fontSize: 14, color: "#fff", ...style }}>
    {label}
  </div>
);

const Nav22: React.FC = () => (
  <>
    <Button22 label="السابق" style={{ right: 393 - 383 }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: OLD.nav.y, height: OLD.nav.h, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: AMIRI, fontSize: 14, color: INK22, direction: "rtl" }}>
      ٢١٢/٢
    </div>
    <Button22 label="التالي" style={{ left: 10 }} />
  </>
);

const Title22: React.FC = () => (
  <div style={{ ...at(OLD.title), background: BROWN, borderRadius: 4 }}>
    <div style={{ position: "absolute", right: 16, left: 16 + 50, top: 0, bottom: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: AMIRI, fontSize: 24, color: "#fff", direction: "rtl" }}>
      أول ما يجب على العباد
    </div>
    <div style={{ position: "absolute", left: 16 + 7, top: 22, width: 36, height: 36, borderRadius: 18, background: "#fff", boxShadow: BTN_SHADOW }}>
      <Icon22 code={""} size={25} color={INK22} style={{ left: 5.5, top: 5.5 }} />
    </div>
  </div>
);

const Card22: React.FC<{ box: Box; fill: number; line: number }> = ({ box, fill, line }) => (
  <div style={{ ...at(box), boxSizing: "border-box", borderRadius: 5, border: `1px solid ${BROWN}`, borderColor: `color-mix(in srgb, ${BROWN} ${line * 100}%, transparent)`, background: `rgba(255,255,255,${fill})` }} />
);

/** YouTube's embedded player as the 2022 app showed it: the video's thumbnail, its title and the red button. */
const YouTube22: React.FC = () => (
  <div style={{ position: "absolute", left: 0, top: 0, width: OLD.yt.w, height: OLD.yt.h, overflow: "hidden", background: "#000" }}>
    <img src={staticFile("old/yt-maxresdefault.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 70, background: "linear-gradient(rgba(0,0,0,.55), rgba(0,0,0,0))" }} />
    <div style={{ position: "absolute", right: 10, top: 10, width: 34, height: 34, borderRadius: 17, overflow: "hidden", background: "#fff" }}>
      <img src={staticFile("old/yt-maxresdefault.jpg")} style={{ position: "absolute", width: 34 * (1280 / 70), left: -34 * (112 / 70), top: -34 * (24 / 70) }} />
    </div>
    <div style={{ position: "absolute", right: 52, left: 12, top: 10, height: 34, lineHeight: "34px", fontFamily: "Roboto, Arial, sans-serif", fontSize: 15, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", direction: "rtl", textAlign: "right" }}>
      أعلام السنة المنشورة - السؤال 1 - الشيخ إبراهيم رفيق
    </div>
    <svg width={68} height={48} viewBox="0 0 68 48" style={{ position: "absolute", left: (OLD.yt.w - 68) / 2, top: (OLD.yt.h - 48) / 2 }}>
      <path d="M66.52 7.74c-.78-2.93-2.49-5.41-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55C3.97 2.33 2.27 4.81 1.48 7.74.06 13.05 0 24 0 24s.06 10.95 1.48 16.26c.78 2.93 2.49 5.41 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55c2.93-.78 4.64-3.26 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z" fill="#f00" />
      <path d="M45 24 27 14v20" fill="#fff" />
    </svg>
  </div>
);

/** The explanation card's two tabs: the video (chosen) and the audio recording. */
const Tabs22: React.FC = () => (
  <div style={{ position: "absolute", left: 0, top: 0, width: OLD.tabs.w, height: OLD.tabs.h, display: "flex", direction: "rtl", fontFamily: AMIRI, fontSize: 14 }}>
    {[["فيديو للشرح", true], ["تسجيل صوتي للشرح", false]].map(([label, on]) => (
      <div key={label as string} style={{ flex: 1, position: "relative", display: "flex", alignItems: "center", justifyContent: "center", color: on ? BROWN : "#000" }}>
        {label}
        {on && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 2, background: BROWN }} />}
      </div>
    ))}
  </div>
);

/** A piece drawn at its own size (`from`'s width and height) and placed onto `to`. */
const Placed: React.FC<{ from: Box; to: Box; children: React.ReactNode; style?: React.CSSProperties }> = ({ from, to, children, style }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: from.w, height: from.h, transformOrigin: "0 0", transform: `translate(${to.x}px, ${to.y}px) scale(${to.w / from.w}, ${to.h / from.h})`, ...style }}>
    {children}
  </div>
);

// Words ------------------------------------------------------------------------------------------------------

type NewWord = { text: string; x: number; y: number; w: number; h: number; font: string; size: number; color: string };

const WordView: React.FC<{ o: Word; n: NewWord | null; dy: number; k: number; oldStyle: React.CSSProperties; newColor: string; glow?: number }> = ({ o, n, dy, k, oldStyle, newColor, glow = 0 }) => {
  const from = { ...o, y: o.y + dy };
  const to = n ?? from;
  const b = lerpBox(from, to, k);
  const fade = n ? ramp(k, 0.12, 0.36, ease.inOut) : 0;
  // each face is drawn at its own size and scaled about the word's centre to the box between
  const glyph = (box: Box, text: string, style: React.CSSProperties, opacity: number) => {
    const s = b.h / box.h;
    return (
      <div style={{ position: "absolute", left: b.x + b.w / 2 - (box.w * s) / 2, top: b.y, width: box.w, height: box.h, transformOrigin: "0 0", transform: `scale(${s})`, opacity, whiteSpace: "pre", lineHeight: `${box.h}px`, direction: "rtl", textAlign: "center", ...style }}>
        {text}
      </div>
    );
  };
  return (
    <>
      {fade < 1 && glyph(o, o.text, { ...oldStyle, lineHeight: `${o.h}px`, ...(glow > 0 ? { color: mix(String(oldStyle.color ?? INK22), BROWN, glow) } : {}) }, 1 - fade)}
      {n && fade > 0 && glyph(n, n.text, { fontFamily: n.font, fontSize: n.size, color: newColor }, fade)}
    </>
  );
};

// The page ---------------------------------------------------------------------------------------------------

/** A card picked out: a ring in the 2022 brown around it. */
const Ring22: React.FC<{ box: Box; k: number }> = ({ box, k }) =>
  k <= 0 ? null : (
    <div style={{ ...at({ x: box.x - 3, y: box.y - 3, w: box.w + 6, h: box.h + 6 }), borderRadius: 8, boxShadow: `0 0 0 ${2.5 * k}px ${BROWN}, 0 6px 22px rgba(127,97,66,${0.35 * k})`, opacity: k }} />
  );

export const Lesson: React.FC<Steps & Extras> = (props) => {
  const { c, v, t, n, scroll = 0, hiQ = 0, hiA = 0, lit } = props;
  const ready = useFontsReady();
  const measured = useMeasured(ready, [
    { words: QUESTION, styles: [PREFIX], style: OLD_TEXT, box: { x: OLD.q.x + 16, y: OLD.q.y + 16, w: OLD.q.w - 32, h: 42 } },
    { words: ANSWER, styles: [PREFIX], style: OLD_TEXT, box: { x: OLD.a.x + 16, y: OLD.a.y + 16, w: OLD.a.w - 32, h: 336 } },
  ]);
  if (!ready || !measured) return null;

  // Scrolled (2022 only): the page moves under the app bar, which stays.
  if (scroll > 0.01 && c === 0) {
    return (
      <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: PAGE22 }}>
        <div style={{ position: "absolute", left: 0, top: OLD.appBar.y + OLD.appBar.h, width: 393, bottom: 0, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: -(OLD.appBar.y + OLD.appBar.h) - scroll, width: 393, height: 852 + scroll }}>
            <Lesson {...props} scroll={0} />
          </div>
        </div>
        <AppBar22 />
        <div style={{ position: "absolute", left: 0, top: 0, width: 393, height: 59, background: BROWN }} />
      </div>
    );
  }

  // Night: the page is the 2026 page now, drawn as recorded, and night falls down it.
  if (n > 0) {
    return (
      <div style={{ position: "absolute", inset: 0 }}>
        <Shot shot={DAY} />
        <div style={{ position: "absolute", inset: 0, ...wipe(n, "down") }}>
          <Shot shot={NIGHT} />
        </div>
        <div style={{ position: "absolute", left: 0, top: 0, width: 393, height: 59, background: "#000" }} />
      </div>
    );
  }

  // c: the chrome fades, then the page closes up under the status bar
  const chromeOut = ramp(c, 0, 0.45, ease.inOut);
  const up = -UP * ramp(c, 0.3, 0.7, ease.inOut);
  // v: the lesson rises while the cards make room below it
  const rise = ramp(v, 0, 0.85, ease.inOut);
  const down = DOWN * rise;
  const swap = ramp(v, 0.35, 0.35, ease.inOut);
  const bar = ramp(v, 0.25, 0.35, ease.inOut);
  const acts = ramp(v, 0.72, 0.28, ease.out);
  // t: the cards let go and the words settle
  const frames = ramp(t, 0, 0.45, ease.inOut);
  const prefix = ramp(t, 0, 0.3, ease.inOut);
  const meta = ramp(t, 0.55, 0.4, ease.out);
  const next = ramp(t, 0.62, 0.38, ease.out);
  const cardDy = up + down;

  const [qOld, aOld] = measured as [Word[], Word[]];
  const qNew = newWords.q!.words as NewWord[];
  const aNew = newWords.a[0]!.words as NewWord[];
  const wordK = (i: number, count: number, spread: number) => ramp(t, (i / count) * spread, 1 - spread, ease.inOut);

  const ytBox = lerpBox(shift(OLD.yt, up), VIDEO, rise);
  const tabsBox = lerpBox(shift(OLD.tabs, up), SEG, rise);

  const qFrom = shift(OLD.q, cardDy);
  const aFrom = shift(OLD.a, cardDy);
  const qFrame = lerpBox(qFrom, { x: 20, y: 408, w: 353, h: 32 }, frames);
  const aFrame = lerpBox(aFrom, { x: 20, y: 456, w: 353, h: 252 }, frames);

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: mix(PAGE22, PAGE26, ramp(t, 0, 0.6, ease.inOut)) }}>
      {/* the chrome */}
      {chromeOut < 1 && (
        <div style={{ position: "absolute", inset: 0, opacity: 1 - chromeOut, transform: `translateY(${-14 * chromeOut}px)` }}>
          <Nav22 />
          <Title22 />
          <AppBar22 />
        </div>
      )}
      {/* the cards, and the explanation card's frame */}
      <Card22 box={qFrame} fill={1 - frames} line={1 - frames} />
      <Card22 box={aFrame} fill={1 - frames} line={1 - frames} />
      {v < 0.3 && <Card22 box={shift(OLD.expl, up)} fill={0} line={1 - ramp(v, 0, 0.3)} />}
      {c === 0 && <Ring22 box={OLD.q} k={hiQ} />}
      {c === 0 && <Ring22 box={OLD.a} k={hiA} />}
      {/* the words */}
      {qOld.map((o, i) => (
        <WordView key={`q${i}`} o={o} n={i === 0 ? null : (qNew[i - 1] ?? null)} dy={cardDy} k={i === 0 ? 0 : wordK(i, qOld.length, 0.3)} oldStyle={{ ...OLD_TEXT, ...(i === 0 ? PREFIX : {}), opacity: i === 0 ? 1 - prefix : 1 }} newColor={INK26} />
      ))}
      {aOld.map((o, i) => (
        <WordView key={`a${i}`} o={o} n={i === 0 ? null : (aNew[i - 1] ?? null)} dy={cardDy} k={i === 0 ? 0 : wordK(i, aOld.length, 0.6)} oldStyle={{ ...OLD_TEXT, ...(i === 0 ? PREFIX : {}), opacity: i === 0 ? 1 - prefix : 1 }} newColor={INK26} glow={lit && i > 0 ? lit(i) : 0} />
      ))}
      {/* the 2026 page's own lines: where the question sits, and the next lesson */}
      {meta > 0 && <Shot shot={DAY} mod={only(G_DAY.meta)} style={{ opacity: meta }} />}
      {next > 0 && <Shot shot={DAY} mod={only(G_DAY.next)} style={{ opacity: next, transform: `translateY(${(1 - next) * 40}px)` }} />}
      {acts > 0 && <Shot shot={DAY} mod={only(G_DAY.actions)} style={{ opacity: acts, transform: `translateY(${(1 - acts) * 8}px)` }} />}
      {/* the tabs become Watch / Listen */}
      {swap < 1 && (
        <Placed from={{ x: 0, y: 0, w: OLD.tabs.w, h: OLD.tabs.h }} to={tabsBox} style={{ opacity: 1 - swap }}>
          <Tabs22 />
        </Placed>
      )}
      {swap > 0 && <Part shot={DAY} keep={G_DAY.seg} from={SEG} to={tabsBox} style={{ opacity: swap }} />}
      {/* YouTube's box becomes the app's player */}
      <div style={{ position: "absolute", inset: 0, filter: rise > 0 && rise < 1 ? `drop-shadow(0 ${12 * Math.sin(rise * Math.PI)}px ${24 * Math.sin(rise * Math.PI)}px rgba(0,0,0,.25))` : undefined }}>
        {swap < 1 && (
          <Placed from={{ x: 0, y: 0, w: OLD.yt.w, h: OLD.yt.h }} to={ytBox}>
            <YouTube22 />
          </Placed>
        )}
        {swap > 0 && <Part shot={DAY} keep={G_DAY.video} from={VIDEO} to={ytBox} style={{ opacity: swap }} />}
      </div>
      {/* the status bar's ground: the app bar's brown, then the player's black */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 393, height: 59, background: mix(BROWN, "#000", bar) }} />
    </div>
  );
};

export { G_NIGHT, without };
