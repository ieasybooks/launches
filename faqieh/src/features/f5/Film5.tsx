import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import take from "../../data/f5b-take.json";
import voF5 from "../../data/vo-f5-ar.json";
import voCta from "../../data/vo-cta-ar.json";
import { loadFonts } from "../../lib/fonts";
import { clamp, ease, ramp } from "../../lib/motion";
import { buildTimeline, type Plan, type Timeline, type VoClip } from "../../lib/timeline";
import { AndroidPhone, IPhone } from "../../parts/devices";
import { Wall } from "../../v2/scenes/Room";
import { Obj, path, World } from "../../v2/world";
import { cutAt, EndCard, Footage, Lines, type Shape, takeTime, Title, TopVeil } from "../parts";
import { Drops, editor, kit, type Layout, Patch, PhoneAudio, PlayerVideo, type Rect, Rises, rowsShot, type Spot, Spotlight, Still, type Take, Touches, Veils } from "../phone";

// Feature film 5, قص الصوت ومشاركة الموضع (docs/script-features.md), on the new UI (2026-12-07): خالد إسماعيل's «شرح
// رياض الصالحين ٢٧١ - باب الكرم والجود» (faqieh.com media 279342, filmed in a mosque) on the Android app, one recorded
// take (capture/android capture_f5b; TAKE_SIZE=1080x2400 TAKE_SCALE=1 scripts/features/take2.py f5b android-f5b-take),
// cut to Mazen's lines: the lesson studied on its video; «أدوات الدرس» → «قص الصوت»; the start and end written (owner
// 2026-12-07: rather than the «ضبط … هنا» buttons): 00:18:47 and 00:18:59; «معاينة الاختيار»: the clip itself (his
// voice, 11.4 s); «تنزيل
// الاختيار» → «الملف جاهز» → «مشاركة» → the system's sheet; the lesson's share button → «مشاركة من 18:47» → the sheet with
// the link; the iPhone (capture/ios test16F5Phone) with the lesson opened on 18:47.

const T = take as unknown as Take;
const k = kit(T);
const SW = 1080;
const SH = 2400;
const ISW = 1206;
const ISH = 2622;
const F = 1800;
const AFRAME = SW * 0.03;
const IFRAME = ISW * 0.035;
/** The keyboard (the numeric one the time fields ask for) covers the rows from 1512 down. */
const L: Layout = { SW, SH, LEAD: 0.32, RISE: 0.42, FIXED: [[0, 210], [2148, 2400]], GLASS_TOP: 1512, KB_TOP: 1512, PAGE: "#ffffff" };
const DROP = 0.32;
const SYS_RISE = 0.45; // a system share sheet's rise, drawn
const SYS_FALL = 0.32;

/** Where things are on the take's screen (screen px: capture/raw/android-f5b-rects.json, CSS px × 2.625 + 210). */
const PLAYER: Rect = { x: 0, y: 210, w: 1080, h: 608 };
const SWITCH: Rect = { x: 738, y: 240, w: 312, h: 80 }; // «صوتيات | يوتيوب», shown over the player while it is paused
const START_FIELD: Rect = { x: 550, y: 1080, w: 488, h: 109 }; // «البداية»
const PANEL_TOP = 818; // the clip tool's page under the player
/** The keyboard's hide key (⌄, the gesture bar's right): the take put it away with BACK, which is what this key does. */
const HIDE_KEY = { x: 967, y: 2337 };
/** The tools sheet's top while it moves and is up (it overlaps the player's last rows; measured on the take's frames). */
const SHEET_TOP: [number, number][] = [
  [7.62, 1150], [7.65, 991], [7.667, 942], [7.7, 881], [7.717, 862], [7.75, 833], [7.767, 823], [7.8, 809], [7.833, 800], [7.867, 795], [7.883, 793],
  [9.65, 793], [9.667, 837], [9.683, 908], [9.7, 1031], [9.717, 1150],
];
const sheetTop = (now: number) => {
  if (now < SHEET_TOP[0][0] || now > SHEET_TOP[SHEET_TOP.length - 1][0]) return SH;
  for (let i = 1; i < SHEET_TOP.length; i++) {
    const [t1, y1] = SHEET_TOP[i];
    const [t0, y0] = SHEET_TOP[i - 1];
    if (now <= t1) return y0 + ((y1 - y0) * (now - t0)) / (t1 - t0);
  }
  return SH;
};
/** The system's backdrops over the page (and the player): the app's dialogs, then the share sheets (measured). */
const DIALOG_DIM = 0.325;
const SHEET_DIM = 0.706;
/** The system's share sheets, settled (their tops measured; the backdrop above them is the same before they rise). */
const FILE_SHEET = { time: 60.6, top: 1385, before: 59.75 };
const LINK_SHEET = { time: 106.1, top: 1320, before: 105.32 };
/** The page once the file's sheet has gone (undimmed). */
const FILE_BACK = 94.65;

