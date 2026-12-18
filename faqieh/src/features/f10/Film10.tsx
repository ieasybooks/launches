import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import take from "../../data/f10-take.json";
import voCta from "../../data/vo-cta-ar.json";
import voF10 from "../../data/vo-f10-ar.json";
import { loadFonts } from "../../lib/fonts";
import { clamp, ease, ramp } from "../../lib/motion";
import { buildTimeline, type Plan, type Timeline, type VoClip } from "../../lib/timeline";
import { IPhone } from "../../parts/devices";
import { Wall } from "../../v2/scenes/Room";
import { Obj, path, World } from "../../v2/world";
import { cutAt, EndCard, Footage, Lines, Push, pushShift, type Shape, takeTime, Title, TopVeil } from "../parts";
import { aim, editor, kit, type Layout, PhoneAudio, PlayerVideo, type Rect, rowsShot, type Sheet, Sheets, type Spot, Spotlight, Still, tabShot, type Take, Touches, Veils } from "../phone";

// Feature film 10, «ما الدرس الذي سمعته أمس؟» (docs/script-features.md, 2026-12-09): مشهور حسن آل سلمان (Jordan),
// «فتاوى الجمعة 1-5-2015» (faqieh.com media 294253), played the day before (2026-12-08 03:11 Amman), so السجل lists it
// under «أمس». One recorded iPhone take on 2026-12-09 after faqieh-web-app #589/#590/#591 were deployed (capture/ios
// test24F10History, FAQIEH_RECORD=ios-f10-take, FAQIEH_M_TAG=فتاوى_الجمعة FAQIEH_M_MEDIA=شرح_صفوة_أصول; scripts/features/
// take2.py f10 ios-f10-take, then mask_change.py f10 348 1026): the home; مساحتي; «السجل», grouped by the phone's own
// days (#589); the trash of «شرح صفوة أصول الفقه للسعدي» (film 11's lesson, played the same day), the page's own Arabic
// sheet (#591), «حذف من السجل»; the lesson opened from its entry, on its video, from 23:34, and his words at 23:36:
// «وآفة العلم، كما يقول الإمام الزهري: النسيان. آفة العلم النسيان.»

const T = take as unknown as Take;
const k = kit(T);
const SW = 1206;
const SH = 2622;
const FRAME = SW * 0.035;
const F = 1800;
const L: Layout = { SW, SH, LEAD: 0.32, RISE: 0.42, FIXED: [[0, 150], [2290, 2622]], GLASS_TOP: 1456, KB_TOP: 1630, PAGE: "#ffffff" };
const PUSH = 0.5;

/** Where things are on the take's screen (capture px, measured on its frames). */
const PLAYER: Rect = { x: 0, y: 348, w: 1206, h: 678 };
/** the floating tab bar's pill: from here down, the bar (and the page under its glass) */
const PILL_TOP = 2372;
const PAGE: Rect = { x: 0, y: L.FIXED[0][1], w: SW, h: PILL_TOP - L.FIXED[0][1] };
/** مساحتي chosen: the tab bar settled over the page still loading, nothing under its glass (its pill still at 10.55,
 *  settled from 10.62: mean difference 0.005 to 10.70). Held from the tab's own animation to the end. */
const BAR_CLEAN = 10.65;
/** the delete sheet (the page's own, #591): the page dimmed from under its bar (row 348, 0.40 black), the sheet's card
 *  from row 1971 down, settled at 34.0 */
const DIM_TOP = 348;
const DIM = 0.4;
const SHEET_TOP = 1970;
const SHEET_UP = 34.0;
const SHEET_IN = 0.45;
const SHEET_OUT = 0.3;
/** the entry deleted (rows 1863–2245, a 46 px gap to the next) and how far what follows it moves up: 419 px (measured
 *  between the list before and after: mean difference 0.47) */
