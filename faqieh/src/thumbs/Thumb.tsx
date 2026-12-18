import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import speakers from "../data/speakers.json";
import voice from "../data/sheikh-wave.json";
import { DISPLAY, KITAB, LATIN, loadFonts, UI } from "../lib/fonts";
import { Logo } from "../parts/Logo";
import { C } from "../theme";
import { MAIN_ROOM } from "../v2/context";
import { Wall } from "../v2/scenes/Room";

// The main film's YouTube thumbnails (Thumb-<lang>-<shape>): the film's own question, and its answer — the search, the
// sheikh's 47:48 line as the film lifts it, and where that minute sits in the hour-long lesson — over the sunlit wall,
// with the speakers' portraits at the edge.

export type ThumbProps = { lang: "ar" | "en"; shape: "16x9" | "9x16"; faces: boolean };

const COPY = {
  ar: { q1: "في أي درس؟", q2: "وفي أي دقيقة؟", tagline: "ابحث في دروس العلماء ومحاضراتهم", name: "عبدالرزاق البدر", lesson: "006 - شرح الأدب المفرد" },
  en: { q1: "Which lesson?", q2: "At what minute?", tagline: "Search the lessons and lectures of scholars", name: "Abdul Razzaq Al-Badr", lesson: "Sharh al-Adab al-Mufrad 006" },
};
const LINE = "أنّ برّ الوالدين لا ينقطع بموت الوالدين، بل المجال مفتوح لأن يبرّ الإنسان والديه وإن كانا قد ماتا";
const LINE_EN = "Honouring one's parents does not end with their death; the door stays open to honour them, even after they have died.";
/** The words the search matched, marked as the site marks a hit. */
const HIT = new Set([1, 2, 5, 6]); // برّ الوالدين … بموت الوالدين،
const HEARD = 0.58;

const Magnifier: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round">
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </svg>
);

/** The search field with the film's query. `m`: size multiplier (1 = 560 px card scale). */
const SearchBar: React.FC<{ m: number; w: number }> = ({ m, w }) => (
  <div dir="rtl" style={{ width: w, height: 46 * m, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 12 * m, padding: `0 ${18 * m}px`, borderRadius: 23 * m, background: "#fff", boxShadow: "0 0 0 1px rgba(0,82,83,0.12), 0 14px 34px rgba(20,60,50,0.14)" }}>
    <Magnifier size={22 * m} color={C.primary} />
    <span style={{ fontFamily: UI, fontSize: 19 * m, color: C.ink }}>{MAIN_ROOM.query}</span>
  </div>
);

/** His voice: the clip's waveform, the heard part in the app's teal (as in the film's card). */
const VoiceStrip: React.FC<{ m: number; w: number; rtl: boolean }> = ({ m, w, rtl }) => {
  const n = voice.bars.length;
  const H = 26 * m;
  const BAR = 3.2 * m;
  const step = BAR + (w - n * BAR) / (n - 1);
  const bars = voice.bars.map((v, i) => {
    const h = Math.max(2 * m, H * v);
    const x = rtl ? w - BAR - i * step : i * step;
    const heard = i / n < HEARD;
    return <rect key={i} x={x} y={(H - h) / 2} width={BAR} height={h} rx={BAR / 2} fill={heard ? C.accent : "#c9d4d1"} />;
  });
  return (
    <svg width={w} height={H} style={{ display: "block" }}>
      {bars}
    </svg>
  );
};