/** A system share sheet rising over its backdrop, or going down with it, drawn (owner 2026-12-07: the emulator recorded
 *  its own slide in a few uneven steps): the settled sheet (take time `sheet`, its rows from `top` down) sliding up from
 *  below the screen over the held frame with the backdrop already there; or sliding down over the page after, the
 *  backdrop (`dim`) lifting as it goes (the player's own dim follows the edit's `dim`). */
type SysSheet = { at: number; dur: number; sheet: number; top: number; out?: boolean };
const sysP = (s: SysSheet, t: number) => (s.out ? ease.inOut(clamp((t - s.at) / s.dur)) : ease.outQuint(clamp((t - s.at) / s.dur)));
const SysBackdrops: React.FC<{ list: SysSheet[]; t: number }> = ({ list, t }) => (
  <>
    {list.map((s, i) =>
      s.out && t >= s.at && t < s.at + s.dur ? <div key={i} style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, background: `rgba(0,0,0,${(SHEET_DIM * (1 - sysP(s, t))).toFixed(3)})` }} /> : null,
    )}
  </>
);
const SysSheets: React.FC<{ list: SysSheet[]; t: number }> = ({ list, t }) => (
  <>
    {list.map((s, i) => {
      if (t < s.at || t >= s.at + s.dur) return null;
      const p = sysP(s, t);
      const dy = (SH - s.top) * (s.out ? p : 1 - p);
      return <Still key={i} file={T.file} time={s.sheet} top={s.top} bottom={SH} dy={dy} sw={SW} sh={SH} />;
    })}
  </>
);

/** His lesson's video (public/video/lesson-279342-1110.mp4 starts at YouTube 1110 s; YouTube 0.0353 s ahead of the
 *  hosted audio, whose clock his voice keeps). */
const VIDEO = "video/lesson-279342-1110.mp4";
const VIDEO_FROM = 1110;
const LEAD_YT = 0.0353;
const VOICE_FROM = 1127.3; // «إن كنت تحفر بئرًا…» (data/f5/inserts.json): the clip's start
/** Where his video is at the film's start (it plays on, by the film's own clock, until the preview seeks to the clip). */
const PLAY_FROM = 1117.5;
/** The iPhone's page: the lesson opened from the link (capture/ios test16F5Phone, public/features/f5/ios-open.png). */
const IOS_SHOT = "features/f5/ios-open.png";
const IOS_PLAYER: Rect = { x: 0, y: 348, w: 1206, h: 678 };

// The digits' own frames (the time fields select a pair and fill it two digits at a time: the first «0» of each time
// changes nothing on screen), read off the take
T.keys["type-start"] = [15.02, 15.05, 15.55, 16.25, 16.75, 17.25];
T.keys["type-end"] = [20.9, 21.12, 21.62, 22.22, 22.72, 23.32];

