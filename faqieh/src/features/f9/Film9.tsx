import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import take from "../../data/f9-take.json";
import web from "../../data/f9-web.json";
import voCta from "../../data/vo-cta-ar.json";
import voF9 from "../../data/vo-f9-ar.json";
import { loadFonts } from "../../lib/fonts";
import { clamp, ease, ramp } from "../../lib/motion";
import { buildTimeline, type Plan, type Timeline, type VoClip } from "../../lib/timeline";
import { Cursor } from "../../parts/Cursor";
import { AndroidPhone, IPhone, Laptop, laptopGeometry } from "../../parts/devices";
import { Wall } from "../../v2/scenes/Room";
import { Obj, path, type Pose, settle, World } from "../../v2/world";
import { type Cut, cutAt, EndCard, Footage, Lines, Push, pushShift, type Shape, takeTime, Title, TopVeil } from "../parts";
import { aim, editor, kit, type Layout, PhoneAudio, PlayerVideo, type Rect, rowsShot, type Spot, Spotlight, Still, tabShot, type Take, Touches, Veils } from "../phone";

// Feature film 9, «من الحاسوب إلى الهاتف» (docs/script-features.md, 2026-12-09): أحمد النقيب (Egypt), «3 | تفسير سورة
// الإنسان» (faqieh.com media 316495). Two takes recorded on 2026-12-09 after faqieh-web-app #590 was deployed (the web
// player saves its place on pause): on the computer (capture/web/record.sh f9: a real Chromium at 1440 × 900 CSS px,
// 1.5×, on a virtual screen, 60 fps; tmp/f10/webtake.py → src/data/f9-web.json), the lesson studied from 1:28, a note
// «القليل الدائم خير من الكثير المنقطع» written on the 1:37 line, paused at 2:01; on the iPhone (capture/ios
// test25F9Phone; take2.py f9 ios-f9-take, mask_change.py f9 348 1026), مساحتي offering it at «2:01 من 58:00»,
// «متابعة الاستماع», played on from 2:01, «ابدأ الدراسة», «أدوات الدرس», «الملاحظات»: the note. The iPhone's watching
// page shows a real viewer's YouTube comment: covered by the film's own (capture/ios/render_comment.mjs /ar/media/316495
// -f9, public/features/f9/comment.png). The end: the same account on an Android phone (capture/android
// android-myspace-f9: مساحتي, the lesson where the phone left it).

const T = take as unknown as Take;
const k = kit(T);
type WebTake = { file: string; fps: number; duration: number; size: number[]; marks: Record<string, number>; box: Record<string, number[]>; keys: number[] };
const WB = web as unknown as WebTake;
const SW = 1206;
const SH = 2622;
const FRAME = SW * 0.035;
const F = 1800;
const L: Layout = { SW, SH, LEAD: 0.32, RISE: 0.42, FIXED: [[0, 150], [2290, 2622]], GLASS_TOP: 1456, KB_TOP: 1630, PAGE: "#ffffff" };
const PUSH = 0.5;

/** The iPhone (capture px, measured on the take's frames). */
const PLAYER: Rect = { x: 0, y: 348, w: 1206, h: 678 };
const PILL_TOP = 2372;
const PAGE: Rect = { x: 0, y: L.FIXED[0][1], w: SW, h: PILL_TOP - L.FIXED[0][1] };
/** مساحتي chosen, the page still loading under a settled bar (its pill glides 10.0–10.4, the page comes at 10.78) */
const BAR_CLEAN = 10.6;
/** the resume card's «2:01 من 58:00» and YouTube's «2:01 / 58:00» once played (take 37.25), as pills */
const RESUME_AT: Rect = { x: 398, y: 1048, w: 244, h: 76 };
const YT_TIME: Rect = { x: 852, y: 680, w: 268, h: 76 };
/** the lesson's watching page: the comments card the app shows (a real viewer's) and the film's own in its place */
const COMMENT: Rect = { x: 36, y: 1707, w: 1134, h: 297 };
const BELOW_PLAYER: Rect = { x: 0, y: PLAYER.y + PLAYER.h, w: SW, h: PILL_TOP - (PLAYER.y + PLAYER.h) };
/** «أدوات الدرس»: its sheet's card from row 820 (over the player's foot), the page and player under it at 0.59 */
const TOOLS_TOP = 820;
const DIM = 0.41;
const SHEET_IN = 0.45;
const SHEET_OUT = 0.3;
/** «الملاحظات»: the note written on the computer, whole (its words, its line, its actions and «1:37») */
const NOTE: Rect = { x: 30, y: 1214, w: 1146, h: 452 };