const GONE_TOP = 1840;
const SHIFT = 419;
const FADE = 0.2;
const SLIDE = 0.38;
/** the list after the deletion, settled, the app's toast gone (from 42.55) */
const AFTER = 43.0;
/** the lesson's page, settled (the player's box covered by the lesson's own video) */
const LESSON = 55.0;
/** what «باليوم، والساعة، وأين توقّفت» name on the lesson's entry, as pills (h 88, radius 44): the day's heading
 *  «أمس» (ink 568–635 × 1287–1329), the hour «الثلاثاء 03:11» (871–1115 × 1723–1764), the place «23:34» (its pill 87–255
 *  × 1696–1767) */
const DAY: Rect = { x: 530, y: 1264, w: 144, h: 88 };
const HOUR: Rect = { x: 853, y: 1700, w: 280, h: 88 };
const PLACE: Rect = { x: 79, y: 1688, w: 184, h: 88 };

/** His lesson's video (public/video/lesson-294253-1400.mp4 starts at YouTube 1400 s; YouTube 0.0009 s behind the hosted
 *  audio, whose clock his voice keeps). */
const VIDEO = "video/lesson-294253-1400.mp4";
const VIDEO_FROM = 1400;
const LEAD_YT = -0.0009;
const VOICE_FROM = 1416.4; // «وآفة العلم…» (data/f10/inserts.json sheikh)

export const F10_PLAN: Plan = [
  // (each line's pause before it)
  ["s1", 1.5], // the feature's name over the home; «ما اسم درس الأمس؟»
  ["s2", 0.75], // close on the tab bar, مساحتي; «ثم السجل»: its card, السجل pushed in
  ["s3", 0.9], // the list; close on yesterday's entry: its day, its hour, where it stopped
  ["s4", 1.1], // its neighbour's trash, the sheet, «حذف من السجل»: the sheet down, the entry gone (into the pause after)
  ["s5", 0.75], // «واضغط درسك»: the lesson pushed in, on its video
  ["@sheikh", 0.6], // his words, 2.6 s into the video (it opens at 23:34, where the entry said it stopped)
  ["cta", 1.3],
];
const END_HOLD = 2.4;
export const f10Timeline = (): Timeline =>
  buildTimeline("feature-10-ar", "ar", { ...(voF10 as Record<string, VoClip>), cta: (voCta as Record<string, VoClip>).cta }, F10_PLAN, END_HOLD);

