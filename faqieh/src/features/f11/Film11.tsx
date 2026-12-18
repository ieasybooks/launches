import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import take from "../../data/f11-take.json";
import voCta from "../../data/vo-cta-ar.json";
import voF11 from "../../data/vo-f11-ar.json";
import { loadFonts } from "../../lib/fonts";
import { clamp, ease, ramp } from "../../lib/motion";
import { buildTimeline, type Plan, type Timeline, type VoClip } from "../../lib/timeline";
import { IPhone } from "../../parts/devices";
import { Wall } from "../../v2/scenes/Room";
import { Obj, path, World } from "../../v2/world";
import { cutAt, EndCard, Footage, Lines, Push, type Shape, takeTime, Title, TopVeil } from "../parts";
import { aim, editor, kit, type Layout, Patch, PhoneAudio, PlayerVideo, type Rect, rowsShot, type Scroll, Scrolls, type Spot, Spotlight, Still, tabShot, type Take, Touches, Veils } from "../phone";

// Feature film 11, «حسابك في ثانية» (docs/script-features.md, 2026-12-08): مطلق الجاسر (Kuwait), «شرح صفوة أصول الفقه
// للسعدي | المجلس الأول» (faqieh.com media 99219), his line at 1:27:05, «من سلك طريقًا يلتمس فيه علمًا سهّل الله له به
// طريقًا إلى الجنة». Two recorded iPhone takes joined on one clock (scripts/features/join_takes.py f11 f11a): a visitor
// (capture/ios test22F11Visitor: a web store never signed in) on the lesson, the line's ⋮, «حفظ», the sign-in sheet
// (Google's and Apple's buttons: located, never tapped); then the demo account (test23F11Account): the line's ⋮, «حفظ»
// (the bookmark written), مساحتي, the settings, «إدارة الحساب», down to «حذف الحساب» (never tapped). The demo account's
// email on the settings screens is covered by a neutral one (scripts/features/patch_email.py). Apple's own sign-in sheet
// is not filmed: the finger lands on «تسجيل الدخول باستخدام Apple» and the sheet goes down on the signed-in lesson.

const T = take as unknown as Take;
const k = kit(T);
const SW = 1206;
const SH = 2622;
const FRAME = SW * 0.035;
const F = 1800;
const L: Layout = { SW, SH, LEAD: 0.32, RISE: 0.42, FIXED: [[0, 150], [2290, 2622]], GLASS_TOP: 1456, KB_TOP: 1630, PAGE: "#ffffff" };
const PUSH = 0.5;
const MODAL = 0.48;

/** Where things are on the take's screen (capture px, measured on its frames). */
const PLAYER: Rect = { x: 0, y: 348, w: 1206, h: 678 };
/** the floating tab bar's pill: from here down, the bar (and the page under its glass) */
const PILL_TOP = 2372;
const PAGE: Rect = { x: 0, y: L.FIXED[0][1], w: SW, h: PILL_TOP - L.FIXED[0][1] };
const TOAST: Rect = { x: 70, y: 372, w: 1066, h: 150 }; // «أُضيفت الإشارة المرجعية», over the player's top
/** the sign-in sheet's card starts here (the dimmed page and the status bar above it) */
const MODAL_TOP = 182;
/** the visitor's lesson playing, its 1:27:05 line lit at the top of the transcript (the transcript reaches it at
 *  18.3 s; the line's ⋮ is tapped at 26.4 s: owner 2026-12-08, v1 showed the 1:26:45 line, then 1:27:05 at the ⋮) */
const VISITOR_PAGE = 24.0;
/** the sign-in sheet, settled (it rises 0.15 s after «حفظ») */
const MODAL_UP = 33.0;
/** the demo account's lesson, the same line lit */
const SIGNED_PAGE = 78.5;
/** مساحتي chosen: the tab bar settled over the page still loading, nothing under its glass; the same bar, to the
 *  pixel, as at the foot of the account's page (measured: mean difference 0.3). Held from the tab's own animation to
 *  the end (owner 2026-12-08: the page's lines under the glass, and a button passing under it, read as glitches). */