export const F5_PLAN: Plan = [
  ["s1", 1.6], // the feature's name over the lesson playing
  ["s2_1", 0.6], // «أدوات الدرس», its sheet
  ["s2_2", 0.45], // «قص الصوت», the tool
  ["s2_3", 0.55], // the start field, the keyboard; 00:18:47, then the end's 00:18:59
  ["s3", 2.4], // the keyboard put away; «معاينة الاختيار»
  ["@sheikh", 0.45], // the clip itself (cut at his two pauses: three captions, one clip)
  ["@sheikh2", 0],
  ["@sheikh3", 0],
  ["s4", 0.55], // «تنزيل الاختيار» → «الملف جاهز» → «مشاركة» → the sheet
  ["s5", 1.6], // the sheet down, the camera up; the share button → «مشاركة من 18:47» → the sheet with the link; the iPhone opens it on 18:47
  ["cta", 1.5],
];
const END_HOLD = 2.4;
export const f5Timeline = (): Timeline =>
  buildTimeline("feature-5b-ar", "ar", { ...(voF5 as Record<string, VoClip>), cta: (voCta as Record<string, VoClip>).cta }, F5_PLAN, END_HOLD);

const edit = (tl: Timeline) => {
  const { S, E, cue } = tl;
  const ed = editor(k, L);
  const { show, tap, letters, veils, rises, drops, K } = ed;
  const spots: Spot[] = [];
  /** A tap whose answer covers where the finger was (a sheet rising over it, a dialog going): the finger lands and
   *  lifts `by` s earlier, so its ring has faded before the answer reaches it (owner 2026-12-07: a ring was left on the
   *  sheet's corner). */
  const early = (step: string, by: number) => {
    const tp = ed.taps.filter((x) => x.step === step).pop();
    if (tp) tp.at -= by;
  };

  // the lesson studied, playing on its video (the take's player wears YouTube's own controls here: his video is drawn
  // over it)
  const open = k.before("tools", 0.45);
  show(0, open, open);
  // «افتح «أدوات الدرس»»: its sheet rises (played as recorded); the finger off it first
  const toolsAt = cue("s2_1", "أدوات") - 0.1;
  const toolsUp = k.rest(k.start("tools", 200) + 0.3);
  tap("tools", toolsAt, 0.6, { from: open, hold: 0.1 });
  early("tools", 0.28);
  show(toolsAt + 0.6, toolsUp, toolsUp);
  // «واختر «قص الصوت»»: its row lifted, tapped: the sheet goes, the tool under it
  const clipAt = Math.max(cue("s2_2", "قص") - 0.05, toolsAt + 1.0);
  const cb = k.box("clip-tool");
  spots.push({ from: clipAt - 0.75, to: clipAt - 0.05, rect: { x: cb.x - 6, y: cb.y - 10, w: cb.w + 12, h: cb.h + 20 } });
  const panel = 11.4;
  tap("clip-tool", clipAt, 0.3, { from: toolsUp, hold: 0.1 });
  early("clip-tool", 0.28);
  show(clipAt + 0.3, panel, panel);
  K.clip = clipAt;

  // «واكتب بدايتها ونهايتها»: the start field (its hours picked), the keyboard rises (drawn: the app redraws the page at a
  // fraction of its size for a frame while the keyboard comes), the digits a pair at a time
  const fieldAt = cue("s2_3", "واكتب") - 0.05;
  const focused = 13.6;
  const kbUp = T.keys["type-start"][0];
  tap("tap-start", fieldAt, 0, { from: panel, to: focused });
  rises.push({ at: fieldAt + 0.2, dur: L.RISE, under: focused, over: kbUp, scroll: 0, top: L.GLASS_TOP });
  show(fieldAt + 0.2 + L.RISE, kbUp, kbUp);
  const startAt = Math.max(cue("s2_3", "بدايتها") - 0.05, fieldAt + 0.2 + L.RISE + 0.15);
  // (the hours still picked until the second «0» moves the pick on: the field as it was before the keyboard)
  veils.push({ from: fieldAt + 0.15, at: startAt + 0.1, dur: 0.02, r: START_FIELD, src: focused });
  const typedStart = letters("type-start", startAt, "001847", 0.12);
  // the end field: its hours picked; 00:18:59
  const endFieldAt = typedStart.end + 0.35;
  const endFocused = 19.6;
  tap("tap-end", endFieldAt, 0, { from: typedStart.shownAt(5), to: endFocused });
  const endAt = endFieldAt + 0.45;
  const typedEnd = letters("type-end", endAt, "001859", 0.12);
  // the keyboard put away (its ⌄ key), drawn going down
  const kbAt = typedEnd.end + 0.45;
  const kbDown = k.rest(k.mark("kb-back") + 1.2);
  tap("kb-back", kbAt, 0, { from: typedEnd.shownAt(5), to: kbDown });
  ed.taps[ed.taps.length - 1].x = HIDE_KEY.x;
  ed.taps[ed.taps.length - 1].y = HIDE_KEY.y;
  drops.push({ at: kbAt, dur: DROP, under: typedEnd.shownAt(5), over: kbDown });
  K.field = fieldAt;
  K.kb = kbAt;

  // «واستمع إليها…»: «معاينة الاختيار»; the clip plays (the panel as it was, his video in the player)
  const previewAt = Math.max(cue("s3", "إليها") + 0.05, kbAt + DROP + 0.5);
  const previewing = k.mark("preview") + 2.5;
  tap("preview", previewAt, 0, { from: kbDown, to: previewing });
  // done: the player back at the clip's start, paused (the source switch shows again)
  const paused = k.before("download", 0.3);
  show(E("@sheikh3") + 0.1, paused, paused);

  // «ثم نزِّلها مقطعًا صوتيًّا»: «تنزيل الاختيار», its progress («جارٍ تجهيز المقطع…», «(0٪)», then «(64٪)» … «(100٪)»),
  // «الملف جاهز» (the app's dialog, fading in: measured 52.0–52.3 s)
  const dlAt = cue("s4", "نزلها") + 0.05;
  tap("download", dlAt, 0.45, { from: paused });
  show(dlAt + 0.45, 50.05, 50.05);
  const READY_FROM = 51.4;
  const readyUp = 52.35;
  show(dlAt + 0.75, READY_FROM, readyUp);
  // «وأرسلها من هاتفك»: «مشاركة»: the dialog goes into the sheet's backdrop (the app shows the bare page for half a
  // second in between: cut), the sheet rises with the file (played as recorded)
  const shareFileAt = Math.max(cue("s4", "وأرسلها") + 0.05, dlAt + 0.75 + (readyUp - READY_FROM) + 0.5);
  const sys: SysSheet[] = [];
  tap("share-file", shareFileAt, "hold", { from: readyUp });
  early("share-file", 0.15);
  // (the dialog gives way to the sheet's backdrop; the sheet rises, drawn)
  show(shareFileAt, FILE_SHEET.before, FILE_SHEET.before, 0.15);
  sys.push({ at: shareFileAt + 0.08, dur: SYS_RISE, sheet: FILE_SHEET.time, top: FILE_SHEET.top });
  show(shareFileAt + 0.08 + SYS_RISE, FILE_SHEET.time, FILE_SHEET.time);
  // back: the sheet goes down (drawn), the page under it as it is after
  const backAt = E("s4") + 0.6;
  show(backAt, FILE_BACK, FILE_BACK);
  sys.push({ at: backAt, dur: SYS_FALL, sheet: FILE_SHEET.time, top: FILE_SHEET.top, out: true });
  K.fileBack = backAt;

  // «أو أرسِل رابط الدرس»: the lesson's share button, its two choices; «مشاركة من 18:47»: into the sheet with the link
  // (the camera has 0.9 s to go up to the lesson's bar as the sheet goes)
  const shareAt = Math.max(S("s5") + 0.05, backAt + SYS_FALL + 1.1);
  tap("share", shareAt, 0.45, { from: k.before("share", 0.3) });
  const timeAt = Math.max(cue("s5", "الدرس") + 0.05, shareAt + 0.9);
  tap("share-time", timeAt, "hold", { from: k.start("share") + 0.45 });
  early("share-time", 0.15);
  show(timeAt, LINK_SHEET.before, LINK_SHEET.before, 0.15);
  sys.push({ at: timeAt + 0.08, dur: SYS_RISE, sheet: LINK_SHEET.time, top: LINK_SHEET.top });
  show(timeAt + 0.08 + SYS_RISE, LINK_SHEET.time, LINK_SHEET.time);
  K.link = timeAt;
  // «يبدأ من الدقيقة نفسها»: the iPhone beside it, the lesson opened on 18:47
  const iphoneAt = Math.max(cue("s5", "يبدأ") - 0.35, timeAt + 1.2);

  const done = ed.done();
  // his video: playing from 18:37 until the preview (the take's frames are held while it plays on); the clip played
  // with his voice; then paused at its start
  const video = (t: number) => {
    const yt =
      t < previewAt ? PLAY_FROM + t :
      t < S("@sheikh") ? VOICE_FROM :
      t < E("@sheikh3") + 0.1 ? VOICE_FROM + (t - S("@sheikh")) :
      VOICE_FROM;
    return Math.max(0, yt + LEAD_YT - VIDEO_FROM);
  };
  // the system's backdrops over the player (the app's dialogs 0.325, the share sheets 0.706), as the take shows them
  const dims = [
    { from: dlAt + 0.75 + (52.0 - READY_FROM), to: shareFileAt, d: DIALOG_DIM, inn: 0.3, out: 0.15 },
    { from: shareFileAt, to: backAt, d: SHEET_DIM, inn: 0.15, out: SYS_FALL },
    { from: shareAt, to: timeAt, d: DIALOG_DIM, inn: 0.2, out: 0.15 },
    { from: timeAt, to: tl.duration + 9, d: SHEET_DIM, inn: 0.15, out: 0.15 },
  ];
  const dim = (t: number) => Math.max(0, ...dims.map((w) => w.d * ramp(t, w.from, w.inn, ease.inOut) * (1 - ramp(t, w.to, w.out, ease.inOut))));
  // the source switch, over his video whenever the take's player is paused (after the preview)
  const switchOn = (t: number) => ramp(t, E("@sheikh3") + 0.1, 0.2, ease.inOut);
  return { ...done, spots, sys, video, dim, switchOn, toolsAt, clipAt, fieldAt, kbAt, previewAt, dlAt, shareFileAt, backAt, shareAt, timeAt, iphoneAt };
};