/** The lesson's video for the iPhone's player (public/video/lesson-316495-100.mp4 starts at 100 s). */
const VIDEO = "video/lesson-316495-100.mp4";
const VIDEO_FROM = 100;
/** where the iPhone takes it up: the computer paused at 120.6 (2:01) */
const RESUME_FROM = 120.6;

/** The computer (web take px: 2160 × 1350, CSS px × 1.5). */
const WW = 2160;
const WH = 1350;
const G = laptopGeometry(WW);
/** the laptop in the world: to the iPhone's right (the move from it to the phone reads right to left) */
const LX = 2950;
const LY = 0;
/** the YouTube player's clock once paused (web 43.2): «2:01 / 57:59» */
const WEB_TIME: Rect = { x: 1728, y: 498, w: 158, h: 60 };
const POINTER = 40;

/** The Android phone at the end (capture/raw/android-myspace-f9.png, 1080 × 2400). */
const ANDROID = "features/f9/android-myspace.png";
const AW = 1140;
const AH = AW * (2400 / 1080);

export const F9_PLAN: Plan = [
  // (each line's pause before it)
  ["s1", 2.2], // the feature's name over the computer: the lesson studying; «ابدأ الدرس على حاسوبك»: ▶, it plays
  ["s2", 1.3], // it reaches the 1:37 line; «واكتب فائدتك على سطرها»: the line, «ملاحظة», the note typed, saved
  ["s3", 6.75], // (the note typed, saved; paused at 2:01, lifted) to the iPhone: close on the tab bar, مساحتي, «2:01»
  ["s4", 0.55], // the lesson pushed in; ▶: YouTube's «2:01 / 58:00», lifted; it plays on
  ["s5", 0.5], // «ابدأ الدراسة»; «أدوات الدرس»; «الملاحظات»: the note, lifted
  ["s6", 0.9], // out to the computer, the iPhone and an Android phone: one account
  ["cta", 1.3],
];
const END_HOLD = 2.4;
export const f9Timeline = (): Timeline =>
  buildTimeline("feature-9-ar", "ar", { ...(voF9 as Record<string, VoClip>), cta: (voCta as Record<string, VoClip>).cta }, F9_PLAN, END_HOLD);

type Click = { at: number; x: number; y: number };
type PointerKey = { t: number; x: number; y: number };

const wbox = (name: string): Rect => {
  const [x, y, w, h] = WB.box[name] ?? [0, 0, 0, 0];
  return { x, y, w, h };
};
const wmid = (name: string) => {
  const b = wbox(name);
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
};

