import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import sheet from "../../data/f12-sheet.json";
import web from "../../data/f12-web.json";
import voCta from "../../data/vo-cta-ar.json";
import voF12 from "../../data/vo-f12-ar.json";
import { loadFonts, UI } from "../../lib/fonts";
import { clamp, ease, ramp } from "../../lib/motion";
import { buildTimeline, type Plan, type Timeline, type VoClip } from "../../lib/timeline";
import { Cursor } from "../../parts/Cursor";
import { Laptop, laptopGeometry } from "../../parts/devices";
import { Wall } from "../../v2/scenes/Room";
import { Obj, path, type Pose, settle, World } from "../../v2/world";
import { type Cut, EndCard, Footage, Lines, type Shape, takeTime, Title, TopVeil } from "../parts";
import { type Edit, type Layout, Patch, PhoneAudio, PlayerVideo, type Rect, type Spot, Spotlight, type Veil, Veils } from "../phone";

// Feature film 12, «نتائج بحثك في جدول» (docs/script-features.md, 2026-12-09): the search's results exported to a
// spreadsheet. On the computer (capture/web/record.sh f12: a real Chromium at 1440 × 900 CSS px, 1.5×, on a virtual
// screen, 60 fps; tmp/f12/webtake.py → src/data/f12-web.json): the home page, the search opened from the navbar,
// «يوصيني بالجار» typed, the transcript hits, «تحميل النتائج»; the file it downloads (src/data/f12-sheet.json, the
// real rows) drawn open as a sheet; its 15th hit's link: خالد المصلح (Saudi Arabia), «شرح رياض الصالحين (39) باب حق
// الجار والوصية به (2)» (faqieh.com media 445302) opened at 0:17, where he reads the hadith (hosted audio 25.10–31.60).
// The watching page's real viewer comments are left out of the take (record.mjs hides their block, as the page is
// before they load).

type WebTake = { file: string; fps: number; duration: number; size: number[]; marks: Record<string, number>; box: Record<string, number[]>; keys: number[] };
const WB = web as unknown as WebTake;
const SHEET = sheet as unknown as { file: string; rows: string[][] };

/** The computer (web take px: 2160 × 1350, CSS px × 1.5). */
const WW = 2160;
const WH = 1350;
const G = laptopGeometry(WW);
const WL: Layout = { SW: WW, SH: WH, LEAD: 0, RISE: 0, FIXED: [], GLASS_TOP: 0, KB_TOP: 0, PAGE: "#ffffff" };
const F = 1800;
const POINTER = 40;

/** Take times (seconds in the web take). */
const HOME = 3.0; // the home page
const OVERLAY = 6.3; // the search up, its field empty, «جرّب البحث عن»
const RESULTS = 13.5; // the hits settled (before the pointer reaches «تحميل النتائج»)
const HOVER = 14.95; // «تحميل النتائج» clicked (its hover colour; Chrome's toast and link bubble patched out)
const LESSON = 41.0; // the lesson's page at 0:17, YouTube's thumbnail in its player
/** where the take's hits came in (a 3-frame pop at 10.78) and the sort chip turned «الأكثر صلة»: veiled, then shown */
const RESULTS_R: Rect = { x: 240, y: 300, w: 1680, h: 960 };
const SORT_R: Rect = { x: 330, y: 222, w: 180, h: 72 };
const PANEL = "#fdfdfd";
/** Chrome's own: «Download started…» toast (top middle, from the click) and the link's URL bubble (bottom left) */
const TOAST_R: Rect = { x: 720, y: 0, w: 720, h: 130 };
const BUBBLE_R: Rect = { x: 0, y: 1300, w: 820, h: 50 };
/** the lesson's player (its YouTube thumbnail, then the lesson's video drawn over it) */
const PLAYER: Rect = { x: 841, y: 180, w: 1073, h: 604 };
const PLAYER_RADIUS = 18;

/** His lesson's video (public/video/lesson-445302-15.mp4 starts at YouTube 15 s; YouTube runs 0.0354 s after the
 *  hosted audio, whose clock his voice keeps). */
