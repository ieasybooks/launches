import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import take from "../../data/f2-take.json";
import voF2 from "../../data/vo-f2-ar.json";
import voCta from "../../data/vo-cta-ar.json";
import { DISPLAY, LATIN, loadFonts } from "../../lib/fonts";
import { clamp, ease, ramp, soft } from "../../lib/motion";
import { buildTimeline, type Plan, type Timeline, type VoClip } from "../../lib/timeline";
import { IPhone } from "../../parts/devices";
import { C } from "../../theme";
import { Wall } from "../../v2/scenes/Room";
import { Obj, path, World } from "../../v2/world";
import { cutAt, EndCard, Footage, Lines, type Shape, takeTime, Title, TopVeil } from "../parts";
import {
  Drops, editor, inset, kit, type Layout, Patch, PhoneAudio, PlayerVideo, type Rect, Rises, rowsShot, Scrolls, type Sheet, Sheets, type Spot, Spotlight, type Take, Touches, Veils,
} from "../phone";

// Feature film 2, البحث داخل التفريغ (docs/script-features.md), on the new UI (2026-12-06): سعيد الكملي's two-hour
// lesson «الجزء الأول - شرح منظومة الألبيري في الأدب» (faqieh.com media 2098) on the real iPhone app, one recorded take
// (capture/ios test12F2Take, FAQIEH_RECORD=ios-f2-take; scripts/features/take2.py), cut to Mazen's lines: the lesson
// watched; «ابدأ الدراسة» opens its transcript; «البحث في التفريغ», «الكنز» typed a letter at a time; the keyboard put
// away, the lines that hold the word, each with its time; the list nudged up; the time of 1:03:29 tapped and the sheikh
// says it: «الكنز الوحيد الذي إذا أنفقت منه زاد، هو العلم»; the line's «نسخ»; «أدوات الدرس», «تنزيل التفريغ».

const T = take as unknown as Take;
const k = kit(T);
const SW = 1206;
const SH = 2622;
const FRAME = SW * 0.035;
const F = 1800;
const L: Layout = { SW, SH, LEAD: 0.32, RISE: 0.42, FIXED: [[0, 150], [2290, 2622]], GLASS_TOP: 1456, KB_TOP: 1630, PAGE: "#ffffff" };
const DROP = 0.32;
const SHEET = 0.45; // a sheet's rise

/** Where things are on the take's screen (capture px, measured on its frames). */
const PLAYER: Rect = { x: 0, y: 348, w: 1206, h: 678 };
const BELOW_PLAYER: Rect = { x: 0, y: 1026, w: SW, h: L.FIXED[1][0] - 1026 };
const HEADER_BOTTOM = 1200; // the transcript's header (التفريغ, its search, «أدوات الدرس») ends here
const FIELD: Rect = { x: 36, y: 1218, w: 1134, h: 153 };
const LIST_TOP = 1380; // the transcript's lines start under the search field
const TAB_BAR: Rect = { x: 0, y: L.FIXED[1][0], w: SW, h: SH - L.FIXED[1][0] };
/** the floating tab bar's pill: from here down the screen is the same over every page and sheet (measured) */
const PILL_TOP = 2374;
/** «نُسخ نص التفريغ», the toast over the player's top (drawn over his video, as the app draws it over its player) */
const TOAST: Rect = { x: 70, y: 372, w: 1066, h: 150 };

/** His lesson's video (public/video/lesson-2098-3680.mp4 starts at YouTube 3680 s; YouTube runs 0.0354 s ahead of the
 *  hosted audio, whose clock the transcript and his voice keep). */
const VIDEO = "video/lesson-2098-3680.mp4";
const VIDEO_FROM = 3680;
const LEAD_YT = 0.0354;
const OPEN_AT = 3684; // the lesson playing at the film's start (the line lit in the take, 1:01:27, is still his line when the transcript shows)
const VOICE_FROM = 3824.55; // his words (data/f2/inserts.json), hosted clock