const edit = (tl: Timeline) => {
  const { S, E, cue } = tl;
  // ---------------------------------------------------------------- the computer
  const wcuts: Cut[] = [];
  const wshow = (at: number, from: number, until?: number, xf?: number, rate?: number) => wcuts.push({ at, from, until, xf, rate });
  const clicks: Click[] = [];
  const pkeys: PointerKey[] = [];
  const wkeys: number[] = [];
  const M = WB.marks;
  const W: Record<string, number> = {};
  // the pointer goes to a target in one stroke, arriving 0.12 s before it clicks there
  const clickAt = (at: number, p: { x: number; y: number }, travel = 0.5) => {
    pkeys.push({ t: at - 0.12 - travel, x: NaN, y: NaN }, { t: at - 0.12, x: p.x, y: p.y });
    clicks.push({ at, x: p.x, y: p.y });
  };

  // the lesson studying, its player YouTube's thumbnail (web 2.5)
  wshow(0, M.open, M.open);
  pkeys.push({ t: 0, x: 1380, y: 900 });
  // «ابدأ الدرس على حاسوبك»: ▶; the player's own loading (a white flash, then black: web 5.0–8.3) cut, the video in
  const playAt = cue("s1", "ابدأ") + 0.05;
  clickAt(playAt, wmid("play"));
  wshow(playAt + 0.28, 8.75, undefined, 0.3);
  W.play = playAt;
  // it plays on to the 1:37 line (jumped: web 17.9, the line lit at 18.4)
  const jumpAt = playAt + 1.75;
  wshow(jumpAt, 17.9, undefined, 0.35);
  // «واكتب فائدتك على سطرها»: the line, its bar (at 21.88), «ملاحظة», the note's dialog (its rise 24.57–24.73)
  const lineAt = Math.max(cue("s2", "واكتب") + 0.15, jumpAt + 1.05);
  clickAt(lineAt, wmid("line"));
  wshow(lineAt, M.line, undefined, 0.15);
  const noteAt = lineAt + 0.8;
  clickAt(noteAt, wmid("note"), 0.35);
  // (the dialog's dim and card were recorded arriving in a frame or two, 24.57–24.73: dissolved in over 0.2 s)
  wshow(noteAt, M.note, 24.55);
  wshow(noteAt + 0.36, 24.78, undefined, 0.2);
  const editorAt = noteAt + 0.8;
  clickAt(editorAt, wmid("editor"), 0.35);
  wshow(editorAt, M.editor, M.editor + 0.4);
  // typed a letter at a time (each letter's own frame; recorded 0.14 s apart, shown at a person's pace)
  const typeAt = editorAt + 0.35;
  let f = typeAt;
  WB.keys.forEach((kt, i) => {
    const next = WB.keys[i + 1];
    const shown = next !== undefined ? Math.min(kt + 0.1, next - 0.02) : kt + 0.1;
    wshow(f, shown, shown);
    wkeys.push(f);
    f += 0.052 + [0, 0.01, -0.006, 0.005, -0.008][i % 5] + (i + 1 < WB.keys.length && i % 6 === 5 ? 0.018 : 0);
  });
  const typed = f;
  pkeys.push({ t: typeAt, x: wmid("editor").x + 300, y: wmid("editor").y + 170 });
  // «حفظ الملاحظة»: the dialog goes (35.93), «حُفظت الملاحظة»
  const saveAt = typed + 0.4;
  clickAt(saveAt, wmid("save"), 0.4);
  // (the dialog was recorded going in about a frame at 35.93: dissolved out over 0.22 s onto the page after)
  wshow(saveAt, M.save, 35.9);
  wshow(saveAt + 0.4, 36.12, 37.2, 0.22);
  // paused on the player: YouTube's own bar, «2:01 / 57:59» (lifted)
  const pauseAt = saveAt + 1.0;
  clickAt(pauseAt, { x: wmid("pause").x + 140, y: wmid("pause").y + 60 }, 0.55);
  wshow(pauseAt, M.pause, M.pause + 1.2);
  W.pause = pauseAt;
  const spots: Spot[] = [];
  const webSpots: Spot[] = [{ from: pauseAt + 0.4, to: pauseAt + 1.35, rect: WEB_TIME, radius: WEB_TIME.h / 2 }];
  W.line = lineAt;
  W.type = typeAt;
  W.save = saveAt;

  // ---------------------------------------------------------------- the iPhone
  const ed = editor(k, L);
  const { show, tap, veils, K } = ed;
  const pushes: { at: number; under: number; over: number }[] = [];
  const home = k.before("myspace", 0.6);
  show(0, home, home);
  // «ثم افتح «مساحتي» على هاتفك»: close on the tab bar, مساحتي (the page: old, blank, new, its loading logo cut)
  const spaceAt = cue("s3", "مساحتي") - 0.3;
  const space = k.rest(k.mark("myspace") + 0.9);
  tap("myspace", spaceAt, 0, { from: home, to: space });
  veils.push({ from: spaceAt - 0.02, at: spaceAt + 0.14, dur: 0.3, r: PAGE, color: L.PAGE });
  veils.push({ from: spaceAt - 0.02, at: spaceAt, dur: 0.14, r: PAGE, src: home });
  const bar = { at: spaceAt - 0.01, from: k.start("myspace") - 0.01 };
  K.space = spaceAt;
  // where the computer left it, lifted; «واضغط «متابعة الاستماع»»: the lesson pushed in (drawn: the app slides in a
  // page still loading), on YouTube's thumbnail
  const resumeAt = Math.max(cue("s3", "متابعة") - 0.05, spaceAt + 2.5);
  spots.push({ from: spaceAt + 1.3, to: resumeAt - 0.5, rect: RESUME_AT, radius: RESUME_AT.h / 2 });
  // (the page as it waits for ▶, YouTube's thumbnail in its player: v3 took 27.3, the player still black, loading)
  const facade = k.before("play", 0.6);
  tap("resume", resumeAt, "hold", { from: space });
  ed.early("resume", 0.3);
  pushes.push({ at: resumeAt + 0.02, under: space, over: facade });
  show(resumeAt + 0.02 + PUSH, facade, facade);
  K.resume = resumeAt;
  // «فيكمل الدرس من الدقيقة نفسها»: ▶ — YouTube's bar at «2:01 / 58:00» (held, lifted), then it plays on (the lesson's
  // own video in the player, the bar gone)
  const playAt2 = Math.max(S("s4") + 0.05, resumeAt + PUSH + 0.45);
  const CTRL = 37.25;
  tap("play", playAt2, 0, { from: facade, to: CTRL, xf: 0.12 });
  spots.push({ from: playAt2 + 0.3, to: E("s4") + 0.1, rect: YT_TIME, radius: YT_TIME.h / 2 });
  const playing = k.rest(k.mark("start-study") - 1.5);
  const runAt = E("s4") + 0.2;
  show(runAt, playing, playing);
  K.play = playAt2;
  K.run = runAt;
  // «واضغط «ابدأ الدراسة»»: the page under the player studying (dissolved: the player stays), the 2:02 line lit
  const studyAt = Math.max(cue("s5", "ابدأ") + 0.05, runAt + 0.5);
  const study = k.rest(k.mark("start-study") + 0.6, 4, 0.25);
  tap("start-study", studyAt, 0, { from: playing, to: study });
  // (old → the page's blank → new, never two pages of text through each other)
  veils.push({ from: studyAt - 0.02, at: studyAt + 0.16, dur: 0.3, r: BELOW_PLAYER, color: L.PAGE });
  veils.push({ from: studyAt - 0.02, at: studyAt, dur: 0.14, r: BELOW_PLAYER, src: playing });
  K.study = studyAt;
  // «وفي «أدوات الدرس»»: its sheet rising (drawn), «الملاحظات»: the sheet down on the note (drawn)
  const toolsAt = Math.max(cue("s5", "أدوات") - 0.1, studyAt + 0.75);
  tap("tools", toolsAt, "hold", { from: study });
  ed.early("tools", 0.28);
  const riseAt = toolsAt + 0.2;
  const toolsUp = k.rest(k.mark("tools") + 1.0);
  show(riseAt + SHEET_IN, toolsUp, toolsUp);
  const notesAt = Math.max(cue("s5", "تجد") - 0.05, riseAt + SHEET_IN + 0.5);
  tap("notes", notesAt, "hold", { from: toolsUp });
  ed.early("notes", 0.12);
  const downAt = notesAt + 0.28;
  const notes = k.rest(k.mark("notes") + 1.2);
  show(downAt - 0.012, notes, notes);
  spots.push({ from: downAt + SHEET_OUT + 0.2, to: S("s6") + 0.35, rect: NOTE, radius: 44 });
  K.tools = toolsAt;
  K.notes = notesAt;

  // the iPhone's video: from 2:01 when played, at the lesson's own pace
  const video = (t: number) => (t < runAt ? null : Math.max(0, RESUME_FROM + 0.9 + (t - runAt) - VIDEO_FROM));
  const done = ed.done();
  wcuts.sort((a, b) => a.at - b.at);
  return {
    ...done, spots, webSpots, pushes, video, bar, wcuts, clicks, pkeys, wkeys, W,
    sheet: { riseAt, toolsUp, downAt, notes }, facade, playing, study, runAt, studyAt, resumeAt, ctrl: CTRL,
  };
};
type Ed = ReturnType<typeof edit>;