const edit = (tl: Timeline) => {
  const { S, E, cue } = tl;
  const ed = editor(k, L);
  const { show, tap, veils, K } = ed;
  const spots: Spot[] = [];
  const sheets: Sheet[] = [];
  const pushes: { at: number; under: number; over: number }[] = [];

  // the home, settled
  const home = k.before("myspace", 0.6);
  show(0, home, home);

  // «افتح «مساحتي»»: close on the tab bar, مساحتي (the page: old, blank, new, its loading logo cut; the bar: its own
  // pill gliding to مساحتي, played from the take, then held settled)
  const spaceAt = cue("s2", "مساحتي") - 0.3;
  const space = k.rest(k.mark("myspace") + 0.9);
  tap("myspace", spaceAt, 0, { from: home, to: space });
  veils.push({ from: spaceAt - 0.02, at: spaceAt + 0.14, dur: 0.3, r: PAGE, color: L.PAGE });
  veils.push({ from: spaceAt - 0.02, at: spaceAt, dur: 0.14, r: PAGE, src: home });
  const bar = { at: spaceAt - 0.01, from: k.start("myspace") - 0.01 };
  K.space = spaceAt;

  // «ثم «السجل»»: its card, the page pushed in (drawn: the app slides in a page still loading)
  const before = k.before("trash", 0.4); // السجل settled, the entry still there (the same screen from 21 s to the trash)
  // (its finger lands once the camera is back out of the tab bar: K.space + 1.2)
  const historyAt = Math.max(cue("s2", "السجل") - 0.05, spaceAt + 1.6);
  tap("history", historyAt, "hold", { from: space });
  ed.early("history", 0.3); // its ring gone before the page slides over the card
  pushes.push({ at: historyAt + 0.02, under: space, over: before });
  show(historyAt + 0.02 + PUSH, before, before);
  K.history = historyAt;

  // «تجد فيه دروسك كلها، باليوم والساعة، وأين توقّفت»: close on yesterday's entry, one lens from its day's heading to
  // its hour to its place
  const dayAt = cue("s3", "باليوم") - 0.12;
  spots.push({
    from: dayAt, to: E("s3") + 0.3, rect: DAY, radius: DAY.h / 2,
    moves: [
      { at: cue("s3", "والساعة") - 0.12, rect: HOUR },
      { at: cue("s3", "وأين") - 0.12, rect: PLACE },
    ],
  });
  K.day = dayAt;

  // «احذف منه ما شئت»: the next entry's trash (its finger lifted before the sheet reaches it), the page's sheet rising
  // (drawn: the app's rise was recorded in one frame), «حذف من السجل»; the sheet down, the entry gone, the rest moving
  // up (drawn: the app did it in 0.1 s)
  const trashAt = S("s4") - 0.02;
  tap("trash", trashAt, "hold", { from: before });
  ed.early("trash", 0.28);
  const sheetAt = trashAt + 0.2;
  sheets.push({ at: sheetAt, dur: SHEET_IN, top: SHEET_TOP, over: SHEET_UP, until: 1e9, dim: DIM });
  show(sheetAt + SHEET_IN, SHEET_UP, SHEET_UP);
  const confirmAt = Math.max(cue("s4", "شئت") + 0.15, sheetAt + SHEET_IN + 0.5);
  tap("confirm", confirmAt, "hold", { from: SHEET_UP });
  ed.early("confirm", 0.12);
  const downAt = confirmAt + 0.3; // (the sheet goes once the finger's ring has faded on its button)
  // (the page under it from the same instant SheetDown starts: v1 cut 0.012 s later, so one frame had the take's own
  // dimming and SheetDown's on it, qa_motion FLICKER at 13.567 s)
  show(downAt - 0.012, before, before);
  const goneAt = downAt + SHEET_OUT + 0.06;
  show(goneAt + FADE * 0.6 + SLIDE, AFTER, AFTER);
  K.trash = trashAt;
  K.confirm = confirmAt;
  K.gone = goneAt;

  // «واضغط درسك، فيكمل من حيث توقّفت»: its entry, the lesson pushed in on its video (from 23:34)
  const lessonAt = Math.max(cue("s5", "درسك") - 0.05, goneAt + FADE * 0.6 + SLIDE + 0.45);
  tap("lesson", lessonAt, "hold", { from: AFTER });
  ed.early("lesson", 0.3);
  pushes.push({ at: lessonAt + 0.02, under: AFTER, over: LESSON });
  show(lessonAt + 0.02 + PUSH, LESSON, LESSON);
  K.lesson = lessonAt;

  // his video: one clock, his words at @sheikh
  const video = (t: number) => Math.max(0, VOICE_FROM + (t - S("@sheikh")) + LEAD_YT - VIDEO_FROM);
  const done = ed.done();
  return { ...done, spots, sheets, pushes, video, bar, downAt, goneAt, lessonAt };
};

/** The sheet going down, drawn: the settled sheet's rows sliding off the screen's foot over the page as it was, the
 *  page's dimming lifting with it. */
const SheetDown: React.FC<{ at: number; t: number }> = ({ at, t }) => {
  if (t < at - 0.012 || t >= at + SHEET_OUT) return null;
  const p = ease.inOut(clamp((t - at) / SHEET_OUT));
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: DIM_TOP, width: SW, height: PILL_TOP - DIM_TOP, background: `rgba(0,0,0,${(DIM * (1 - p)).toFixed(3)})` }} />
      <Still file={T.file} time={SHEET_UP} top={SHEET_TOP} bottom={SH} dy={(SH - SHEET_TOP + 40) * p} sw={SW} sh={SH} />
    </div>
  );
};

