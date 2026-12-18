import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import take from "../../data/f3-take.json";
import takeR from "../../data/f3r-take.json";
import voF3 from "../../data/vo-f3-ar.json";
import voCta from "../../data/vo-cta-ar.json";
import { loadFonts } from "../../lib/fonts";
import { clamp, ease, ramp } from "../../lib/motion";
import { buildTimeline, type Plan, type Timeline, type VoClip } from "../../lib/timeline";
import { IPhone } from "../../parts/devices";
import { Wall } from "../../v2/scenes/Room";
import { Obj, path, World } from "../../v2/world";
import { cutAt, EndCard, Footage, Lines, Push, pushShift, type Shape, takeTime, Title, TopVeil } from "../parts";
import {
  Drops, editor, kit, type Layout, Patch, PhoneAudio, PlayerVideo, type Rect, Rises, rowsShot, type Sheet, tabShot, type SheetOut, SheetOuts, Sheets, type Spot, Spotlight, type Take, Touches, Veils,
} from "../phone";

// Feature film 3, أدوات المدارسة (docs/script-features.md), on the new UI (2026-12-06): سامي الصقير's «اللقاء الشهري…
// كتاب منهج السالكين (17)» (faqieh.com media 272560) on the real iPhone app, one recorded take (capture/ios test13F3Take,
// FAQIEH_RECORD=ios-f3-take; scripts/features/take2.py; the demo account's note, bookmark and notebook for this lesson
// cleared first by capture/clean_f3.mjs), cut to Mazen's lines: the lesson watched; «ابدأ الدراسة»; the sheikh's «ولهذا
// قيل: العلم صيد، والكتابة قيده» on the 48:17 line; a note on that line, typed and saved; the line kept («حفظ»);
// الكُنَّاشة from «أدوات الدرس», a summary typed and saved by itself; مساحتي; «متابعة الاستماع» back to the lesson, which
// goes on where it was left: «قيّد صيودك بالحبال الواثقة». The lesson as «متابعة الاستماع» opens it from مساحتي is
// from a second take (capture/ios test20F3Resume, FAQIEH_RECORD=ios-f3r-take; take2.py f3r; owner 2026-12-07: the
// return to the lesson was unclear — the finger seemed to tap «ابدأ الدراسة» on a page taken from the first take).

const T = take as unknown as Take;
const TR = takeR as unknown as Take;
/** The lesson in the second take, settled after «متابعة الاستماع» (on its audio; the tab bar on مساحتي). */
const RESUMED = 21.0;
const k = kit(T);
const SW = 1206;
const SH = 2622;
const FRAME = SW * 0.035;
const F = 1800;
const L: Layout = { SW, SH, LEAD: 0.32, RISE: 0.42, FIXED: [[0, 150], [2290, 2622]], GLASS_TOP: 1456, KB_TOP: 1630, PAGE: "#ffffff" };
const PUSH = 0.5;
const SHEET = 0.42;
const SHEET_OUT = 0.5;

/** Where things are on the take's screen (capture px, measured on its frames). */
const PLAYER: Rect = { x: 0, y: 348, w: 1206, h: 678 };
const BELOW_PLAYER: Rect = { x: 0, y: 1026, w: SW, h: L.FIXED[1][0] - 1026 };
const HEADER_BOTTOM = 1200; // the panel's header (التفريغ or الكُنَّاشة, «أدوات الدرس») ends here
const TOAST: Rect = { x: 70, y: 372, w: 1066, h: 150 }; // «حُفظت الملاحظة», «أُضيفت الإشارة المرجعية»: over the player's top
const NOTE_TOP = 1122; // the note's sheet, before its field takes the keyboard
const TOOLS_TOP = 822; // «أدوات الدرس»
const BOOK_SCROLL = 131; // the page moved up while الكُنَّاشة's editor has the keyboard (measured)
/** the floating tab bar's pill: from here down the screen is the same under every sheet (measured) */
const PILL_TOP = 2374;