const BAR_CLEAN = 99.8;
/** مساحتي's four cards (measured on its frame): الملاحظات and الكُنّاشات, then السجل and الإشارات المرجعية, whose
 *  foot is under the tab bar */
const CARDS = {
  notes: { x: 36, y: 1404, w: 548, h: 473 },
  notebooks: { x: 621, y: 1404, w: 548, h: 473 },
  history: { x: 36, y: 1916, w: 548, h: 471 },
  bookmarks: { x: 621, y: 1916, w: 548, h: 471 },
};
/** each card's lens: a little outside it, whole (owner 2026-12-08: v1 cut the lower row's above its foot); the lower
 *  row's ends where the tab bar begins */
const cardLens = (r: Rect): Rect => ({ x: r.x - 7, y: r.y - 7, w: r.w + 14, h: Math.min(r.y + r.h + 7, PILL_TOP - 6) - (r.y - 7) });
/** «حذف الحساب»'s card at the foot of the account's page (measured on its frame) */
const DELETE_CARD: Rect = { x: 37, y: 1441, w: 1131, h: 881 };

/** His lesson's video (public/video/lesson-99219-5205.mp4 starts at YouTube 5205 s; YouTube 0.0354 s ahead of the hosted
 *  audio, whose clock his voice keeps). */
const VIDEO = "video/lesson-99219-5205.mp4";
const VIDEO_FROM = 5205;
const LEAD_YT = 0.0354;
const VOICE_FROM = 5229.15; // «من سلك طريقًا…» (data/f11/inserts.json sheikh)

export const F11_PLAN: Plan = [
  ["s1", 1.7], // the feature's name over the lesson playing (a visitor), the 1:27:05 line lit; «فائدة تريد أن تحفظها؟»: ⋮, «حفظ»
  ["s2", 0.85], // the sign-in sheet; Google's, then Apple's button; the finger on Apple's
  ["s3", 0.95], // the sheet down: signed in, the same lesson; ⋮, «حفظ»: the line kept
  ["@sheikh", 0.3], // his words
  ["s4_1", 0.75], // close on the tab bar, مساحتي («وتجدها في «مساحتي»»); down to its cards: the saved line's, lifted
  ["s4_2", 0.9], // «مع كُنّاشاتك وملاحظاتك وسجلّك»: the lens to each card as it is named
  ["s5", 0.6], // the settings, «إدارة الحساب», down to «حذف الحساب»
  ["cta", 2.2],
];
const END_HOLD = 2.4;
export const f11Timeline = (): Timeline =>
  buildTimeline("feature-11-ar", "ar", { ...(voF11 as Record<string, VoClip>), cta: (voCta as Record<string, VoClip>).cta }, F11_PLAN, END_HOLD);

/** The native sign-in sheet sliding up over the page (or down off it), drawn from its settled frame: the page dimmed, the
 *  card (rows from MODAL_TOP down) moving, the dimmed band above it fading in with it. */
type Modal = { at: number; dur: number; sheet: number; page: number; down?: boolean };