/** The pointer on the computer's screen: each move one decided stroke (minimum jerk), then still; pressed on a click. */
const pointerAt = (ed: Ed, t: number) => {
  // resolve NaN starts (a stroke starts from where the pointer is)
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

/** The computer's screen: its take cut and held, the pointer, its lifted spot. */
const WebScreen: React.FC<{ ed: Ed; t: number; still?: number }> = ({ ed, t, still }) => {
  const p = pointerAt(ed, t);
  const press = ed.clicks.reduce((m, c) => Math.max(m, 1 - Math.abs(t - c.at) / 0.12), 0);
  const cuts = still !== undefined ? [{ at: 0, from: still, until: still }] : ed.wcuts;
  const pointerOut = ramp(t, ed.W.pause + 1.5, 0.3);
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <Footage src={WB.file} cuts={cuts} t={t} w={WW} h={WH} />
      {still === undefined && <Spotlight list={ed.webSpots} t={t} />}
      {still === undefined && <Cursor x={p.x} y={p.y} size={POINTER} press={Math.max(0, press)} opacity={1 - pointerOut} />}
    </div>
  );
};

/** «أدوات الدرس»'s sheet, drawn both ways (the app's rise and fall were recorded unevenly): rising over the page as it
 *  was, up (its part over the player redrawn over the lesson's video), going down over the notes. */