/** His lesson's video (public/video/lesson-272560-2880.mp4 starts at YouTube 2880 s; YouTube 0.0354 s ahead of the
 *  hosted audio, whose clock his voice keeps). */
const VIDEO = "video/lesson-272560-2880.mp4";
const VIDEO_FROM = 2880;
const LEAD_YT = 0.0354;
const VOICE_FROM = 2903.4; // «ولهذا قيل…» (data/f3/inserts.json sheikh)
const VOICE_TO = 2910.2;
const RESUME_FROM = 2910.55; // «قيّد صيودك بالحبال الواثقة» (inserts.json resume)

export const F3_PLAN: Plan = [
  ["s1", 1.6], // the feature's name over the lesson playing; «ابدأ الدراسة»
  ["@sheikh", 0.9], // his words, the 48:17 line lit
  ["s2", 0.7], // the line's actions; «ملاحظة»; its sheet
  ["s3", 4.6], // the note typed and saved; then the line kept
  ["s4", 0.8], // «أدوات الدرس», الكُنَّاشة, each as it is named; the summary typed («فيحفظها فقيه وأنت تكتب»)
  ["s5", 2.0], // saved by itself (the summary's typing ends, the keyboard put away); close on the tab bar, مساحتي
  ["s6", 0.9], // «متابعة الاستماع»
  ["@resume", 0.35], // the lesson goes on where it was left
  ["cta", 1.2],
];
const END_HOLD = 2.4;
export const f3Timeline = (): Timeline =>
  buildTimeline("feature-3-ar", "ar", { ...(voF3 as Record<string, VoClip>), cta: (voCta as Record<string, VoClip>).cta }, F3_PLAN, END_HOLD);