const useCamera = (tl: Timeline, ed: ReturnType<typeof edit>, W: number, H: number, tall: boolean, t: number) => {
  const { S, E } = tl;
  const top = tall ? 470 : 300;
  const rows = rowsShot(SW, SH, W, H, top, tall ? 50 : 30);
  const P = <A,>(a: A, b: A) => (tall ? a : b);
  const OPEN = (extra = {}) => rows(-90, SH + 90, extra);
  const WATCH = P(rows(110, 1750), rows(110, 1450));
  const TOOLS = P(rows(560, 2400), rows(760, 2300));
  const CLIP = P(rows(150, 1480), rows(160, 1440));
  const PLAY = P(rows(170, 1450), rows(180, 1430));
  const PREVIEW = P(rows(820, 2160), rows(900, 2160));
  const TYPE = P(rows(100, 2400), rows(200, 2400));
  const CHOICE = P(rows(0, 1640), rows(40, 1560));
  const SAVE = P(rows(560, 2400), rows(820, 2400));
  const WHOLE = P(rows(-40, SH + 40), rows(40, SH));
  // both phones: the Android on the right, the iPhone on its left (centred between them)
  const BOTH = { ...rows(-720, SH + 720), x: -(SW / 2 + 80 + (ISW * IS) / 2) / 2 - 40, y: 0 };
  const key = (time: number, pose: object, hold = false) => ({ t: time, pose, hold });
  return path([
    key(0, OPEN({ ry: -7, rx: 2 })),
    key(0.8, OPEN(), true),
    key(1.2, OPEN(), true),
    key(S("s1") + 0.4, WATCH, true),
    key(ed.toolsAt - 0.35, WATCH, true),
    key(ed.toolsAt + 0.45, TOOLS, true),
    key(ed.clipAt + 0.1, TOOLS, true),
    key(ed.clipAt + 0.8, CLIP, true),
    key(ed.fieldAt + 0.1, CLIP, true),
    key(ed.fieldAt + 0.8, TYPE, true),
    key(ed.kbAt + 0.2, TYPE, true),
    key(ed.previewAt - 0.35, PREVIEW, true),
    key(ed.previewAt + 0.3, PREVIEW, true),
    key(S("@sheikh") + 0.9, PLAY, true),
    key(E("@sheikh3") - 0.2, PLAY, true),
    key(ed.dlAt - 0.45, SAVE, true),
    key(ed.backAt + 0.15, SAVE, true),
    key(ed.shareAt - 0.35, CHOICE, true),
    key(ed.timeAt + 0.25, CHOICE, true),
    key(ed.timeAt + 0.9, WHOLE, true),
    key(ed.iphoneAt - 0.1, WHOLE, true),
    key(ed.iphoneAt + 1.0, BOTH, true),
    key(S("cta") - 0.6, BOTH, true),
    key(S("cta") + 0.35, { ...BOTH, s: (BOTH.s ?? 0.4) * 0.6 }),
  ])(t);
};
/** The iPhone beside it, scaled to the Android's height. */
const IS = (SH + AFRAME * 2) / (ISH + IFRAME * 2);