export const F2_PLAN: Plan = [
  ["s1", 1.6], // the feature's name over the lesson playing; its two hours
  ["s2_1", 0.9], // «ابدأ الدراسة»: the transcript
  ["s2_2", 0.8], // its search; the keyboard; «الكنز» typed («واكتب كلمة من الجملة»)
  ["s3", 1.0], // the keyboard put away: the lines that hold it, each with its time
  ["s4", 1.6], // the list nudged up; the time of 1:03:29 tapped
  ["@sheikh", 0.5], // his own words, his video in the player
  ["s5_1", 1.0], // the line's actions, «نسخ»
  ["s5_2", 0.5], // «أدوات الدرس» as it is named, «تنزيل التفريغ»: its formats
  ["cta", 1.4],
];
const END_HOLD = 2.4;
export const f2Timeline = (): Timeline =>
  buildTimeline("feature-2-ar", "ar", { ...(voF2 as Record<string, VoClip>), cta: (voCta as Record<string, VoClip>).cta }, F2_PLAN, END_HOLD);

const edit = (tl: Timeline) => {
  const { S, E, cue } = tl;
  const ed = editor(k, L);
  const { show, tap, letters, veils, rises, drops, scrolls, K } = ed;
  const spots: Spot[] = [];
  const sheets: Sheet[] = [];

  // the lesson, watched (its page at rest before «ابدأ الدراسة»)
  const watch = k.before("start-study");
  show(0, watch, watch);
  // «ابدأ الدراسة», tapped as it is named: the page below the player becomes the transcript (in one frame in the app:
  // dissolved)
  const studyAt = cue("s2_1", "ابدأ") + 0.1;
  const study = k.rest(k.start("start-study") + 0.05);
  tap("start-study", studyAt, 0, { to: study });
  veils.push({ from: studyAt - 0.02, at: studyAt + 0.14, dur: 0.3, r: BELOW_PLAYER, color: L.PAGE });
  veils.push({ from: studyAt - 0.02, at: studyAt, dur: 0.14, r: BELOW_PLAYER, src: watch });
  // the transcript's search: its field opens and the keyboard rises (drawn)
  const searchAt = S("s2_2") - 0.35;
  tap("open-search", searchAt, 0, { from: study, keyboard: { scroll: 0 } });
  // «الكنز», a letter at a time; the field's placeholder gives way to the first letter
  const typeAt = cue("s2_2", "كلمة") - 0.05;
  const typed = letters("type-word", typeAt, "الكنز", 0.11);
  const word0 = T.keys["type-word"][0];
  veils.push({ from: typeAt - 0.02, at: typeAt, dur: 0.16, r: inset(FIELD, 8), src: word0 - 0.05 });
  // the lines under the keyboard change as it is typed: held as they were, then given way to the matches
  const found = k.rest(k.mark("type-word-done") + 0.4);
  const KB_AREA: Rect = { x: 0, y: LIST_TOP, w: SW, h: L.GLASS_TOP - LIST_TOP };
  veils.push({ from: typeAt, at: typed.end + 0.1, dur: 0.35, r: KB_AREA, src: word0 - 0.05 });
  show(typed.end + 0.08, found, found);
  K.found = typed.end;
  // the keyboard put away with ✓ (drawn): the lines that hold the word, each lit, each with its time
  const lines = k.rest(k.start("done-search") + 0.05);
  const dropAt = S("s3") - 0.05;
  tap("done-search", dropAt, 0, { from: found, to: lines });
  drops.push({ at: dropAt, dur: DROP, under: found, over: lines });
  K.lines = dropAt;
  // the list nudged up by a finger, drawn: from the list at rest before to the list at rest after (924 px, measured:
  // more than the list's band, so the rows between come from the take's own drag, each frame at its measured offset;
  // the band runs from under the search field down to the floating tab bar's pill, which never changes). The frame
  // after is the one with the scroll indicator gone (57.5 s); it is blanked while the list moves.
  const before = k.rest(k.mark("scroll-lines") - 1.2);
  const after = 57.6;
  const dragAt = E("s3") + 0.35;
  const drag = {
    step: "scroll-lines", at: dragAt, under: before, after, total: 924, y0: LIST_TOP, y1: PILL_TOP, dur: 1.15, blank: 1160, finger: 520,
    via: [{ time: 55.15, off: 232 }, { time: 55.4, off: 438 }, { time: 55.65, off: 658 }, { time: 55.85, off: 816 }],
  };
  scrolls.push(drag);
  show(dragAt, before, before);
  show(dragAt + drag.dur, after, after);
  K.drag = dragAt;
  // the time of 1:03:29 tapped: the lesson plays from there, the transcript back to every line with that one lit (the
  // app shows its whole transcript for a frame before scrolling to it: from the finger, dissolved to the page at rest)
  const jumpAt = cue("s4", "الوقت") + 0.1;
  const jumped = k.rest(k.start("jump") + 0.5);
  tap("jump", jumpAt, "hold", { from: after });
  show(jumpAt, jumped, jumped);
  veils.push({ from: jumpAt - 0.02, at: jumpAt, dur: 0.3, r: { x: 0, y: HEADER_BOTTOM, w: SW, h: L.FIXED[1][0] - HEADER_BOTTOM }, src: after });
  veils.push({ from: jumpAt - 0.02, at: jumpAt, dur: 0.3, r: TAB_BAR, src: after });
  K.jump = jumpAt;
  // (the line he says it on is lit by the app itself while he says it)

  // «انسخ منه ما تشاء»: the line's actions (the toolbar opens in one frame: dissolved), «نسخ», «نُسخ نص التفريغ»
  const menuAt = S("s5_1") - 0.55;
  const menu = k.rest(k.start("line-menu") + 0.02);
  tap("line-menu", menuAt, 0, { from: k.before("line-menu"), to: menu, xf: 0.16 });
  const copyAt = cue("s5_1", "منه") - 0.05;
  const copied = k.rest(k.start("copy") + 0.25);
  tap("copy", copyAt, 0.9, { from: menu, xf: 0.12 });
  show(copyAt + 0.9, copied, copied);
  // «أو افتح «أدوات الدرس» ونزِّله كاملًا»: «أدوات الدرس» as it is named, its sheet; «تنزيل التفريغ», its formats.
  // (Meanwhile the app's transcript has followed the lesson on to its next line, in one frame: under the sheet's
  // backdrop, dissolved from the line copied.)
  const toolsAt = cue("s5_2", "أدوات") - 0.12;
  const sheetUp = k.rest(k.start("tools", 200) + 0.3);
  tap("tools", toolsAt, "hold", { from: copied });
  ed.early("tools");
  show(toolsAt + SHEET, sheetUp, sheetUp);
  sheets.push({ at: toolsAt, dur: SHEET, top: 822, over: sheetUp, until: 0, dim: 0.41 });
  const dlAt = Math.max(cue("s5_2", "نزله") + 0.05, toolsAt + SHEET + 0.45);
  tap("download", dlAt, 1.2, { from: k.before("download") });
  sheets[0].until = dlAt - 0.02;
  K.formats = dlAt;

  const done = ed.done();
  return {
    ...done, spots, sheets, jumpAt, studyAt, copyAt, toolsAt, copied,
    /** his video's second (clip clock) at film time t */
    video: (t: number) => {
      const yt = t < jumpAt ? OPEN_AT + t : VOICE_FROM + LEAD_YT + (t - S("@sheikh"));
      return yt - VIDEO_FROM;
    },
  };
};