const edit = (tl: Timeline) => {
  const { S, E, cue } = tl;
  const ed = editor(k, L);
  const { show, tap, letters, veils, rises, drops, K } = ed;
  const sheets: Sheet[] = [];
  const spots: Spot[] = [];
  const outs: SheetOut[] = [];

  // the lesson, watched
  const watch = k.before("start-study");
  show(0, watch, watch);
  // «ابدأ الدراسة»: the transcript, the 48:17 line lit (the page in one frame in the app: old, the blank page, new)
  const studyAt = cue("s1", "يكتفي") + 0.05;
  const study = k.rest(k.start("start-study") + 0.05);
  tap("start-study", studyAt, 0, { to: study });
  veils.push({ from: studyAt - 0.02, at: studyAt + 0.14, dur: 0.3, r: BELOW_PLAYER, color: L.PAGE });
  veils.push({ from: studyAt - 0.02, at: studyAt, dur: 0.14, r: BELOW_PLAYER, src: watch });

  // «اكتب فائدتك على السطر نفسه»: the line's actions (in one frame: dissolved), «ملاحظة», its sheet (drawn)
  const menuAt = S("s2") - 0.35;
  const menu = k.rest(k.start("line-menu") + 0.02);
  tap("line-menu", menuAt, 0, { from: study, to: menu, xf: 0.16 });
  const noteAt = cue("s2", "فائدتك") + 0.05;
  const noteUp = k.rest(k.arrive(k.mark("add-note"), 5000) + 0.1);
  tap("add-note", noteAt, "hold", { from: menu });
  ed.early("add-note", 0.2);
  show(noteAt + SHEET, noteUp, noteUp);
  // its field: the keyboard rises and the sheet grows over the page (drawn)
  const fieldAt = Math.max(cue("s2", "نفسه") - 0.1, noteAt + SHEET + 0.45);
  const typing0 = T.keys["type-note"][0];
  const expanded = k.rest(k.lastChange(k.mark("tap-note"), typing0 - 0.2, 3000, k.mark("tap-note") + 1.2) + 0.05);
  // (the grown sheet covers the player: the whole page under the status bar dissolves to it)
  tap("tap-note", fieldAt, 0, { from: noteUp, keyboard: { scroll: 0, over: expanded, top: 348 } });
  // the note, a letter at a time
  const typeAt = fieldAt + L.RISE + 0.35;
  const note = letters("type-note", typeAt, "قيّد الفوائد أوّلًا بأوّل.", 0.1);
  // «حفظ الملاحظة»: the sheet and its keyboard go (drawn: the app drops the keyboard in steps as the sheet shrinks, then
  // slides it away), «حُفظت الملاحظة»
  const saveAt = note.end + 0.45;
  const saved = k.rest(k.start("save-note", 200) + 0.55);
  const full = k.before("save-note", 0.6);
  tap("save-note", saveAt, "hold", { from: full });
  show(saveAt, saved, saved);
  outs.push({ at: saveAt, dur: SHEET_OUT, under: full, top: L.FIXED[0][1] + 198, dim: 0.41 });
  K.saved = saveAt;
  sheets.push({ at: noteAt, dur: SHEET, top: NOTE_TOP, over: noteUp, until: 0, dim: 0.41, end: fieldAt + 0.05 });

  // «واحفظ الموضع لترجع إليه»: the line's actions again, «حفظ»: the line kept, «أُضيفت الإشارة المرجعية»
  const menu2At = S("s3") - 0.4;
  const menu2 = k.rest(k.start("line-menu-2") + 0.02);
  tap("line-menu-2", menu2At, 0, { from: saved, to: menu2, xf: 0.16 });
  const markAt = cue("s3", "الموضع") + 0.05;
  const marked = k.rest(k.start("bookmark") + 0.3);
  tap("bookmark", markAt, 0, { from: menu2, to: marked, xf: 0.16 });

  // «ومن «أدوات الدرس» افتح كُنّاشتك»: «أدوات الدرس» (its sheet drawn), «الكُنَّاشة»: its page, each as it is named
  const toolsAt = cue("s4", "أدوات") - 0.12;
  const toolsUp = k.rest(k.start("tools", 200) + 0.3);
  tap("tools", toolsAt, "hold", { from: marked });
  ed.early("tools");
  show(toolsAt + SHEET, toolsUp, toolsUp);
  const bookAt = Math.max(cue("s4", "كونناشتك") - 0.1, toolsAt + SHEET + 0.45);
  const book = k.rest(k.start("notebook", 200) + 0.25);
  tap("notebook", bookAt, 0.3, { from: toolsUp, xf: 0.1 });
  show(bookAt + 0.3, book, book);
  sheets.push({ at: toolsAt, dur: SHEET, top: TOOLS_TOP, over: toolsUp, until: bookAt - 0.02, dim: 0.41, end: bookAt });
  // its editor: the keyboard rises (drawn; the app scrolls the page up and back down as the first letter lands)
  const book0 = T.keys["type-book"][0];
  const editAt = Math.max(cue("s4", "ولخص") - 0.3, bookAt + 0.6);
  tap("tap-notebook", editAt, 0, { from: book, keyboard: { scroll: BOOK_SCROLL, over: book0 + 0.12, top: L.FIXED[0][1] } });
  const sumAt = editAt + L.RISE + 0.25;
  const sum = letters("type-book", sumAt, "الحفظ مع التقييد، والمراجعة كل أسبوع.", 0.095);
  K.summary = sum.end;
  // saved by itself: the keyboard put away (drawn), «حُفظت التغييرات» under the summary (not lifted: owner 2026-12-07)
  const dropAt = sum.end + 0.55;
  const bookSaved = k.rest(k.start("done-book", 200) + 0.35);
  tap("done-book", dropAt, 0, { from: k.before("done-book", 0.6), to: bookSaved });
  drops.push({ at: dropAt, dur: 0.32, under: k.before("done-book", 0.6), over: bookSaved, scroll: BOOK_SCROLL });

  // «وتجد ذلك كلَّه في مساحتي»: the tab (the camera close on the tab bar), its page (from the tab, dissolved to the page loaded: never its loading logo)
  const spaceAt = cue("s5", "مساحتي") - 0.25;
  const space = k.rest(k.arrive(k.start("myspace") + 0.6, 3000) + 0.1);
  // (the page: old, the blank page, new; the tab bar's own change dissolved)
  tap("myspace", spaceAt, 0, { from: bookSaved, to: space });
  const PAGE_R: Rect = { x: 0, y: L.FIXED[0][1], w: SW, h: L.FIXED[1][0] - L.FIXED[0][1] };
  veils.push({ from: spaceAt - 0.02, at: spaceAt + 0.14, dur: 0.3, r: PAGE_R, color: L.PAGE });
  // (the old page around the player: the player's own box in the take is YouTube's cover, never shown; his video fades
  // there over the blank page)
  veils.push({ from: spaceAt - 0.02, at: spaceAt, dur: 0.14, r: { x: 0, y: PAGE_R.y, w: SW, h: PLAYER.y - PAGE_R.y }, src: bookSaved });
  veils.push({ from: spaceAt - 0.02, at: spaceAt, dur: 0.14, r: { x: 0, y: PLAYER.y + PLAYER.h, w: SW, h: L.FIXED[1][0] - PLAYER.y - PLAYER.h }, src: bookSaved });
  veils.push({ from: spaceAt - 0.02, at: spaceAt, dur: 0.3, r: { x: 0, y: L.FIXED[1][0], w: SW, h: SH - L.FIXED[1][0] }, src: bookSaved });
  // «وتتابع من حيث توقفت»: «متابعة الاستماع»; once the finger has lifted, the lesson pushed in (drawn: the app shows
  // its loading logo while it opens it), the page as the app opened it (second take), where it was left
  const resumeAt = cue("s6", "وتتابع") + 0.1;
  tap("resume", resumeAt, "hold", { from: space });
  const pushAt = resumeAt + 0.32;
  K.push = pushAt;
  K.space = spaceAt;

  // his video: playing to his words and through them, held where it was left (the student writing), then going on
  const video = (t: number) => {
    const yt =
      t < S("@sheikh") ? VOICE_FROM + (t - S("@sheikh")) :
      t < E("@sheikh") ? VOICE_FROM + (t - S("@sheikh")) :
      t < S("@resume") ? VOICE_TO :
      RESUME_FROM + (t - S("@resume"));
    return Math.max(0, yt + LEAD_YT - VIDEO_FROM);
  };
  // hidden while the note's sheet covers the player (from its rise to its going)
  // and on مساحتي (the lesson's page left), until it is pushed back in
  const videoOpacity = (t: number) =>
    (1 - ramp(t, fieldAt + 0.1, L.RISE * 0.6, ease.inOut) * (t < saveAt ? 1 : 0)) * (1 - ramp(t, spaceAt - 0.01, 0.14, ease.inOut));
  // carried up with the page while الكُنَّاشة's keyboard is up
  const videoDy = (t: number) => -BOOK_SCROLL * (t < dropAt ? ease.outQuint(clamp((t - editAt) / L.RISE)) : 1 - ease.inOut(clamp((t - dropAt) / 0.32)));
  // the toasts over the player (from the footage while they show)
  const toasts = [
    { from: saveAt + SHEET_OUT * 0.7, to: menu2At - 0.05 },
    { from: markAt, to: toolsAt - 0.05 },
  ];
  const done = ed.done();
  return { ...done, sheets, spots, outs, video, videoOpacity, videoDy, toasts, studyAt, saveAt, toolsAt, resumeAt, pushAt, fieldAt, space };
};