const VIDEO = "video/lesson-445302-15.mp4";
const VIDEO_FROM = 15;
const LEAD_YT = 0.0354;
const VOICE_FROM = 25.1; // «ما زال جبريل…» (data/f12/inserts.json sheikh)

/** The sheet, drawn (web take px): a window over the browser, its columns as the file has them (right to left). */
const WIN: Rect = { x: 90, y: 64, w: 1980, h: 1230 };
const TITLE_H = 60;
const HEAD_H = 40;
const ROW_H = 44;
const ROWNUM_W = 64;
const COL_W = [640, 120, 500, 250, 406]; // النص، التوقيت، المادة، المتحدثون والقنوات، الرابط
const LETTERS = ["A", "B", "C", "D", "E"];
const colX = (c: number) => WIN.x + WIN.w - ROWNUM_W - COL_W.slice(0, c + 1).reduce((a, b) => a + b, 0);
const rowY = (r: number) => WIN.y + TITLE_H + HEAD_H + (r - 1) * ROW_H; // r: the sheet's row (1 = the note)
const ROWS_SHOWN = Math.floor((WIN.h - TITLE_H - HEAD_H) / ROW_H);
/** the link the film opens: the 15th hit (sheet row 17), خالد المصلح at 0:17 */
const LINK_ROW = 17;
const cell = (c: number, r: number): Rect => ({ x: colX(c), y: rowY(r), w: COL_W[c], h: ROW_H });
const strip = (c: number): Rect => ({ x: colX(c), y: rowY(2), w: COL_W[c], h: WIN.y + WIN.h - rowY(2) });

export const F12_PLAN: Plan = [
  // (each line's pause before it)
  ["s1", 2.0], // the feature's name over the computer: faqieh.com's home; «تكتب خطبة أو درسًا؟»: the navbar's search
  ["s2", 0.95], // the search up; «ابحث عن موضوعك…»: «يوصيني بالجار» typed, the hits
  ["s3", 1.05], // «ثم اضغط «تحميل النتائج»»: the link, clicked
  ["s4", 0.55], // «فتجدها في جدول واحد:»: the sheet open
  ["s5", 0.45], // «كل موضع بنصه، ووقته، ودرسه، وشيخه،»: one lens across the columns
  ["s6", 0.5], // «ورابط يفتح الدرس…»: the lens on his link, clicked; the lesson's page
  ["@sheikh", 1.45], // ▶; his words
  ["cta", 1.1],
];
const END_HOLD = 2.4;
export const f12Timeline = (): Timeline =>
  buildTimeline("feature-12-ar", "ar", { ...(voF12 as Record<string, VoClip>), cta: (voCta as Record<string, VoClip>).cta }, F12_PLAN, END_HOLD);

type Click = { at: number; x: number; y: number };
type PointerKey = { t: number; x: number; y: number };

const wbox = (name: string): Rect => {
  const [x, y, w, h] = WB.box[name] ?? [0, 0, 0, 0];
  return { x, y, w, h };
};
const mid = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