const ToolsSheet: React.FC<{ ed: Ed; t: number }> = ({ ed, t }) => {
  const { riseAt, toolsUp, downAt } = ed.sheet;
  if (t < riseAt || t >= downAt + SHEET_OUT) return null;
  const up = ease.outQuint(clamp((t - riseAt) / SHEET_IN));
  const down = t >= downAt - 0.012 ? ease.inOut(clamp((t - downAt) / SHEET_OUT)) : 0;
  const p = up * (1 - down);
  const dy = t < riseAt + SHEET_IN ? (SH - TOOLS_TOP + 40) * (1 - up) : (SH - TOOLS_TOP + 40) * down;
  const settled = t >= riseAt + SHEET_IN && t < downAt - 0.012;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, overflow: "hidden", pointerEvents: "none" }}>
      {/* the dim over the player (the video drawn over the take) and, while moving, the page */}
      <div style={{ position: "absolute", left: 0, top: PLAYER.y, width: SW, height: (settled ? PLAYER.y + PLAYER.h : PILL_TOP) - PLAYER.y, background: `rgba(0,0,0,${(DIM * p).toFixed(3)})` }} />
      {settled ? (
        <Still file={T.file} time={toolsUp} top={TOOLS_TOP} bottom={PLAYER.y + PLAYER.h} sw={SW} sh={SH} />
      ) : (
        <Still file={T.file} time={toolsUp} top={TOOLS_TOP} bottom={SH} dy={dy} sw={SW} sh={SH} />
      )}
    </div>
  );
};