const edit = (tl: Timeline) => {
  const { S, E, cue } = tl;
  const ed = editor(k, L);
  const { show, tap, veils, K } = ed;
  const spots: Spot[] = [];
  const scrolls: Scroll[] = [];
  const modals: Modal[] = [];
  const pushes: { at: number; under: number; over: number }[] = [];

  // a visitor on the lesson: it plays, the 1:27:05 line lit
  show(0, VISITOR_PAGE, VISITOR_PAGE);
  // «فائدة تريد أن تحفظها؟»: the line's ⋮ (its actions in one frame in the app: dissolved), «حفظ»
  const menuAt = cue("s1", "تريد") - 0.05;
  const menu = k.rest(k.start("menu") + 0.02);
  tap("menu", menuAt, 0, { from: VISITOR_PAGE, to: menu, xf: 0.16 });
  const saveAt = Math.max(cue("s1", "تحفظها") + 0.1, menuAt + 0.75);
  tap("save", saveAt, "hold", { from: menu });
  ed.early("save", 0.18);
  // the bar closes; the sheet rises (drawn) once the finger's ring is gone (the app: 0.15 s after), and is held
  const closed = k.before("save", 0.3);
  show(saveAt, closed, closed);
  const modalAt = saveAt + 0.22;
  modals.push({ at: modalAt, dur: MODAL, sheet: MODAL_UP, page: closed });
  show(modalAt + MODAL, MODAL_UP, MODAL_UP);
  K.modal = modalAt;

  // «سجّل دخولك بجوجل أو Apple، بلمسة واحدة»: one lens from Google's button to Apple's; the finger on Apple's
  const google = k.box("google");
  const apple = k.box("apple");
  const pad = (r: Rect, d: number): Rect => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });
  const gAt = cue("s2", "بجوجل") - 0.1;
  const aAt = cue("s2", "آبل") - 0.18;
  const touchAt = cue("s2", "بلمسة") + 0.05;
  spots.push({ from: gAt, to: touchAt - 0.05, rect: pad(google, 12), radius: 36, moves: [{ at: aAt, rect: pad(apple, 12), dur: 0.36 }] });
  ed.taps.push({ step: "apple", at: touchAt, hold: 0.14 });
  K.apple = touchAt;

  // signed in: the sheet goes down on the same lesson (the demo account's take)
  const downAt = touchAt + 0.55;
  modals.push({ at: downAt, dur: MODAL, sheet: MODAL_UP, page: SIGNED_PAGE, down: true });
  show(downAt, SIGNED_PAGE, SIGNED_PAGE);
  K.down = downAt;

  // «فيحفظها لك فقيه»: ⋮, «حفظ» (its menu item): the line kept, «أُضيفت الإشارة المرجعية»
  const menu2At = Math.max(S("s3") - 0.15, downAt + MODAL + 0.35);
  const menu2 = k.rest(k.start("b:menu") + 0.02);
  tap("b:menu", menu2At, 0, { from: SIGNED_PAGE, to: menu2, xf: 0.16 });
  const save2At = Math.max(cue("s3", "فيحفظها") + 0.25, menu2At + 0.7);
  const saved = k.rest(k.start("b:save", 200) + 0.35);
  tap("b:save", save2At, 0, { from: menu2, to: saved, xf: 0.16 });
  K.saved = save2At;

  // «وتجدها في «مساحتي»»: close on the tab bar, مساحتي (the page: old, blank, new, its loading logo cut; the bar: its
  // own pill gliding to مساحتي, played from the take, then held settled)
  const spaceAt = cue("s4_1", "مساحتي") - 0.3;
  const space = k.rest(k.mark("myspace") + 0.9);
  tap("myspace", spaceAt, 0, { from: saved, to: space });
  veils.push({ from: spaceAt - 0.02, at: spaceAt + 0.14, dur: 0.3, r: PAGE, color: L.PAGE });
  veils.push({ from: spaceAt - 0.02, at: spaceAt, dur: 0.14, r: PAGE, src: saved });
  const bar = { at: spaceAt - 0.01, from: k.start("myspace") - 0.01 };
  K.space = spaceAt;
  // down to its cards: the saved line's (the bookmarks: «وتجدها») in the pause, then each as it is named
  const bookAt = spaceAt + 0.85;
  K.cards = bookAt;
  spots.push({
    from: bookAt, to: E("s4_2") + 0.35, rect: cardLens(CARDS.bookmarks), radius: 40,
    moves: [
      { at: Math.max(cue("s4_2", "كناشاتك") - 0.12, bookAt + 0.8), rect: cardLens(CARDS.notebooks) },
      { at: cue("s4_2", "وملاحظاتك") - 0.12, rect: cardLens(CARDS.notes) },
      { at: cue("s4_2", "وسجلك") - 0.12, rect: cardLens(CARDS.history) },
    ],
  });

  // «الحساب مجاني، ولا نبيع بياناتك، ومن الإعدادات تحذفه متى شئت»: the settings (pushed in, drawn), «إدارة الحساب»
  // (pushed in), down to «حذف الحساب» (drawn), lifted
  const setAt = cue("s5", "الإعدادات") - 0.15;
  const settings = k.rest(k.mark("settings") + 0.4);
  tap("settings", setAt, "hold", { from: space });
  pushes.push({ at: setAt + 0.02, under: space, over: settings });
  show(setAt + 0.02 + PUSH, settings, settings);
  const accAt = Math.max(cue("s5", "تحذفه") - 0.55, setAt + PUSH + 0.55);
  const account = k.rest(k.mark("account") + 0.4);
  tap("account", accAt, "hold", { from: settings });
  pushes.push({ at: accAt + 0.02, under: settings, over: account });
  show(accAt + 0.02 + PUSH, account, account);
  K.settings = setAt;
  K.account = accAt;
  const bottom = k.rest(k.mark("scroll-last-done") + 0.3);
  const scrollAtT = accAt + PUSH + 0.25;
  K.scroll = scrollAtT;
  // (the three drags of the take as one: their settled frames between, at their offsets measured by template match:
  // 870, 870, then 351 to the page's end; the page drawn down to the screen's foot, under the held tab bar, its rows
  // there from the frames that had them above the bar)
  const mid1 = k.rest(k.mark("scroll-0-done") + 0.3);
  const mid2 = k.rest(k.mark("scroll-1-done") + 0.3);
  scrolls.push({
    step: "scroll-0", at: scrollAtT, under: account, after: bottom, total: 2091, y0: L.FIXED[0][1] + 110, y1: SH, srcBottom: PILL_TOP, dur: 1.3, finger: 640,
    via: [{ time: mid1, off: 870 }, { time: mid2, off: 1740 }],
  });
  show(scrollAtT + 1.3, bottom, bottom);
  // «حذف الحساب»: its whole card lifted (owner 2026-12-08: v1's lens stopped above its foot)
  const DELETE: Rect = { x: DELETE_CARD.x - 7, y: DELETE_CARD.y - 7, w: DELETE_CARD.w + 14, h: DELETE_CARD.h + 14 };
  spots.push({ from: scrollAtT + 1.35, to: S("cta") - 0.6, rect: DELETE, radius: 44 });

  // his video: one clock, his words at @sheikh; dimmed by the sheet while it is up
  const video = (t: number) => Math.max(0, VOICE_FROM + (t - S("@sheikh")) + LEAD_YT - VIDEO_FROM);
  const videoOpacity = (t: number) => 1 - ramp(t, spaceAt - 0.01, 0.14, ease.inOut);
  const toast = { from: save2At + 0.1, to: S("@sheikh") + 2.2 };
  const done = ed.done();
  return { ...done, scrolls, spots, modals, pushes, video, videoOpacity, toast, bar, modalAt, downAt, spaceAt };
};