/** The entry going, drawn: its card fading off the page, then the entries after it moving up into its place (the
 *  list as it is after, drawn SHIFT px lower and rising). */
const Removal: React.FC<{ at: number; t: number; before: number }> = ({ at, t, before }) => {
  if (t < at - 0.012 || t >= at + FADE * 0.6 + SLIDE) return null;
  const q = ease.inOut(clamp((t - at) / FADE));
  const p = ease.inOut(clamp((t - at - FADE * 0.6) / SLIDE));
  return (
    <div style={{ position: "absolute", left: 0, top: GONE_TOP, width: SW, height: PILL_TOP - GONE_TOP, overflow: "hidden", background: L.PAGE }}>
      <div style={{ position: "absolute", left: 0, top: -GONE_TOP, width: SW, height: SH }}>
        <Still file={T.file} time={before} top={GONE_TOP} bottom={GONE_TOP + SHIFT} opacity={1 - q} sw={SW} sh={SH} />
        <Still file={T.file} time={AFTER} top={GONE_TOP} bottom={SH} dy={SHIFT * (1 - p)} sw={SW} sh={SH} />
      </div>
    </div>
  );
};

/** Where the lesson's page is (its x offset, capture px) while it is pushed in, or 0 once in; null before. */
const pushX = (at: number, t: number) => (t < at ? null : t < at + PUSH ? -(1 - pushShift(t, at, PUSH)) * SW : 0);

const useCamera = (tl: Timeline, ed: ReturnType<typeof edit>, W: number, H: number, tall: boolean, t: number) => {
  const { S, E } = tl;
  const top = tall ? 470 : 300;
  const rows = rowsShot(SW, SH, W, H, top, tall ? 50 : 30);
  const P = <A,>(a: A, b: A) => (tall ? a : b);
  // (4:5: the phone a little smaller and lower, its top ~70 px under the name's last line: at rows −90… its top sat
  // under the name's dots and passed under them as the camera began to move with the name still up)
  const OPEN = (extra = {}) => P(rows(-90, SH + 90, extra), rows(-330, SH + 90, extra));
  const HOME = P(rows(150, 2622), rows(300, 2400));
  const SPACE = P(rows(150, 2390), rows(183, 2390));
  const HISTORY = P(rows(150, 2372), rows(250, 2372));
  // close on yesterday's entry, its heading above it
  const ENTRY = P(rows(1180, 1880), rows(1220, 1850));
  // the entry and the one after it, the sheet's place
  const DELETE = P(rows(1240, 2622), rows(1300, 2622));
  const WATCH = P(rows(348, 1950), rows(348, 1700));
  const TABBAR = tall ? tabShot(SW, SH, W, H, tall) : aim(SW, SH, W, H, SW / 2, 2468, 1020 / 1352, W / 2, 1240);
  const { K } = ed;
  const key = (time: number, pose: object, hold = false) => ({ t: time, pose, hold });
  return path([
    key(0, OPEN({ ry: -7, rx: 2 })),
    key(0.8, OPEN(), true),
    key(1.2, OPEN(), true),
    key(S("s1") + 0.4, HOME, true),
    // close on the tab bar for مساحتي, then out to its page
    key(K.space - 0.95, HOME, true),
    key(K.space - 0.2, TABBAR, true),
    key(K.space + 0.4, TABBAR, true),
    key(K.space + 1.2, SPACE, true),
    key(K.history - 0.05, SPACE, true),
    key(K.history + 0.75, HISTORY, true),
    key(K.day - 0.75, HISTORY, true),
    key(K.day - 0.05, ENTRY, true),
    key(E("s3") + 0.15, ENTRY, true),
    key(K.trash - 0.45, DELETE, true),
    key(K.lesson - 0.05, DELETE, true),
    key(K.lesson + 0.75, WATCH, true),
    key(S("cta") - 0.8, WATCH, true),
    key(S("cta") + 0.25, rows(-1400, SH + 1400)),
  ])(t);
};