/** Where the lesson's page is (its x offset, capture px) while it is pushed in, or 0. */
const pushX = (at: number, t: number) => (t < at ? null : t < at + PUSH ? -(1 - pushShift(t, at, PUSH)) * SW : 0);

const useCamera = (tl: Timeline, ed: ReturnType<typeof edit>, W: number, H: number, tall: boolean, t: number) => {
  const { S, E } = tl;
  const top = tall ? 470 : 300;
  const rows = rowsShot(SW, SH, W, H, top, tall ? 50 : 30);
  const P = <A,>(a: A, b: A) => (tall ? a : b);
  const OPEN = (extra = {}) => rows(-90, SH + 90, extra);
  const WATCH = P(rows(348, 1950), rows(348, 1620));
  const STUDY = P(rows(348, 2290), rows(348, 1900));
  const NOTE = P(rows(560, 2622), rows(700, 2622));
  const LINE = P(rows(348, 2000), rows(348, 1800));
  const TOOLS = P(rows(780, 2622), rows(800, 2622));
  const BOOK = P(rows(348, 2622), rows(500, 2622));
  const SPACE = P(rows(150, 2290), rows(200, 1900));
  const TABBAR = tabShot(SW, SH, W, H, tall);
  const { K } = ed;
  const key = (time: number, pose: object, hold = false) => ({ t: time, pose, hold });
  return path([
    key(0, OPEN({ ry: -7, rx: 2 })),
    key(0.8, OPEN(), true),
    key(1.2, OPEN(), true),
    key(S("s1") + 0.3, WATCH, true),
    key(ed.studyAt - 0.45, WATCH, true),
    key(ed.studyAt + 0.6, STUDY, true),
    key(K["add-note"] - 0.4, STUDY, true),
    key(K["add-note"] + 0.4, NOTE, true),
    key(ed.saveAt + 0.3, NOTE, true),
    key(ed.saveAt + 1.0, LINE, true),
    key(ed.toolsAt - 0.4, LINE, true),
    key(ed.toolsAt + 0.5, TOOLS, true),
    key(K.notebook - 0.35, TOOLS, true),
    key(K.notebook + 0.6, BOOK, true),
    // close on the tab bar for مساحتي, then out to its page before «متابعة الاستماع»
    key(K.space - 1.1, BOOK, true),
    key(K.space - 0.2, TABBAR, true),
    key(K.space + 0.45, TABBAR, true),
    key(K.space + 1.3, SPACE, true),
    key(K.push - 0.35, SPACE, true),
    key(K.push + PUSH + 0.2, WATCH, true),
    key(E("@resume") + 0.1, WATCH, true),
    key(S("cta") - 0.8, WATCH, true),
    key(S("cta") + 0.25, rows(-1400, SH + 1400)),
  ])(t);
};