const edit = (tl: Timeline) => {
  const { S, E, cue } = tl;
  const wcuts: Cut[] = [];
  const wshow = (at: number, from: number, until?: number, xf?: number) => wcuts.push({ at, from, until, xf });
  const clicks: Click[] = [];
  const pkeys: PointerKey[] = [];
  const wkeys: number[] = [];
  const veils: Veil[] = [];
  const patches: { from: number; to: number; r: Rect; src: number }[] = [];
  const W: Record<string, number> = {};
  // the pointer goes to a target in one stroke, arriving 0.12 s before it clicks there
  const clickAt = (at: number, p: { x: number; y: number }, travel = 0.5) => {
    pkeys.push({ t: at - 0.12 - travel, x: NaN, y: NaN }, { t: at - 0.12, x: p.x, y: p.y });
    clicks.push({ at, x: p.x, y: p.y });
  };
  const moveTo = (at: number, p: { x: number; y: number }, travel = 0.5) => pkeys.push({ t: at, x: NaN, y: NaN }, { t: at + travel, x: p.x, y: p.y });

  // faqieh.com's home
  wshow(0, HOME, HOME);
  pkeys.push({ t: 0, x: 1520, y: 860 });
  // «تكتب خطبة أو درسًا؟»: the navbar's search; the search comes up over the page (its rise dissolved: the take's
  // recorder ran late through it)
  const searchAt = Math.max(E("s1") - 0.1, S("s1") + 1.1);
  clickAt(searchAt, mid(wbox("search")), 0.75);
  wshow(searchAt + 0.04, OVERLAY, OVERLAY, 0.26);
  moveTo(searchAt + 0.3, { x: 1560, y: 780 }, 0.6);
  W.search = searchAt;
  // «ابحث عن موضوعك…»: typed a letter at a time (each letter's own frame; recorded 0.2 s apart, shown at a person's
  // pace, a beat at the space)
  const typeAt = Math.max(cue("s2", "ابحث") + 0.1, searchAt + 0.75);
  let f = typeAt;
  WB.keys.forEach((kt, i) => {
    const next = WB.keys[i + 1];
    const shown = next !== undefined ? Math.min(kt + 0.1, next - 0.02) : kt + 0.12;
    wshow(f, shown, shown);
    wkeys.push(f);
    f += 0.088 + [0, 0.012, -0.008, 0.006, -0.01][i % 5] + (i === 5 ? 0.07 : 0);
  });
  const typed = f;
  W.type = typeAt;
  W.typed = typed;
  // the hits: the prompt and the sort chip held, then the panel's blank, then the hits (old → blank → new)
  const resAt = typed + 0.4;
  const lastKey = WB.keys[WB.keys.length - 1] + 0.12;
  for (const r of [RESULTS_R, SORT_R]) {
    veils.push({ from: resAt - 0.02, at: resAt + 0.14, dur: 0.3, r, color: PANEL });
    veils.push({ from: resAt - 0.02, at: resAt, dur: 0.14, r, src: lastKey });
  }
  wshow(resAt, RESULTS, RESULTS);
  W.results = resAt;
  // «ثم اضغط «تحميل النتائج»»: the link, clicked (its hover colour from the take; Chrome's toast and URL bubble
  // painted out with the frame before)
  const exportAt = Math.max(cue("s3", "تحميل") + 0.1, resAt + 1.0);
  clickAt(exportAt, mid(wbox("export")), 0.6);
  wshow(exportAt - 0.05, HOVER, HOVER);
  const patchFrom = exportAt - 0.06;
  W.export = exportAt;
  // the file, open: the sheet over the browser
  const sheetAt = Math.max(exportAt + 0.7, S("s4") - 0.25);
  moveTo(sheetAt + 0.2, { x: 1250, y: 1120 }, 0.7);
  // «كل موضع بنصه، ووقته، ودرسه، وشيخه،»: one lens across the columns as they are named; «ورابط…»: on to his link
  const spots: Spot[] = [];
  const lensAt = cue("s5", "بنصه") - 0.15;
  const link = cell(4, LINK_ROW);
  const linkClick = Math.max(cue("s6", "يفتح") + 0.05, cue("s6", "ورابط") + 0.75);
  spots.push({
    from: lensAt, to: linkClick + 0.05, rect: strip(0), radius: 10,
    moves: [
      { at: cue("s5", "ووقته") - 0.12, rect: strip(1) },
      { at: cue("s5", "ودرسه") - 0.12, rect: strip(2) },
      { at: cue("s5", "وشيخه") - 0.12, rect: strip(3) },
      { at: cue("s6", "ورابط") - 0.12, rect: link, dur: 0.5 },
    ],
  });
  clickAt(linkClick, { x: link.x + link.w * 0.55, y: link.y + link.h / 2 }, 0.55);
  // the link opens the lesson in the browser: the sheet goes; behind it the hits held, a new tab's blank, the lesson's
  // page at 0:17 (old → blank → new: v1 swapped the pages in one frame round the closing sheet's edges). The browser
  // is blank before the sheet starts to fade, so the sheet never fades over the hits' text.
  const switchAt = linkClick + 0.12;
  const closeAt = linkClick + 0.34;
  const FULL: Rect = { x: 0, y: 0, w: WW, h: WH };
  veils.push({ from: switchAt - 0.02, at: closeAt + 0.3, dur: 0.3, r: FULL, color: "#ffffff" });
  veils.push({ from: switchAt - 0.02, at: switchAt, dur: 0.16, r: FULL, src: RESULTS });
  patches.push({ from: patchFrom, to: switchAt, r: TOAST_R, src: RESULTS }, { from: patchFrom, to: switchAt, r: BUBBLE_R, src: RESULTS });
  wshow(switchAt, LESSON, LESSON);
  W.sheet = sheetAt;
  W.link = linkClick;
  W.close = closeAt;
  // ▶ on YouTube's thumbnail; the lesson's video from his words (the 8 s before them in the line cut)
  const playAt = S("@sheikh") - 0.42;
  clickAt(playAt, mid(PLAYER), 0.6);
  const runAt = playAt + 0.12;
  W.play = playAt;
  W.run = runAt;
  const video = (t: number) => (t < runAt ? null : Math.max(0, VOICE_FROM + (t - S("@sheikh")) + LEAD_YT - VIDEO_FROM));
  wcuts.sort((a, b) => a.at - b.at);
  return { wcuts, clicks, pkeys, wkeys, veils, patches, spots, W, video };
};
type Ed = ReturnType<typeof edit>;