/** The 47:48 line as the film lifts it out of the page. */
const LineCard: React.FC<{ m: number; lang: "ar" | "en" }> = ({ m, lang }) => {
  const copy = COPY[lang];
  const words = LINE.split(" ");
  const W = 560 * m;
  const pad = 20 * m;
  const rtl = lang === "ar";
  return (
    <div style={{ width: W, boxSizing: "border-box", padding: `${18 * m}px ${pad}px ${20 * m}px`, borderRadius: 14 * m, background: "#fff", boxShadow: `0 0 0 ${1.5 * m}px rgba(50,185,180,0.55), 0 0 ${30 * m}px rgba(50,185,180,0.3), 0 ${24 * m}px ${54 * m}px rgba(20,60,50,0.26)` }}>
      <div dir={rtl ? "rtl" : "ltr"} style={{ display: "flex", alignItems: "center", gap: 9 * m, marginBottom: 10 * m, whiteSpace: "nowrap" }}>
        <div style={{ width: 34 * m, height: 34 * m, borderRadius: "50%", overflow: "hidden", flex: "none", boxShadow: `0 0 0 ${2 * m}px ${C.accent}` }}>
          <Img src={staticFile("images/speakers/20.webp")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
        <span style={{ fontFamily: rtl ? UI : LATIN, fontWeight: 700, fontSize: (rtl ? 13 : 13.5) * m, color: C.ink }}>{copy.name}</span>
        <span style={{ width: 3.5 * m, height: 3.5 * m, borderRadius: "50%", background: C.sub, flex: "none", opacity: 0.7 }} />
        <span style={{ fontFamily: rtl ? UI : LATIN, fontSize: 12 * m, color: C.sub, overflow: "hidden", textOverflow: "ellipsis" }}>{copy.lesson}</span>
        <span style={{ marginInlineStart: "auto", fontFamily: LATIN, fontWeight: 700, fontSize: 17 * m, color: C.primary, padding: `${2 * m}px ${8 * m}px`, borderRadius: 6 * m, background: "rgba(50,185,180,0.16)" }}>47:48</span>
      </div>
      <div dir="rtl" style={{ fontFamily: KITAB, fontSize: 21 * m, lineHeight: 1.7, display: "flex", flexWrap: "wrap", columnGap: "0.27em", color: C.ink }}>
        {words.map((w, i) => (
          <span key={i} style={HIT.has(i) ? { background: C.mark, borderRadius: 4 * m, padding: `0 ${3 * m}px`, margin: `0 ${-3 * m}px` } : undefined}>
            {w}
          </span>
        ))}
      </div>
      {lang === "en" && <div style={{ marginTop: 8 * m, fontFamily: LATIN, fontSize: 12.5 * m, lineHeight: 1.45, color: C.sub }}>“{LINE_EN}”</div>}
      <div style={{ marginTop: 12 * m }}>
        <VoiceStrip m={m} w={W - 2 * pad} rtl={rtl} />
      </div>
    </div>
  );
};

/** The lesson as a timeline, the playhead diamond on 47:48 of 1:07:20 (running the way the language reads). */
const Timeline: React.FC<{ m: number; w: number; rtl: boolean }> = ({ m, w, rtl }) => {
  const p = MAIN_ROOM.hitAt / MAIN_ROOM.duration;
  const x = rtl ? w * (1 - p) : w * p;
  const k = m * 0.62;
  return (
    <div style={{ position: "relative", width: w, height: 118 * k }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 58 * k, height: 6 * k, borderRadius: 6 * k, background: "rgba(0,82,83,0.16)" }} />
      <div style={{ position: "absolute", ...(rtl ? { left: x, right: 0 } : { left: 0, width: x }), top: 58 * k, height: 6 * k, borderRadius: 6 * k, background: C.accent }} />
      <div style={{ position: "absolute", left: x - 14 * k, top: 47 * k, width: 28 * k, height: 28 * k, background: C.green, transform: "rotate(45deg)", boxShadow: `0 0 ${26 * k}px rgba(60,210,120,0.7)` }} />
      <div style={{ position: "absolute", left: x - 120 * k, top: -22 * k, width: 240 * k, textAlign: "center", fontFamily: LATIN, fontWeight: 700, fontSize: 52 * k, color: C.primary }}>47:48</div>
      <div style={{ position: "absolute", [rtl ? "right" : "left"]: 0, top: 82 * k, fontFamily: LATIN, fontSize: 24 * k, color: C.sub }}>0:00</div>
      <div style={{ position: "absolute", [rtl ? "left" : "right"]: 0, top: 80 * k, fontFamily: LATIN, fontWeight: 700, fontSize: 28 * k, color: C.primary }}>{MAIN_ROOM.durationLabel}</div>
    </div>
  );
};