/** Where a page pushed in is (its x offset, capture px), or 0 once in; null before. */
const pushX = (at: number, t: number) => (t < at ? null : t < at + PUSH ? -(1 - pushShift(t, at, PUSH)) * SW : 0);

/** The world's poses. The iPhone is at the origin (the phone films' aim/rowsShot); the laptop at (LX, LY). */
const laptopAim = (W: number, H: number, sx: number, sy: number, s: number, ax: number, ay: number): Partial<Pose> => ({
  x: LX - G.lidW / 2 + G.bezel + sx - (ax - W / 2) / s,
  y: LY - G.totalH / 2 + G.bezel + sy - (ay - H / 2) / s,
  z: 0, s, rx: 0, ry: 0, rz: 0, focus: 0,
});

/** The end: the laptop above, the two phones in front of its lower corners (world positions per object). */
const finale = (t: number, tl: Timeline) => ramp(t, tl.S("s6") - 0.15, 1.1, ease.inOut);
const place = (q: number) => ({
  laptop: { x: LX + (0 - LX) * q, y: LY + (-1050 - LY) * q },
  iphone: { x: 760 * q, y: 760 * q },
  android: { x: -760, y: 760 },
});

const useCamera = (tl: Timeline, ed: Ed, W: number, H: number, tall: boolean, t: number) => {
  const { S } = tl;
  const top = tall ? 470 : 300;
  const rows = rowsShot(SW, SH, W, H, top, tall ? 50 : 30);
  const P = <A,>(a: A, b: A) => (tall ? a : b);
  const avail = H - top - (tall ? 50 : 30);
  // the computer: the whole laptop, then close on the player, the transcript's line, the dialog, the player's bar
  const fitW = (wpx: number) => Math.min(0.98, (W * 0.94) / wpx);
  const PLAYER_SHOT = laptopAim(W, H, 1467, 430, fitW(1000), W / 2, top + avail * 0.38);
  // (4:5: the line lower, so the frame's foot is still inside the screen; at 0.42 the screen's black lower bezel
  // lay along the frame's foot as a bar, the laptop's base below it out of frame)
  const LINE_SHOT = laptopAim(W, H, 640, 760, fitW(1000), W / 2, tall ? top + avail * 0.42 : 790);
  const DIALOG = laptopAim(W, H, 1080, 640, fitW(900), W / 2, top + avail * 0.42);
  const TIME = laptopAim(W, H, 1600, 470, fitW(760), W / 2, top + avail * 0.4);
  // the iPhone
  const HOME = P(rows(150, 2622), rows(300, 2400));
  const TABBAR = tall ? tabShot(SW, SH, W, H, tall) : aim(SW, SH, W, H, SW / 2, 2468, 1020 / 1352, W / 2, 1240);
  const SPACE = P(rows(150, 1300), rows(200, 1300));
  const WATCH = P(rows(348, 1500), rows(348, 1300));
  const STUDY = P(rows(348, 2372), rows(348, 2100));
  const NOTES = P(rows(348, 1900), rows(348, 1750));
  // the end: everything
  // (the laptop's top to the phones' feet, centred in the band under the words)
  const allTop = -1050 - G.totalH / 2;
  const allBottom = 760 + (SH + FRAME * 2) / 2;
  const allS = Math.min((W * 0.94) / (760 * 2 + AW + 120), (avail * 0.96) / (allBottom - allTop));
  const ALL: Partial<Pose> = { x: 0, y: (allTop + allBottom) / 2 - (top + avail / 2 - H / 2) / allS, z: 0, s: allS, rx: 0, ry: 0, rz: 0, focus: 0 };
  const { K, W: Wk } = ed;
  const key = (time: number, pose: object, hold = false) => ({ t: time, pose, hold });
  const OPEN = (extra = {}) => ({ ...laptopAim(W, H, WW / 2, WH / 2 + 60, (W * 0.8) / G.lidW, W / 2, top + avail * 0.48), ...extra });
  return path([
    key(0, OPEN({ ry: 7, rx: 2 })),
    key(0.8, OPEN(), true),
    key(1.25, OPEN(), true),
    // (v1 had a key at S(s1) − 0.1 after one at play − 0.75: out of order, a one-frame jump at 1.5 s)
    key(Wk.play - 0.2, PLAYER_SHOT, true),
    key(Wk.line - 1.0, PLAYER_SHOT, true),
    key(Wk.line - 0.35, LINE_SHOT, true),
    key(Wk.type - 0.85, LINE_SHOT, true),
    key(Wk.type - 0.2, DIALOG, true),
    key(Wk.save + 0.5, DIALOG, true),
    key(Wk.pause - 0.25, TIME, true),
    key(Wk.pause + 1.4, TIME, true),
    // over to the iPhone, its home; close on the tab bar for مساحتي, then out to its page
    key(K.space - 0.95, HOME, true),
    key(K.space - 0.2, TABBAR, true),
    key(K.space + 0.4, TABBAR, true),
    key(K.space + 1.2, SPACE, true),
    key(K.resume - 0.05, SPACE, true),
    key(K.resume + 0.7, WATCH, true),
    key(K.study - 0.05, WATCH, true),
    key(K.study + 0.6, STUDY, true),
    key(K.notes + 0.25, STUDY, true),
    key(K.notes + 0.9, NOTES, true),
    key(S("s6") - 0.2, NOTES, true),
    key(S("s6") + 1.0, ALL, true),
    key(S("cta") - 0.8, ALL, true),
    key(S("cta") + 0.25, { ...ALL, s: (ALL.s ?? 0.3) * 0.5 }),
  ])(t);
};