/** The pointer on the computer's screen: each move one decided stroke (minimum jerk), then still; pressed on a click. */
const pointerAt = (ed: Ed, t: number) => {
  const keys: PointerKey[] = [];
  for (const p of [...ed.pkeys].sort((a, b) => a.t - b.t)) {
    const prev = keys[keys.length - 1];
    keys.push(Number.isNaN(p.x) ? { t: p.t, x: prev?.x ?? 0, y: prev?.y ?? 0 } : p);
  }
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].t <= t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  if (!b || t <= a.t) return { x: a.x, y: a.y };
  const u = settle((t - a.t) / (b.t - a.t));
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
};

/** The sheet as the file has it: the note, the bold headers, every hit's five cells (long text cut by the cell
 *  beside it, as a spreadsheet shows it), the row numbers and column letters, the cell last clicked outlined. */
const SheetWindow: React.FC<{ ed: Ed; t: number }> = ({ ed, t }) => {
  const { sheet: at, close } = { sheet: ed.W.sheet, close: ed.W.close };
  if (t < at - 0.05 || t > close + 0.4) return null;
  const inK = ease.outQuint(clamp((t - at) / 0.38));
  const outK = ease.inOut(clamp((t - close) / 0.3));
  const k = inK * (1 - outK);
  const scale = 0.955 + 0.045 * k;
  const selected = t >= ed.W.link ? cell(4, LINK_ROW) : cell(0, 1);
  const rows = SHEET.rows.slice(0, ROWS_SHOWN);
  const font = { fontFamily: `Arial, ${UI}`, fontSize: 25, color: "#1f2328" };
  return (
    <div
      style={{
        position: "absolute", left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, opacity: k,
        transform: `scale(${scale.toFixed(4)})`, transformOrigin: "50% 40%",
        borderRadius: 18, overflow: "hidden", background: "#ffffff",
        boxShadow: `0 30px 90px rgba(12, 32, 28, ${(0.28 * k).toFixed(3)}), 0 0 0 1.5px rgba(0,0,0,0.12)`,
      }}
    >
      {/* the window's bar: the file's name */}
      <div style={{ position: "absolute", left: 0, top: 0, width: WIN.w, height: TITLE_H, background: "#f4f5f5", borderBottom: "1.5px solid #dcdfe0", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", left: 26, top: TITLE_H / 2 - 9, display: "flex", gap: 14 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ width: 18, height: 18, borderRadius: 9, background: "#c9cdd0" }} />
          ))}
        </div>
        <div style={{ fontFamily: UI, fontSize: 25, color: "#3a4044", direction: "rtl" }}>{SHEET.file}</div>
      </div>
      {/* the column letters */}
      <div style={{ position: "absolute", left: 0, top: TITLE_H, width: WIN.w, height: HEAD_H, background: "#f6f7f7", borderBottom: "1.5px solid #d5d8da" }}>
        {COL_W.map((w, c) => (
          <div key={c} style={{ position: "absolute", left: colX(c) - WIN.x, top: 0, width: w, height: HEAD_H, borderLeft: "1px solid #dadddf", ...font, fontSize: 21, color: "#6a7075", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {LETTERS[c]}
          </div>
        ))}
      </div>
      {/* the rows */}
      {rows.map((row, i) => {
        const r = i + 1;
        const y = rowY(r) - WIN.y;
        const bold = r === 2;
        return (
          <React.Fragment key={r}>
            <div style={{ position: "absolute", left: WIN.w - ROWNUM_W, top: y, width: ROWNUM_W, height: ROW_H, background: "#f6f7f7", borderBottom: "1px solid #e1e3e5", borderLeft: "1.5px solid #d5d8da", ...font, fontSize: 20, color: "#6a7075", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {r}
            </div>
            {row.map((v, c) => {
              const x = colX(c) - WIN.x;
              const isLink = c === 4 && r > 2;
              // the note runs on over the empty cells beside it
              const width = r === 1 && c === 0 ? COL_W[0] + COL_W[1] : COL_W[c];
              if (r === 1 && c > 0) return <div key={c} style={{ position: "absolute", left: x, top: y, width: COL_W[c], height: ROW_H, borderBottom: "1px solid #e8eaeb", borderLeft: c === 1 ? "none" : "1px solid #e8eaeb" }} />;
              return (
                <div key={c} style={{ position: "absolute", left: r === 1 ? x - COL_W[1] : x, top: y, width, height: ROW_H, overflow: "hidden", borderBottom: "1px solid #e8eaeb", borderLeft: "1px solid #e8eaeb" }}>
                  <span
                    style={{
                      position: "absolute", right: 10, top: 0, lineHeight: `${ROW_H}px`, whiteSpace: "nowrap", direction: isLink ? "ltr" : "rtl",
                      ...font, fontWeight: bold ? 700 : 400, color: isLink ? "#1a5fb4" : font.color, textDecoration: isLink ? "underline" : "none",
                    }}
                  >
                    {v}
                  </span>
                </div>
              );
            })}
          </React.Fragment>
        );
      })}
      {/* the cell last clicked */}
      <div style={{ position: "absolute", left: selected.x - WIN.x - 1.5, top: selected.y - WIN.y - 1.5, width: selected.w + 3, height: selected.h + 3, border: "3px solid #1e7d5c", boxSizing: "border-box" }} />
    </div>
  );
};

/** The computer's screen: the take cut and held, its patches and veils, the sheet, the lens, the lesson's video, the
 *  pointer. */
const WebScreen: React.FC<{ ed: Ed; t: number }> = ({ ed, t }) => {
  const p = pointerAt(ed, t);
  const press = ed.clicks.reduce((m, c) => Math.max(m, 1 - Math.abs(t - c.at) / 0.12), 0);
  const pointerOut = ramp(t, ed.W.play + 0.35, 0.3);
  const v = ed.video(t);
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <Footage src={WB.file} cuts={ed.wcuts} t={t} w={WW} h={WH} />
      {ed.patches.map((pa, i) => (t >= pa.from && t < pa.to ? <Patch key={i} file={WB.file} time={pa.src} r={pa.r} sw={WW} sh={WH} /> : null))}
      <Veils file={WB.file} list={ed.veils} t={t} L={WL} />
      {v !== null && (
        <div style={{ position: "absolute", left: PLAYER.x, top: PLAYER.y, width: PLAYER.w, height: PLAYER.h, borderRadius: PLAYER_RADIUS, overflow: "hidden", opacity: ramp(t, ed.W.run, 0.25) }}>
          <PlayerVideo src={VIDEO} r={{ x: 0, y: 0, w: PLAYER.w, h: PLAYER.h }} at={v} />
        </div>
      )}
      <SheetWindow ed={ed} t={t} />
      <Spotlight list={ed.spots} t={t} />
      <Cursor x={p.x} y={p.y} size={POINTER} press={Math.max(0, press)} opacity={1 - pointerOut} />
    </div>
  );
};

/** The world: the laptop at its origin. (sx, sy): a point of its screen (web take px) shown at the frame's (ax, ay). */
const laptopAim = (W: number, H: number, sx: number, sy: number, s: number, ax: number, ay: number, extra: Partial<Pose> = {}): Partial<Pose> => ({
  x: -G.lidW / 2 + G.bezel + sx - (ax - W / 2) / s,
  y: -G.totalH / 2 + G.bezel + sy - (ay - H / 2) / s,
  z: 0, s, rx: 0, ry: 0, rz: 0, focus: 0, ...extra,
});

const useCamera = (tl: Timeline, ed: Ed, W: number, H: number, tall: boolean, t: number) => {
  const { S } = tl;
  const top = tall ? 470 : 300;
  const avail = H - top - (tall ? 50 : 30);
  const fitW = (wpx: number) => Math.min(0.98, (W * 0.94) / wpx);
  const at = (k: number) => top + avail * k;
  const OPEN = (extra = {}) => laptopAim(W, H, WW / 2, WH / 2 + 60, (W * 0.8) / G.lidW, W / 2, at(0.48), extra);
  // (a landscape screen in a tall frame: close enough that the screen fills the frame under the words, part of its
  // width at a time, the camera moving across it as the picture's subject moves)
  const z = (s9: number, s45: number) => (tall ? s9 : s45);
  // the search: its field (the query grows from its right end) over the top of the panel
  const SEARCH = laptopAim(W, H, 1300, 420, z(0.9, 0.62), W / 2, at(0.36));
  const FIELD = laptopAim(W, H, 1500, 420, z(1.35, 0.95), W / 2, at(0.36));
  // the hits (from their right, where each starts), then «تحميل النتائج» at their left with the first ones
  const HITS = laptopAim(W, H, 1400, 700, z(1.0, 0.75), W / 2, at(0.5));
  const EXPORT = laptopAim(W, H, 640, 560, z(1.1, 0.8), W / 2, at(0.45));
  // the sheet whole, then across its columns (right to left) as they are named, two at a time, then his link
  const SHEET_ALL = laptopAim(W, H, WW / 2, WH / 2 + 20, fitW(2020), W / 2, at(0.47));
  const SHEET_Y = (rowY(1) + WIN.y + WIN.h) / 2;
  const across = (cx: number) => laptopAim(W, H, cx, SHEET_Y, z(1.2, 0.85), W / 2, at(0.5));
  const AB = across(1560);
  const CD = across(870);
  const LINK = across(440);
  // the lesson's player
  const LESSON = laptopAim(W, H, PLAYER.x + PLAYER.w / 2, PLAYER.y + PLAYER.h / 2 + 80, z(1.0, 0.85), W / 2, at(0.45));
  const { W: K } = ed;
  const key = (time: number, pose: object, hold = false) => ({ t: time, pose, hold });
  const cue = tl.cue;
  return path([
    key(0, OPEN({ ry: 7, rx: 2 })),
    key(0.8, OPEN(), true),
    key(K.search - 0.9, OPEN(), true),
    key(K.search + 0.35, SEARCH, true),
    key(K.type - 0.1, FIELD, true),
    key(K.typed + 0.1, FIELD, true),
    key(K.results + 0.55, HITS, true),
    key(K.export - 0.9, HITS, true),
    key(K.export - 0.2, EXPORT, true),
    key(K.sheet - 0.05, EXPORT, true),
    key(K.sheet + 0.6, SHEET_ALL, true),
    key(cue("s5", "بنصه") - 0.45, SHEET_ALL, true),
    key(cue("s5", "بنصه") + 0.15, AB, true),
    key(cue("s5", "ودرسه") - 0.4, AB, true),
    key(cue("s5", "ودرسه") + 0.15, CD, true),
    key(cue("s6", "ورابط") - 0.35, CD, true),
    key(cue("s6", "ورابط") + 0.3, LINK, true),
    key(K.close + 0.05, LINK, true),
    key(K.close + 0.75, LESSON, true),
    key(S("cta") - 0.8, LESSON, true),
    key(S("cta") + 0.25, { ...OPEN(), s: (OPEN().s ?? 0.4) * 0.5 }),
  ])(t);
};

const CAPTIONS: Record<string, string> = {
  s1: "تكتب خطبة أو درسًا؟",
  s2: "ابحث عن موضوعك في دروس العلماء،",
  s3: "ثم اضغط «تحميل النتائج»،",
  s4: "فتجدها في جدول واحد:",
  s5: "كل موضع بنصه، ووقته، ودرسه، وشيخه،",
  s6: "ورابط يفتح الدرس من اللحظة نفسها.",
  "@sheikh": "ما زال جبريل يوصيني بالجار، حتى ظننتُ أنه سيورِّثه.",
};

export const Feature12: React.FC<{ shape: Shape; debug?: boolean }> = ({ shape, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const tl = f12Timeline();
  const tall = shape === "9x16";
  const u = W / 1080;
  const ed = edit(tl);
  const cam = useCamera(tl, ed, W, H, tall, t);
  const band = tall ? 360 : 230 + 90 * (1 - ramp(t, tl.S("s1"), 0.5));
  const out = ramp(t, tl.S("cta") - 0.5, 0.7, ease.in);
  const lines = { t, top: (tall ? 110 : 44) * u, size: (tall ? 62 : 50) * u, width: W - 120 * u, captions: CAPTIONS };
  const noEdit = { taps: [], scrolls: [], keys: [] } as unknown as Edit;
  return (
    <AbsoluteFill style={{ background: "#e6efe9", overflow: "hidden" }}>
      <Wall t={t} wall={1} patch={1} W={W} H={H} drift={-t * 7} />
      <AbsoluteFill style={{ opacity: 1 - out }}>
        <World cam={cam} W={W} H={H} f={F}>
          <Obj x={0} y={0} z={0} w={G.lidW} h={G.totalH}>
            <Laptop screenW={WW} shadow={1.1}>
              <WebScreen ed={ed} t={t} />
            </Laptop>
          </Obj>
        </World>
      </AbsoluteFill>
      <TopVeil H={H} band={band} opacity={(tall ? ramp(t, tl.S("s1") - 0.6, 0.6) : ramp(t, 0.8, 0.35)) * (1 - ramp(t, tl.S("cta") - 0.6, 0.5))} />
      <Title name="نتائج بحثك في جدول" t={t} until={tl.S("s1")} top={(tall ? 120 : 60) * u} u={u} />
      <Lines tl={tl} ids={["s1", "s2", "s3", "s4", "s5", "s6", "@sheikh"]} sheikh="@sheikh" linger={{ "@sheikh": 1.0 }} {...lines} />
      <EndCard tl={tl} t={t} shape={shape} u={u} />
      <PhoneAudio
        tl={tl}
        ed={noEdit}
        src={(id) => (id === "cta" ? "audio/vo/cta/ar/cta.wav" : id.startsWith("@") ? `audio/inserts/f12/${id.slice(1)}.wav` : `audio/vo/f12/ar/${id}.wav`)}
        extra={[
          ...ed.clicks.map((c) => ({ t: c.at - 0.02, name: "trackpad", vol: 0.2 })),
          ...ed.wkeys.map((kt, i) => ({ t: kt - 0.01, name: `key${(i % 3) + 1}`, vol: 0.07 })),
        ]}
      />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 30, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} web {takeTime(ed.wcuts, t).toFixed(2)}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const feature12Duration = () => f12Timeline().duration;
export const feature12Edit = () => edit(f12Timeline());