/** The portraits shown, most visible first: hand-picked clear, well-lit portraits from across the library. Left out:
 *  Al-Badr (he is in the card), speakers the owner asked not to feature (13 أحمد السيد, 160 أحمد عبدالمنعم), the
 *  non-sheikhs (119, 68, 166) and faded or black-and-white photos. */
const PICKS = [
  83, 31, 44, 48, 124, 22, 19, 29, 39, 129, 53, 135, 133, 125, 152, 111, 100, 131, 86, 17, 82, 92, 58, 49, 25, 42, 132, 51,
  35, 104, 158, 89, 45, 110, 16, 8, 47, 14, 107, 3, 7, 64, 36, 143, 28, 109, 60, 1, 30, 84, 126, 90, 12, 15, 154, 4, 24, 32,
  27, 71, 115, 121, 61, 21, 54, 9, 96, 105, 134, 194, 72, 11, 46, 74, 218,
];
const BLOCKED = new Set([20, 13, 160, 119, 68, 166]);

/** Speakers' portraits on a honeycomb, cut to `mask` (a CSS mask). `vis(x, y)`: how visible a cell is, so the picks
 *  go to the cells seen most. */
const Faces: React.FC<{ W: number; H: number; d: number; mask: string; vis: (x: number, y: number) => number }> = ({ W, H, d, mask, vis }) => {
  const pitch = d * 1.22;
  const known = new Set(speakers.map((s) => s.id));
  const picks = PICKS.filter((id) => known.has(id) && !BLOCKED.has(id));
  const cells: { x: number; y: number }[] = [];
  for (let r = -1; r * pitch * 0.87 < H + pitch; r++)
    for (let c = -1; c * pitch < W + pitch; c++) cells.push({ x: c * pitch + (Math.abs(r) % 2 ? pitch / 2 : 0), y: r * pitch * 0.87 });
  const order = cells.map((c, i) => ({ i, v: vis(c.x, c.y) })).sort((a, b) => b.v - a.v);
  const id = new Map(order.map((o, k) => [o.i, picks[k % picks.length]]));
  return (
    <AbsoluteFill style={{ WebkitMaskImage: mask, maskImage: mask }}>
      {cells.map((c, i) => (
        <div key={i} style={{ position: "absolute", left: c.x - d / 2, top: c.y - d / 2, width: d, height: d, borderRadius: "50%", overflow: "hidden", border: `${d * 0.033}px solid #fff`, boxSizing: "border-box", background: C.muted, boxShadow: "0 8px 20px rgba(20,60,50,0.16)" }}>
          <Img src={staticFile(`images/speakers/${id.get(i)}.webp`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
      ))}
    </AbsoluteFill>
  );
};

const Headline: React.FC<{ lang: "ar" | "en"; size: number; align: "start" | "center" }> = ({ lang, size, align }) => {
  const copy = COPY[lang];
  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} style={{ fontFamily: DISPLAY, fontSize: size, lineHeight: lang === "ar" ? 1.32 : 1.12, textAlign: align, letterSpacing: lang === "en" ? -0.01 * size : 0 }}>
      <div style={{ color: C.primary }}>{copy.q1}</div>
      <div style={{ color: C.accent }}>{copy.q2}</div>
    </div>
  );
};