/** «ساعتان»: the lesson's length drawn as a timeline under the line, its playhead looking back and forth. */
const TwoHours: React.FC<{ tl: Timeline; t: number; top: number; u: number }> = ({ tl, t, top, u }) => {
  const from = tl.cue("s1", "ساعتان") - 0.15;
  const to = tl.S("s2_1") - 0.1;
  if (t < from - 0.1 || t > to + 0.8) return null;
  const k = ramp(t, from, 0.45, ease.outQuint);
  const out = ramp(t, to, 0.35, ease.in);
  // the playhead: still at the start, then hunting (fast, slower, back) through the lesson as he looks for the sentence
  const hunt = tl.cue("s1", "وتبحث") - 0.05;
  const keys: [number, number][] = [[0, 0.08], [hunt, 0.08], [hunt + 0.55, 0.71], [hunt + 1.0, 0.33], [hunt + 1.4, 0.58], [hunt + 1.75, 0.46], [hunt + 2.1, 0.52]];
  let p = keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t >= keys[i - 1][0]) p = keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * ease.inOut(clamp((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  }
  // laid out as a row (owner 2026-12-07: the line ran under «2:01:33», then stopped short of it): the two times at their
  // own widths, the line between them with the same gap on each side
  const gap = 30 * u;
  const knob = 26 * u;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", opacity: soft(k) * (1 - out), transform: `translateY(${(1 - k) * 16 * u}px)` }}>
      <div style={{ width: 820 * u, height: 96 * u, borderRadius: 999, background: "rgba(255,255,255,0.94)", boxShadow: "0 10px 30px rgba(20,60,50,0.16)", display: "flex", alignItems: "center", direction: "ltr", padding: `0 ${36 * u}px`, boxSizing: "border-box", gap }}>
        <span style={{ fontFamily: LATIN, fontWeight: 600, fontSize: 32 * u, color: C.sub, lineHeight: 1 }}>0:00</span>
        <div style={{ flex: 1, position: "relative", height: knob }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: knob / 2 - 3 * u, height: 6 * u, borderRadius: 3 * u, background: "rgba(11,92,85,0.16)" }} />
          <div style={{ position: "absolute", left: 0, top: knob / 2 - 3 * u, width: `${(p * 100).toFixed(3)}%`, height: 6 * u, borderRadius: 3 * u, background: C.primary }} />
          {/* the knob stays on the line: its centre runs from half its width in to half its width short of the end */}
          <div style={{ position: "absolute", left: `calc(${(p * 100).toFixed(3)}% - ${(p * knob).toFixed(2)}px)`, top: 0, width: knob, height: knob, borderRadius: "50%", background: C.primary, boxShadow: "0 0 0 6px rgba(11,92,85,0.15)" }} />
        </div>
        <span style={{ fontFamily: LATIN, fontWeight: 700, fontSize: 34 * u, color: C.ink, lineHeight: 1 }}>2:01:33</span>
      </div>
    </div>
  );
};