const ModalSlide: React.FC<{ m: Modal; t: number; video: number }> = ({ m, t, video }) => {
  if (t < m.at || t >= m.at + m.dur) return null;
  const p0 = ease.outQuint(clamp((t - m.at) / m.dur));
  const p = m.down ? 1 - ease.inOut(clamp((t - m.at) / m.dur)) : p0;
  const S = { file: T.file, sw: SW, sh: SH };
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, overflow: "hidden", background: "#000" }}>
      <Still {...S} time={m.page} top={0} bottom={SH} />
      {/* his video goes on under the sheet (the page's own frame of it is another moment) */}
      <PlayerVideo src={VIDEO} r={PLAYER} at={video} />
      <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${(0.22 * p).toFixed(3)})` }} />
      {/* the band above the card as the settled sheet shows it (the page pushed back, dimmed), coming in with it */}
      <Still {...S} time={m.sheet} top={0} bottom={MODAL_TOP} opacity={p} />
      <Still {...S} time={m.sheet} top={MODAL_TOP} bottom={SH} dy={(SH - MODAL_TOP + 40) * (1 - p)} />
    </div>
  );
};

const useCamera = (tl: Timeline, ed: ReturnType<typeof edit>, W: number, H: number, tall: boolean, t: number) => {
  const { S, E } = tl;
  const top = tall ? 470 : 300;
  const rows = rowsShot(SW, SH, W, H, top, tall ? 50 : 30);
  const P = <A,>(a: A, b: A) => (tall ? a : b);
  const OPEN = (extra = {}) => rows(-90, SH + 90, extra);
  // 4:5 (2026-12-08): in 4:5 the page comes up close under the narration's words, so each held shot puts plain page
  // under them, as 9:16 does: the sheet's own bar (its «تم», «تسجيل الدخول») just below the line, not behind it; the
  // tab bar reached by a pan at the lesson's scale, the video under the line (closer, the transcript's text was
  // behind it); the four cards with the bottom of the resume card and the blank above «أدوات الدراسة» under the line
  // (its time and button were behind the words), the tab bar whole; مساحتي and the settings 60 px lower, the island
  // below the second line.
  const LESSON = P(rows(348, 2000), rows(348, 1700));
  const SHEET = P(rows(560, 2100), rowsShot(SW, SH, W, H, 120, 30)(270, 1790));
  const SPACE = P(rows(150, 2290), rows(183, 2173));
  // down on its four cards, close (owner 2026-12-08: «zoom down and highlight the whole card»)
  const CARDS_SHOT = P(rows(1330, 2470), aim(SW, SH, W, H, SW / 2, 1210, 0.86, W / 2, 80));
  const SETTINGS = P(rows(150, 2290), rows(183, 2173));
  const DELETE = P(rows(1100, 2622), rows(1250, 2622));
  const TABBAR = tall ? tabShot(SW, SH, W, H, tall) : aim(SW, SH, W, H, SW / 2, 2468, 1020 / 1352, W / 2, 1240);
  const { K } = ed;
  const key = (time: number, pose: object, hold = false) => ({ t: time, pose, hold });
  return path([
    key(0, OPEN({ ry: -7, rx: 2 })),
    key(0.8, OPEN(), true),
    key(1.2, OPEN(), true),
    key(S("s1") + 0.2, LESSON, true),
    key(K.modal + 0.1, LESSON, true),
    key(K.modal + 0.8, SHEET, true),
    key(K.down - 0.1, SHEET, true),
    key(K.down + 0.6, LESSON, true),
    // close on the tab bar for مساحتي, then out to its page
    key(K.space - 0.95, LESSON, true),
    key(K.space - 0.2, TABBAR, true),
    key(K.space + 0.4, TABBAR, true),
    key(K.space + 1.2, CARDS_SHOT, true),
    key(E("s4_2") + 0.3, CARDS_SHOT, true),
    key(Math.min(E("s4_2") + 1.2, K.settings - 0.25), SPACE, true),
    key(K.settings - 0.2, SPACE, true),
    key(K.settings + 0.6, SETTINGS, true),
    key(K.scroll + 0.2, SETTINGS, true),
    key(K.scroll + 1.3, DELETE, true),
    key(S("cta") - 0.8, DELETE, true),
    key(S("cta") + 0.25, rows(-1400, SH + 1400)),
  ])(t);
};

const CAPTIONS: Record<string, string> = {
  s1: "فائدة تريد أن تحفظها؟",
  s2: "سجّل دخولك بجوجل أو Apple، بلمسة واحدة،",
  s3: "فيحفظها لك فقيه،",
  "@sheikh": "من سلك طريقًا يلتمس فيه علمًا، سهّل الله له به طريقًا إلى الجنة.",
  s4_1: "وتجدها في «مساحتي»،",
  s4_2: "مع كُنّاشاتك وملاحظاتك وسجلّك.",
  s5: "الحساب مجاني، ولا نبيع بياناتك، ومن الإعدادات تحذفه متى شئت.",
};

export const Feature11: React.FC<{ shape: Shape; debug?: boolean }> = ({ shape, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const tl = f11Timeline();
  const tall = shape === "9x16";
  const u = W / 1080;
  const ed = edit(tl);
  const cam = useCamera(tl, ed, W, H, tall, t);
  // 4:5: the band rises to just under the line while the camera is down on the four cards, so their tops stay clear
  // (it moves with the camera, both ways)
  const cardsIn = ed.K.space + 0.4;
  const cardsOut = tl.E("s4_2") + 0.3;
  const cardsBand = ramp(t, cardsIn, 0.8, ease.inOut) * (1 - ramp(t, cardsOut, Math.min(tl.E("s4_2") + 1.2, ed.K.settings - 0.25) - cardsOut, ease.inOut));
  const band = tall ? 360 : 230 + 90 * (1 - ramp(t, tl.S("s1"), 0.5)) - 105 * cardsBand;
  const phoneOut = ramp(t, tl.S("cta") - 0.5, 0.7, ease.in);
  const S = { file: T.file, L };
  const now = takeTime(ed.beats, t);
  const modalOn = ed.modals.some((m) => t >= m.at && t < m.at + m.dur) || (t >= ed.modalAt && t < ed.downAt);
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
              {!modalOn && <PlayerVideo src={VIDEO} r={PLAYER} at={ed.video(t)} opacity={ed.videoOpacity(t)} clipTop={L.FIXED[0][1] + 198} />}
              {t > ed.toast.from - 0.05 && t < ed.toast.to + 0.3 && (
                <div style={{ position: "absolute", left: TOAST.x, top: TOAST.y, width: TOAST.w, height: TOAST.h, borderRadius: 30, boxShadow: "0 8px 24px rgba(0,0,0,0.12)", overflow: "hidden", opacity: ramp(t, ed.toast.from, 0.2, ease.inOut) * (1 - ramp(t, ed.toast.to, 0.25, ease.inOut)) }}>
                  <div style={{ position: "absolute", left: -TOAST.x, top: -TOAST.y, width: SW, height: SH }}>
                    <Patch file={T.file} time={now} r={TOAST} sw={SW} sh={SH} />
                  </div>
                </div>
              )}
              {ed.modals.map((m, i) => (
                <ModalSlide key={i} m={m} t={t} video={ed.video(t)} />
              ))}
              {/* the pages slide under the tab bar (held below) as the app slides them */}
              {ed.pushes.map((p, i) => (
                <Push key={i} src={T.file} t={t} at={p.at} dur={PUSH} under={p.under} over={p.over} w={SW} h={SH} fixed={[L.FIXED[0]]} />
              ))}
              <Scrolls {...S} list={ed.scrolls} t={t} />
              {t >= ed.bar.at && (
                <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, clipPath: `inset(${PILL_TOP}px 0 0 0)` }}>
                  <Footage src={T.file} cuts={[{ at: ed.bar.at, from: ed.bar.from, until: BAR_CLEAN }]} t={t} w={SW} h={SH} />
                </div>
              )}
              <Spotlight list={ed.spots} t={t} />
              <Touches k={k} taps={ed.taps} scrolls={ed.scrolls} t={t} />
            </IPhone>
          </Obj>
        </World>
      </AbsoluteFill>
      <TopVeil H={H} band={band} opacity={(tall ? ramp(t, tl.S("s1") - 0.6, 0.6) : ramp(t, 0.8, 0.35)) * (1 - ramp(t, tl.S("cta") - 0.6, 0.5))} />
      <Title name="حسابك في ثانية" t={t} until={tl.S("s1")} top={(tall ? 120 : 60) * u} u={u} />
      {/* 4:5: the line's two parts one after the other, each on one line (two lines reached the page's text) */}
      <Lines tl={tl} ids={tall ? ["s1", "s2", "s3", "@sheikh", ["s4_1", "s4_2"], "s5"] : ["s1", "s2", "s3", "@sheikh", "s4_1", "s4_2", "s5"]} sheikh="@sheikh" linger={{ "@sheikh": 1.0, s5: 1.2 }} {...lines} />
      <EndCard tl={tl} t={t} shape={shape} u={u} />
      <PhoneAudio tl={tl} ed={ed} src={(id) => (id === "cta" ? "audio/vo/cta/ar/cta.wav" : id.startsWith("@") ? `audio/inserts/f11/${id.slice(1)}.wav` : `audio/vo/f11/ar/${id}.wav`)} />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 30, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} cut {cutAt(ed.beats, t)} src {now.toFixed(2)}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const feature11Duration = () => f11Timeline().duration;
export const feature11Edit = () => edit(f11Timeline());