export const Thumb: React.FC<ThumbProps> = ({ lang, shape, faces }) => {
  loadFonts();
  const rtl = lang === "ar";
  const copy = COPY[lang];
  const W = shape === "16x9" ? 1920 : 1080;
  const H = shape === "16x9" ? 1080 : 1920;
  const backdrop = (
    <>
      <Wall t={0} wall={1} patch={1} W={W} H={H} drift={0} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 62%, rgba(20,45,38,0.16) 100%)" }} />
    </>
  );

  if (shape === "16x9") {
    // the answer on the side the language starts from… no: the question first, where reading starts (right in Arabic)
    const side = 860; // the visual column's width
    const m = side / 560;
    const visual = (
      <div style={{ position: "absolute", top: 0, bottom: 0, [rtl ? "left" : "right"]: 96, width: side, display: "flex", flexDirection: "column", justifyContent: "center", gap: 30 }}>
        <SearchBar m={m * 0.92} w={side} />
        <LineCard m={m} lang={lang} />
        <div style={{ marginTop: 18 }}>
          <Timeline m={m} w={side} rtl={rtl} />
        </div>
      </div>
    );
    const BANDS = "linear-gradient(180deg, #000 0%, #000 14%, transparent 23%, transparent 79%, #000 88%, #000 100%)";
    const fade = rtl ? "linear-gradient(90deg, #000 0%, rgba(0,0,0,0.85) 30%, transparent 62%)" : "linear-gradient(270deg, #000 0%, rgba(0,0,0,0.85) 30%, transparent 62%)";
    return (
      <AbsoluteFill style={{ background: C.paper, overflow: "hidden" }}>
        {backdrop}
        {faces && (
          // above and below the answer only, as the film's wall framed its numbers band
          <AbsoluteFill style={{ opacity: 0.8, filter: "saturate(0.85)", WebkitMaskImage: BANDS, maskImage: BANDS }}>
            <Faces W={W} H={H} d={140} mask={fade} vis={(x, y) => (1 - Math.min(1, (rtl ? x : W - x) / (0.62 * W))) * (y < 0.19 * H || y > 0.83 * H ? 1 : 0.1) - Math.abs(y - H / 2) / (H * 10)} />
          </AbsoluteFill>
        )}
        {visual}
        <div dir={rtl ? "rtl" : "ltr"} style={{ position: "absolute", top: 0, bottom: 0, [rtl ? "right" : "left"]: 110, width: rtl ? 780 : 840, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start" }}>
          <Logo width={360} />
          <div style={{ height: 54 }} />
          <Headline lang={lang} size={rtl ? 140 : 94} align="start" />
          <div style={{ height: 34 }} />
          <div style={{ fontFamily: DISPLAY, fontSize: rtl ? 44 : 34, color: C.sub, whiteSpace: "nowrap" }}>{copy.tagline}</div>
        </div>
      </AbsoluteFill>
    );
  }

  // 9:16: logo, the question, then the answer; portraits along the foot
  const side = 960;
  const m = side / 560;
  return (
    <AbsoluteFill style={{ background: C.paper, overflow: "hidden" }}>
      {backdrop}
      {faces && (
        <AbsoluteFill style={{ opacity: 0.55, filter: "saturate(0.7)" }}>
          <Faces W={W} H={H} d={150} mask="linear-gradient(0deg, #000 0%, rgba(0,0,0,0.85) 12%, transparent 23%)" vis={(x, y) => y / H - Math.abs(x - W / 2) / (W * 4)} />
        </AbsoluteFill>
      )}
      <div dir={rtl ? "rtl" : "ltr"} style={{ position: "absolute", left: 60, right: 60, top: 0, bottom: 0.235 * H, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <Logo width={400} />
        <div style={{ height: 56 }} />
        <Headline lang={lang} size={rtl ? 132 : 108} align="center" />
        <div style={{ height: 64 }} />
        <SearchBar m={m * 0.92} w={side} />
        <div style={{ height: 28 }} />
        <LineCard m={m} lang={lang} />
        <div style={{ height: 40 }} />
        <Timeline m={m} w={side} rtl={rtl} />
      </div>
    </AbsoluteFill>
  );
};