const CAPTIONS: Record<string, string> = {
  s1: "سمعت كلمة، وتمنّيت لو يسمعها غيرك؟",
  s2_1: "افتح «أدوات الدرس»،",
  s2_2: "واختر «قص الصوت»،",
  s2_3: "واكتب بدايتها ونهايتها،",
  s3: "واستمع إليها…",
  "@sheikh": "إن كنت تحفر بئرًا حتى يشرب الناس من الماء،",
  "@sheikh2": "فأنت عندما تكفل داعيًا أو معلّمًا،",
  "@sheikh3": "فأنت تسقي قلوب هؤلاء الناس من العلم النافع.",
  s4: "ثم نزّلها مقطعًا صوتيًّا، وأرسلها من هاتفك.",
  s5: "أو أرسل رابط الدرس، يبدأ من الدقيقة نفسها.",
};

export const Feature5: React.FC<{ shape: Shape; debug?: boolean }> = ({ shape, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const tl = f5Timeline();
  const tall = shape === "9x16";
  const u = W / 1080;
  const ed = edit(tl);
  const cam = useCamera(tl, ed, W, H, tall, t);
  // 4:5: taller while the title is up (its words reach ≈300 px) and the phone starts up under it
  const band = tall ? 360 : 230 + 90 * (1 - ramp(t, tl.S("s1"), 0.5));
  const phoneOut = ramp(t, tl.S("cta") - 0.5, 0.7, ease.in);
  const now = takeTime(ed.beats, t);
  const top = sheetTop(now);
  const at = ed.video(t);
  // the iPhone comes in beside it: the lesson opened on 18:47, his video playing (muted under the narration)
  const iIn = ramp(t, ed.iphoneAt, 0.8, ease.outQuint);
  const ix = -(SW / 2 + AFRAME + 80 + ((ISW + IFRAME * 2) * IS) / 2);
  const iAt = Math.max(0, VOICE_FROM + LEAD_YT - VIDEO_FROM + (t - ed.iphoneAt) - 0.3);
  return (
    <AbsoluteFill style={{ background: "#e6efe9", overflow: "hidden" }}>
      <Wall t={t} wall={1} patch={1} W={W} H={H} drift={-t * 7} />
      <AbsoluteFill style={{ opacity: 1 - phoneOut }}>
        <World cam={cam} W={W} H={H} f={F}>
          {iIn > 0 && (
            <Obj x={ix - (1 - iIn) * 300} y={0} z={0} s={IS} w={ISW + IFRAME * 2} h={ISH + IFRAME * 2} opacity={iIn}>
              <IPhone w={ISW} shadow={1.2}>
                <Img src={staticFile(IOS_SHOT)} style={{ position: "absolute", left: 0, top: 0, width: ISW, height: ISH }} />
                <PlayerVideo src={VIDEO} r={IOS_PLAYER} at={iAt} />
              </IPhone>
            </Obj>
          )}
          <Obj x={0} y={0} z={0} w={SW + AFRAME * 2} h={SH + AFRAME * 2}>
            <AndroidPhone w={SW} h={SH} shadow={1.2}>
              <Footage src={T.file} cuts={ed.beats} t={t} w={SW} h={SH} />
              <Rises file={T.file} list={ed.rises} t={t} L={L} headerBottom={PANEL_TOP} />
              <Drops file={T.file} list={ed.drops} t={t} L={L} />
              <Veils file={T.file} list={ed.veils} t={t} L={L} />
              <SysBackdrops list={ed.sys} t={t} />
              <PlayerVideo src={VIDEO} r={PLAYER} at={at} dim={ed.dim(t)} />
              {/* the tools sheet's top over the player's last rows, from the footage */}
              {top < PLAYER.y + PLAYER.h && <Patch file={T.file} time={now} r={{ x: 0, y: Math.floor(top), w: SW, h: PLAYER.y + PLAYER.h - Math.floor(top) }} sw={SW} sh={SH} />}
              {ed.switchOn(t) > 0 && (
                <div style={{ opacity: ed.switchOn(t) }}>
                  <Patch file={T.file} time={k.before("download", 0.3)} r={SWITCH} radius={40} sw={SW} sh={SH} />
                  {ed.dim(t) > 0 && <div style={{ position: "absolute", left: SWITCH.x, top: SWITCH.y, width: SWITCH.w, height: SWITCH.h, borderRadius: 40, background: `rgba(0,0,0,${ed.dim(t).toFixed(3)})` }} />}
                </div>
              )}
              <SysSheets list={ed.sys} t={t} />
              <Spotlight list={ed.spots} t={t} />
              <Touches k={k} taps={ed.taps} t={t} />
            </AndroidPhone>
          </Obj>
        </World>
      </AbsoluteFill>
      {/* 4:5: the phone sits close under the title and its top passes under it as the camera moves (from 1.2 s): the band
          is in before (9:16: the title has gone before the phone gets there) */}
      <TopVeil H={H} band={band} opacity={(tall ? ramp(t, tl.S("s1") - 0.6, 0.6) : ramp(t, 0.8, 0.35)) * (1 - ramp(t, tl.S("cta") - 0.6, 0.5))} />
      <Title name="قص الصوت ومشاركة الموضع" t={t} until={tl.S("s1")} top={(tall ? 120 : 60) * u} u={u} />
      <Lines
        tl={tl}
        ids={["s1", ["s2_1", "s2_2", "s2_3"], "s3", "@sheikh", "@sheikh2", "@sheikh3", "s4", "s5"]}
        t={t}
        top={(tall ? 110 : 44) * u}
        size={(tall ? 62 : 50) * u}
        width={W - 120 * u}
        sheikh={["@sheikh", "@sheikh2", "@sheikh3"]}
        captions={CAPTIONS}
        linger={{ "@sheikh3": 0.6 }}
      />
      <EndCard tl={tl} t={t} shape={shape} u={u} />
      <PhoneAudio tl={tl} ed={ed} src={(id) => (id === "cta" ? "audio/vo/cta/ar/cta.wav" : id.startsWith("@") ? `audio/inserts/f5/${id.slice(1)}.wav` : `audio/vo/f5/ar/${id}.wav`)} />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 30, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} cut {cutAt(ed.beats, t)} src {now.toFixed(2)}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const feature5Duration = () => f5Timeline().duration;
export const feature5Edit = () => edit(f5Timeline());