const useCamera = (tl: Timeline, ed: ReturnType<typeof edit>, W: number, H: number, tall: boolean, t: number) => {
  const { S, E } = tl;
  const top = tall ? 470 : 300;
  const rows = rowsShot(SW, SH, W, H, top, tall ? 50 : 30);
  const P = <A,>(a: A, b: A) => (tall ? a : b);
  const OPEN = (extra = {}) => rows(-90, SH + 90, extra);
  const WATCH = P(rows(348, 1950), rows(348, 1620));
  const STUDY = P(rows(330, 2290), rows(330, 1960));
  const TYPE = P(rows(980, 2622), rows(1040, 2560));
  const LINES = P(rows(330, 2300), rows(560, 2300));
  const TOOLS = P(rows(900, 2622), rows(1000, 2622));
  const { K } = ed;
  const key = (time: number, pose: object, hold = false) => ({ t: time, pose, hold });
  return path([
    key(0, OPEN({ ry: -7, rx: 2 })),
    key(0.8, OPEN(), true),
    key(1.2, OPEN(), true),
    key(S("s1") + 0.6, WATCH, true),
    key(K["start-study"] - 0.5, WATCH, true),
    key(K["start-study"] + 0.5, STUDY, true),
    key(K["open-search"] - 0.45, STUDY, true),
    key(K["open-search"] + 0.5, TYPE, true),
    key(K.lines - 0.3, TYPE, true),
    key(K.lines + 0.6, LINES, true),
    key(E("@sheikh") + 0.4, LINES, true),
    key(K.tools - 0.45, LINES, true),
    key(K.tools + 0.6, TOOLS, true),
    key(S("cta") - 0.8, TOOLS, true),
    key(S("cta") + 0.25, rows(-1400, SH + 1400)),
  ])(t);
};

/** The words on screen as written (the recording's text is the voice's vowelled script; the sheikh's, Scribe's). */
const CAPTIONS: Record<string, string> = {
  s1: "درسٌ طوله ساعتان، وتبحث فيه عن جملة واحدة.",
  s2_1: "اضغط «ابدأ الدراسة» لتفتح التفريغ،",
  s2_2: "واكتب كلمة من الجملة،",
  s3: "فيُريك فقيه كلّ موضع قيلت فيه.",
  s4: "اضغط على الوقت، واسمعها من الشيخ نفسه.",
  "@sheikh": "الكنزُ الوحيد الذي إذا أنفقتَ منه زاد، هو العلم.",
  s5_1: "انسخ منه ما تشاء،",
  s5_2: "أو افتح «أدوات الدرس» ونزّله كاملًا.",
};