const CAPTIONS: Record<string, string> = {
  s1: "طالب العلم لا يكتفي بالسماع.",
  "@sheikh": "ولهذا قيل: العلمُ صيدٌ، والكتابةُ قيدُه.",
  s2: "اكتب فائدتك على السطر نفسه،",
  s3: "واحفظ الموضع لترجع إليه،",
  s4: "ومن «أدوات الدرس» افتح كُنّاشتك، ولخّص فيها الدرس، فيحفظها فقيه وأنت تكتب.",
  s5: "وتجد ذلك كلّه في «مساحتي»،",
  s6: "وتتابع من حيث توقفت.",
  "@resume": "قيّد صيودك بالحبال الواثقة.",
};

export const Feature3: React.FC<{ shape: Shape; debug?: boolean }> = ({ shape, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const tl = f3Timeline();
  const tall = shape === "9x16";
  const u = W / 1080;
  const ed = edit(tl);
  const cam = useCamera(tl, ed, W, H, tall, t);
  // 4:5: taller while the title is up (its words reach ≈300 px) and the phone starts up under it
  const band = tall ? 360 : 230 + 90 * (1 - ramp(t, tl.S("s1"), 0.5));
  const phoneOut = ramp(t, tl.S("cta") - 0.5, 0.7, ease.in);
  const S = { file: T.file, L };
  const now = takeTime(ed.beats, t);
  const px = pushX(ed.pushAt, t);
  const lines = { t, top: (tall ? 110 : 44) * u, size: (tall ? 62 : 50) * u, width: W - 120 * u, captions: CAPTIONS };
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
              <Veils {...S} list={ed.veils} t={t} />
              {px === null && <PlayerVideo src={VIDEO} r={PLAYER} at={ed.video(t)} opacity={ed.videoOpacity(t)} dy={ed.videoDy(t)} clipTop={L.FIXED[0][1] + 198} />}
              {ed.toasts.map((w, i) =>
                t > w.from - 0.05 && t < w.to + 0.3 ? (
                  <div key={i} style={{ position: "absolute", left: TOAST.x, top: TOAST.y, width: TOAST.w, height: TOAST.h, borderRadius: 30, boxShadow: "0 8px 24px rgba(0,0,0,0.12)", overflow: "hidden", opacity: ramp(t, w.from, 0.2, ease.inOut) * (1 - ramp(t, w.to, 0.25, ease.inOut)) }}>
                    <div style={{ position: "absolute", left: -TOAST.x, top: -TOAST.y, width: SW, height: SH }}>
                      <Patch file={T.file} time={now} r={TOAST} sw={SW} sh={SH} />
                    </div>
                  </div>
                ) : null,
              )}
              <Sheets file={T.file} list={ed.sheets} t={t} L={L} player={PLAYER} now={now} bar={PILL_TOP} />
              <SheetOuts file={T.file} list={ed.outs} t={t} L={L} />
              <Push src={T.file} overSrc={TR.file} t={t} at={ed.pushAt} dur={PUSH} under={ed.space} over={RESUMED} w={SW} h={SH} fixed={[L.FIXED[0]]} />
              {px === 0 && <Patch file={TR.file} time={RESUMED} r={{ x: 0, y: 0, w: SW, h: SH }} sw={SW} sh={SH} />}
              {px !== null && <PlayerVideo src={VIDEO} r={PLAYER} at={ed.video(t)} dx={px} />}
              <Spotlight list={ed.spots} t={t} />
              <Touches k={k} taps={ed.taps} t={t} />
            </IPhone>
          </Obj>
        </World>
      </AbsoluteFill>
      {/* 4:5: the phone sits close under the title and its top passes under it as the camera moves (from 1.2 s): the band
          is in before (9:16: the title has gone before the phone gets there) */}
      <TopVeil H={H} band={band} opacity={(tall ? ramp(t, tl.S("s1") - 0.6, 0.6) : ramp(t, 0.8, 0.35)) * (1 - ramp(t, tl.S("cta") - 0.6, 0.5))} />
      <Title name="أدوات المدارسة" t={t} until={tl.S("s1")} top={(tall ? 120 : 60) * u} u={u} />
      <Lines tl={tl} ids={["s1", "@sheikh", "s2", "s3", "s4", "s5", "s6"]} sheikh="@sheikh" linger={{ "@sheikh": 1.0, s6: 0.15 }} {...lines} />
      <Lines tl={tl} ids={["@resume"]} sheikh="@resume" linger={{ "@resume": 1.0 }} {...lines} />
      <EndCard tl={tl} t={t} shape={shape} u={u} />
      <PhoneAudio tl={tl} ed={ed} src={(id) => (id === "cta" ? "audio/vo/cta/ar/cta.wav" : id.startsWith("@") ? `audio/inserts/f3/${id.slice(1)}.wav` : `audio/vo/f3/ar/${id}.wav`)} />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 30, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} cut {cutAt(ed.beats, t)} src {now.toFixed(2)}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const feature3Duration = () => f3Timeline().duration;
export const feature3Edit = () => edit(f3Timeline());