const CAPTIONS: Record<string, string> = {
  s1: "ابدأ الدرس على حاسوبك،",
  s2: "واكتب فائدتك على سطرها،",
  s3: "ثم افتح «مساحتي» على هاتفك، واضغط «متابعة الاستماع»،",
  s4: "فيُكمل الدرس من الدقيقة نفسها،",
  s5: "واضغط «ابدأ الدراسة»، وفي «أدوات الدرس» تجد فائدتك.",
  s6: "حساب واحد، على الحاسوب وآيفون وأندرويد.",
};

export const Feature9: React.FC<{ shape: Shape; debug?: boolean }> = ({ shape, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const tl = f9Timeline();
  const tall = shape === "9x16";
  const u = W / 1080;
  const ed = edit(tl);
  const cam = useCamera(tl, ed, W, H, tall, t);
  const band = tall ? 360 : 230 + 90 * (1 - ramp(t, tl.S("s1"), 0.5));
  const phoneOut = ramp(t, tl.S("cta") - 0.5, 0.7, ease.in);
  const S = { file: T.file, L };
  const now = takeTime(ed.beats, t);
  const q = finale(t, tl);
  const pos = place(q);
  const px = pushX(ed.resumeAt + 0.02, t);
  // the film's own comment where the app shows a real viewer's: on the watching page from its push until the page
  // under the player studies
  const commentOn = px !== null && t < ed.studyAt + 0.4;
  const commentOpacity = 1 - ramp(t, ed.studyAt, 0.14, ease.inOut);
  const ctrlFade = 1 - ramp(t, ed.runAt, 0.3, ease.inOut);
  const lines = { t, top: (tall ? 110 : 44) * u, size: (tall ? 62 : 50) * u, width: W - 120 * u, captions: CAPTIONS };
  const webStill = t >= tl.S("s3") ? WB.marks.end - 0.5 : undefined;
  return (
    <AbsoluteFill style={{ background: "#e6efe9", overflow: "hidden" }}>
      <Wall t={t} wall={1} patch={1} W={W} H={H} drift={-t * 7} />
      <AbsoluteFill style={{ opacity: 1 - phoneOut }}>
        <World cam={cam} W={W} H={H} f={F}>
          {/* the Android phone, only at the end, behind the others */}
          {q > 0 && (
            <Obj x={pos.android.x} y={pos.android.y} z={0} w={AW + 60} h={AH + 60} opacity={q}>
              <AndroidPhone w={AW} h={AH} shadow={1.1}>
                <Img src={staticFile(ANDROID)} style={{ width: AW, height: AH, display: "block" }} />
              </AndroidPhone>
            </Obj>
          )}
          <Obj x={pos.laptop.x} y={pos.laptop.y} z={0} w={G.lidW} h={G.totalH}>
            <Laptop screenW={WW} shadow={1.1}>
              <WebScreen ed={ed} t={t} still={webStill} />
            </Laptop>
          </Obj>
          <Obj x={pos.iphone.x} y={pos.iphone.y} z={0} w={SW + FRAME * 2} h={SH + FRAME * 2}>
            <IPhone w={SW} shadow={1.2}>
              <Footage src={T.file} cuts={ed.beats} t={t} w={SW} h={SH} />
              <Veils {...S} list={ed.veils} t={t} />
              {ed.pushes.map((p, i) => (
                <Push key={i} src={T.file} t={t} at={p.at} dur={PUSH} under={p.under} over={p.over} w={SW} h={SH} fixed={[L.FIXED[0]]} />
              ))}
              {commentOn && (
                <Img src={staticFile("features/f9/comment.png")} style={{ position: "absolute", left: COMMENT.x + (px ?? 0), top: COMMENT.y, width: COMMENT.w, height: COMMENT.h, opacity: commentOpacity }} />
              )}
              {ed.video(t) !== null && <PlayerVideo src={VIDEO} r={PLAYER} at={ed.video(t)} opacity={1 - ctrlFade} />}
              <ToolsSheet ed={ed} t={t} />
              {t >= ed.bar.at && (
                <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, clipPath: `inset(${PILL_TOP}px 0 0 0)` }}>
                  <Footage src={T.file} cuts={[{ at: ed.bar.at, from: ed.bar.from, until: BAR_CLEAN }]} t={t} w={SW} h={SH} />
                </div>
              )}
              <Spotlight list={ed.spots} t={t} />
              <Touches k={k} taps={ed.taps} t={t} />
            </IPhone>
          </Obj>
        </World>
      </AbsoluteFill>
      <TopVeil H={H} band={band} opacity={(tall ? ramp(t, tl.S("s1") - 0.6, 0.6) : ramp(t, 0.8, 0.35)) * (1 - ramp(t, tl.S("cta") - 0.6, 0.5))} />
      {/* (4:5: the name leaves at 1.8 s, before the laptop rising under it reaches its line, ~1.9 s; in 9:16 it has room) */}
      <Title name="من الحاسوب إلى الهاتف" t={t} until={tall ? tl.S("s1") : 1.8} top={(tall ? 120 : 60) * u} u={u} />
      <Lines tl={tl} ids={["s1", "s2", "s3", "s4", "s5", "s6"]} linger={{ s6: 1.0 }} {...lines} />
      <EndCard tl={tl} t={t} shape={shape} u={u} />
      <PhoneAudio
        tl={tl}
        ed={ed}
        src={(id) => (id === "cta" ? "audio/vo/cta/ar/cta.wav" : `audio/vo/f9/ar/${id}.wav`)}
        extra={[
          ...ed.clicks.map((c) => ({ t: c.at - 0.02, name: "trackpad", vol: 0.2 })),
          ...ed.wkeys.map((kt, i) => ({ t: kt - 0.01, name: `key${(i % 3) + 1}`, vol: 0.07 })),
        ]}
      />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 30, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} cut {cutAt(ed.beats, t)} src {now.toFixed(2)} web {takeTime(ed.wcuts, t).toFixed(2)}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const feature9Duration = () => f9Timeline().duration;
export const feature9Edit = () => edit(f9Timeline());