const CAPTIONS: Record<string, string> = {
  s1: "ما اسم درس الأمس؟",
  s2: "افتح «مساحتي»، ثم «السجل»:",
  s3: "تجد فيه دروسك كلّها، باليوم والساعة، وأين توقّفت.",
  s4: "احذف منه ما شئت،",
  s5: "واضغط درسك، فيُكمل من حيث توقّفت.",
  "@sheikh": "وآفة العلم، كما يقول الإمام الزهري: النسيان. آفة العلم النسيان.",
};

export const Feature10: React.FC<{ shape: Shape; debug?: boolean }> = ({ shape, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const tl = f10Timeline();
  const tall = shape === "9x16";
  const u = W / 1080;
  const ed = edit(tl);
  const cam = useCamera(tl, ed, W, H, tall, t);
  const band = tall ? 360 : 230 + 90 * (1 - ramp(t, tl.S("s1"), 0.5));
  const phoneOut = ramp(t, tl.S("cta") - 0.5, 0.7, ease.in);
  const S = { file: T.file, L };
  const now = takeTime(ed.beats, t);
  const px = pushX(ed.lessonAt + 0.02, t);
  const lines = { t, top: (tall ? 110 : 44) * u, size: (tall ? 62 : 50) * u, width: W - 120 * u, captions: CAPTIONS };
  return (
    <AbsoluteFill style={{ background: "#e6efe9", overflow: "hidden" }}>
      <Wall t={t} wall={1} patch={1} W={W} H={H} drift={-t * 7} />
      <AbsoluteFill style={{ opacity: 1 - phoneOut }}>
        <World cam={cam} W={W} H={H} f={F}>
          <Obj x={0} y={0} z={0} w={SW + FRAME * 2} h={SH + FRAME * 2}>
            <IPhone w={SW} shadow={1.2}>
              <Footage src={T.file} cuts={ed.beats} t={t} w={SW} h={SH} />
              <Veils {...S} list={ed.veils} t={t} />
              <Sheets {...S} list={ed.sheets} t={t} player={{ x: 0, y: DIM_TOP, w: SW, h: 0 }} now={now} bar={PILL_TOP} />
              <SheetDown at={ed.downAt} t={t} />
              <Removal at={ed.goneAt} t={t} before={k.before("trash", 0.4)} />
              {/* the pages slide under the tab bar (held below) as the app slides them */}
              {ed.pushes.map((p, i) => (
                <Push key={i} src={T.file} t={t} at={p.at} dur={PUSH} under={p.under} over={p.over} w={SW} h={SH} fixed={[L.FIXED[0]]} />
              ))}
              {px !== null && <PlayerVideo src={VIDEO} r={PLAYER} at={ed.video(t)} dx={px} />}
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
      <Title name="ما الدرس الذي سمعته أمس؟" t={t} until={tl.S("s1")} top={(tall ? 120 : 60) * u} u={u} />
      <Lines tl={tl} ids={["s1", "s2", "s3", "s4", "s5", "@sheikh"]} sheikh="@sheikh" linger={{ "@sheikh": 1.0 }} {...lines} />
      <EndCard tl={tl} t={t} shape={shape} u={u} />
      <PhoneAudio tl={tl} ed={ed} src={(id) => (id === "cta" ? "audio/vo/cta/ar/cta.wav" : id.startsWith("@") ? `audio/inserts/f10/${id.slice(1)}.wav` : `audio/vo/f10/ar/${id}.wav`)} />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 30, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} cut {cutAt(ed.beats, t)} src {now.toFixed(2)}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const feature10Duration = () => f10Timeline().duration;
export const feature10Edit = () => edit(f10Timeline());