export const Feature2: React.FC<{ shape: Shape; debug?: boolean }> = ({ shape, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const tl = f2Timeline();
  const tall = shape === "9x16";
  const u = W / 1080;
  const ed = edit(tl);
  const cam = useCamera(tl, ed, W, H, tall, t);
  // 4:5: taller while the title is up (its words reach ≈300 px) and the phone starts up under it
  const band = tall ? 360 : 230 + 90 * (1 - ramp(t, tl.S("s1"), 0.5));
  const phoneOut = ramp(t, tl.S("cta") - 0.5, 0.7, ease.in);
  const S = { file: T.file, L };
  return (
    <AbsoluteFill style={{ background: "#e6efe9", overflow: "hidden" }}>
      <Wall t={t} wall={1} patch={1} W={W} H={H} drift={-t * 7} />
      <AbsoluteFill style={{ opacity: 1 - phoneOut }}>
        <World cam={cam} W={W} H={H} f={F}>
          <Obj x={0} y={0} z={0} w={SW + FRAME * 2} h={SH + FRAME * 2}>
            <IPhone w={SW} shadow={1.2}>
              <Footage src={T.file} cuts={ed.beats} t={t} w={SW} h={SH} />
              <Rises {...S} list={ed.rises} t={t} headerBottom={HEADER_BOTTOM} />
              <Drops {...S} list={ed.drops} t={t} />
              <Scrolls {...S} list={ed.scrolls} t={t} />
              <Veils {...S} list={ed.veils} t={t} />
              <PlayerVideo src={VIDEO} r={PLAYER} at={ed.video(t)} />
              {t > ed.copyAt - 0.1 && t < ed.toolsAt + 0.4 && (
                <div style={{ position: "absolute", left: TOAST.x, top: TOAST.y, width: TOAST.w, height: TOAST.h, borderRadius: 30, boxShadow: "0 8px 24px rgba(0,0,0,0.12)", overflow: "hidden", opacity: 1 - ramp(t, ed.toolsAt, 0.3, ease.inOut) }}>
                  <div style={{ position: "absolute", left: -TOAST.x, top: -TOAST.y, width: SW, height: SH }}>
                    <Patch file={T.file} time={t < ed.toolsAt - L.LEAD ? takeTime(ed.beats, t) : ed.copied} r={TOAST} sw={SW} sh={SH} />
                  </div>
                </div>
              )}
              <Sheets file={T.file} list={ed.sheets} t={t} L={L} player={PLAYER} now={takeTime(ed.beats, t)} bar={PILL_TOP} />
              <Spotlight list={ed.spots} t={t} />
              <Touches k={k} taps={ed.taps} scrolls={ed.scrolls} t={t} />
            </IPhone>
          </Obj>
        </World>
      </AbsoluteFill>
      {/* 4:5: the phone sits close under the title and its top passes under it as the camera moves (from 1.2 s): the band
          is in before (9:16: the title has gone before the phone gets there) */}
      <TopVeil H={H} band={band} opacity={(tall ? ramp(t, tl.S("s1") - 0.6, 0.6) : ramp(t, 0.8, 0.35)) * (1 - ramp(t, tl.S("cta") - 0.6, 0.5))} />
      <Title name="البحث داخل التفريغ" t={t} until={tl.S("s1")} top={(tall ? 120 : 60) * u} u={u} />
      <Lines
        tl={tl}
        ids={["s1", ["s2_1", "s2_2"], "s3", "s4", "@sheikh", ["s5_1", "s5_2"]]}
        t={t}
        top={(tall ? 110 : 44) * u}
        size={(tall ? 62 : 50) * u}
        width={W - 120 * u}
        sheikh="@sheikh"
        captions={CAPTIONS}
        linger={{ "@sheikh": 1.0 }}
      />
      <TwoHours tl={tl} t={t} top={(tall ? 330 : 200) * u} u={u} />
      <EndCard tl={tl} t={t} shape={shape} u={u} />
      <PhoneAudio tl={tl} ed={ed} src={(id) => (id === "cta" ? "audio/vo/cta/ar/cta.wav" : id.startsWith("@") ? `audio/inserts/f2/${id.slice(1)}.wav` : `audio/vo/f2/ar/${id}.wav`)} />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 30, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} cut {cutAt(ed.beats, t)} src {takeTime(ed.beats, t).toFixed(2)}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const feature2Duration = () => f2Timeline().duration;
export const feature2Edit = () => edit(f2Timeline());
