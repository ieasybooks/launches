import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import take from "../../data/f8-take.json";
import voCta from "../../data/vo-cta-ar.json";
import voF8 from "../../data/vo-f8-ar.json";
import { loadFonts } from "../../lib/fonts";
import { clamp, ease, ramp } from "../../lib/motion";
import { buildTimeline, type Plan, type Timeline, type VoClip } from "../../lib/timeline";
import { IPhone } from "../../parts/devices";
import { Wall } from "../../v2/scenes/Room";
import { Obj, path, World } from "../../v2/world";
import { cutAt, EndCard, Footage, Lines, Push, pushShift, type Shape, takeTime, Title, TopVeil } from "../parts";
import { Drops, editor, kit, type Layout, PhoneAudio, Patch, PlayerVideo, type Rect, Rises, rowsShot, type Spot, Spotlight, Still, type Take, Touches, Veils } from "../phone";

// Feature film 8, «مشايخك في مكان واحد» (docs/script-features.md, 2026-12-08): ماهر ياسين الفحل (Iraq) on the iPhone app,
// one recorded take (capture/ios test26F8Take, FAQIEH_RECORD=ios-f8-take; scripts/features/take2.py f8 ios-f8-take):
// تصفّح's speakers (opened before the take's first step); «الفحل» typed, his card's heart (the demo account: the speaker
// favourited, cleared again with capture/setup_f7.mjs unfav 30); the name erased: the whole list again, his card first;
// his page; «المواد», «مقاطع قصيرة»; his hours; «المواد», «كتاب الاستئذان» typed in its search; the lesson «كتاب الاستئذان
// من شرح صحيح البخاري درايةً وروايةً (6227-6303)» (faqieh.com media 905552) on its video, and his words at 1:04:52:
// «فهذا العلم دين، وانظروا عمّن تأخذون دينكم، كما قال محمد بن سيرين».

const T = take as unknown as Take;
// The lessons' search, its letters' own frames read off the take (take2.py's finder read the field where it was while the
// keyboard rose; the app then scrolled the page back down 228 px at the 10th letter): «كتاب الاستئذان», a letter every
// 0.5 s, the last after the test's pause
T.keys["type-lesson"] = [93.77, 94.25, 94.72, 95.25, 95.73, 96.23, 96.73, 97.22, 97.73, 98.25, 98.72, 99.22, 99.72, 101.73];
const k = kit(T);
const SW = 1206;
const SH = 2622;
const FRAME = SW * 0.035;
const F = 1800;
const L: Layout = { SW, SH, LEAD: 0.32, RISE: 0.42, FIXED: [[0, 150], [2290, 2622]], GLASS_TOP: 1456, KB_TOP: 1630, PAGE: "#ffffff" };
const DROP = 0.32;
const PUSH = 0.5;

/** Where things are on the take's screen (capture px, measured on its frames). */
const PLAYER: Rect = { x: 0, y: 348, w: 1206, h: 678 };
const RESULTS: Rect = { x: 0, y: 790, w: SW, h: L.GLASS_TOP - 790 }; // تصفّح: under the field, above the keyboard
const LIST: Rect = { x: 0, y: 790, w: SW, h: L.FIXED[1][0] - 790 }; // تصفّح: the whole list under the field
const TABS_Y = 900; // his page: the tabs' row (قوائم التشغيل | المواد | مقاطع قصيرة | القنوات)
const BELOW_TABS: Rect = { x: 0, y: 1000, w: SW, h: L.FIXED[1][0] - 1000 }; // his page: the field and the tab's list
/** his page with the keyboard up: the app scrolls it up LESSONS_SCROLL px (its field from y 1041 to 813), then back down
 *  at the 10th letter; the film keeps it up, the field's later letters drawn there from the frames below */
const LESSONS_SCROLL = 228;
const LESSONS_FIELD: Rect = { x: 36, y: 1041, w: 1134, h: 153 };
const NAV_BOTTOM = 290; // his page's bar (his name, back, share) stays put
/** his page's bar's glass ends here (the page under it blurred); below, the page held up is the page as it ends
 *  moved up PAGE_BACK px (measured: rows 348–813 equal to a mean of 0.2) */
const NAV_GLASS = 348;
const PAGE_BACK = 227;
/** the floating tab bar's pill (from here down, the same over every page) */
const PILL_TOP = 2372;
/** his page: hours, lessons, playlists (their row's ink 324–876 × 513–557; the social links' from 586: owner
 *  2026-12-08, v1's lens reached them) */
const STATS: Rect = { x: 300, y: 499, w: 600, h: 72 };
const CARD_RADIUS = 36;
const pad = (r: Rect, d: number): Rect => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });

/** His lesson's video (public/video/lesson-905552-3880.mp4 starts at YouTube 3880 s; YouTube 0.0354 s ahead of the
 *  hosted audio, whose clock his voice keeps). */
const VIDEO = "video/lesson-905552-3880.mp4";
const VIDEO_FROM = 3880;
const LEAD_YT = 0.0354;
const VOICE_FROM = 3892.4; // «فهذا العلم دين…» (data/f8/inserts.json sheikh)

export const F8_PLAN: Plan = [
  ["s1", 1.6], // the feature's name over تصفّح's speakers
  ["s2", 0.45], // «ابحث عن شيخك»: the field, «الفحل», his card; ✓; «واضغط القلب على بطاقته»: the heart
  ["s3", 0.95], // the name erased: the whole list again, his card first, lifted
  ["s4", 0.7], // «وافتح صفحته»: his card, his page pushed in; «قوائم تشغيله» lifted, «ودروسه» «المواد», «ومقاطعه القصيرة»
  ["s5", 0.4], // his hours (and lessons and playlists), lifted
  ["s6", 0.55], // «المواد», its field, «كتاب الاستئذان» typed, the lesson first
  ["@sheikh", 2.3], // the lesson pushed in, on its video: his words
  ["cta", 1.2],
];
const END_HOLD = 2.4;
export const f8Timeline = (): Timeline =>
  buildTimeline("feature-8-ar", "ar", { ...(voF8 as Record<string, VoClip>), cta: (voCta as Record<string, VoClip>).cta }, F8_PLAN, END_HOLD);

const edit = (tl: Timeline) => {
  const { S, E, cue } = tl;
  const ed = editor(k, L);
  const { show, tap, letters, veils, drops, K } = ed;
  const spots: Spot[] = [];
  const pushes: { at: number; under: number; over: number }[] = [];

  // تصفّح's speakers, alphabetical, settled
  const browse = k.before("tap-search", 0.6);
  show(0, browse, browse);

  // «ابحث عن شيخك»: the field (the keyboard drawn rising), «الفحل» a letter at a time, the list held until his card is
  // there, ✓ (the keyboard drawn going down)
  const fieldAt = S("s2") - 0.15;
  const first = T.keys["type-name"][0];
  tap("tap-search", fieldAt, 0, { from: browse, keyboard: { scroll: 0, over: first - 0.12, top: RESULTS.y } });
  const typeAt = fieldAt + L.RISE + 0.12;
  const typed = letters("type-name", typeAt, "الفحل", 0.1);
  const found = k.rest(k.mark("type-name-done") + 1.0);
  veils.push({ from: typeAt - 0.02, at: typed.end + 0.06, dur: 0.3, r: RESULTS, src: first - 0.12 });
  show(typed.end + 0.04, found, found);
  const dropAt = Math.max(typed.end + 0.45, cue("s2", "واضغط") - 0.55);
  const after = k.rest(k.mark("done-search") + 1.0);
  tap("done-search", dropAt, 0, { from: found, to: after });
  drops.push({ at: dropAt, dur: DROP, under: found, over: after });
  // «واضغط القلب على بطاقته»: the heart, filled
  const heartAt = Math.max(cue("s2", "القلب") - 0.05, dropAt + DROP + 0.35);
  const hearted = k.rest(k.start("heart") + 0.2);
  tap("heart", heartAt, 0, { from: after, to: hearted });
  K.search = fieldAt;
  K.heart = heartAt;

  // «فيتقدّم على غيره في القائمة»: the field again (the keyboard), the name erased (⌫ a letter at a time), the whole list
  // dissolved in, ✓: his card first, the others after it
  const eraseFieldAt = Math.max(S("s3") - 0.55, heartAt + 0.55);
  const kb2 = T.keys["erase-name"][0] - 0.12;
  tap("tap-erase", eraseFieldAt, 0, { from: hearted, keyboard: { scroll: 0, over: kb2, top: RESULTS.y } });
  const eraseAt = eraseFieldAt + L.RISE + 0.1;
  const erased = letters("erase-name", eraseAt, "الفحل");
  const listUp = k.rest(k.mark("erase-name-done") + 1.2);
  veils.push({ from: eraseAt - 0.02, at: erased.end + 0.05, dur: 0.32, r: RESULTS, src: kb2 });
  show(erased.end + 0.03, listUp, listUp);
  const drop2At = erased.end + 0.5;
  const list = k.rest(k.mark("done-erase") + 1.0);
  tap("done-erase", drop2At, 0, { from: listUp, to: list });
  drops.push({ at: drop2At, dur: DROP, under: listUp, over: list });
  const cardFirst = k.box("card-first");
  spots.push({ from: drop2At + DROP + 0.05, to: E("s3") + 0.25, rect: pad(cardFirst, 14), radius: CARD_RADIUS + 14 });
  K.erase = eraseFieldAt;
  K.list = drop2At;

  // «وافتح صفحته»: his card, his page pushed in (drawn: the app shows a blank page first)
  const cardAt = cue("s4", "وافتح") + 0.02;
  const page = k.rest(k.arrive(k.mark("card") + 0.3, 3000) + 0.5);
  tap("card", cardAt, "hold", { from: list });
  pushes.push({ at: cardAt + 0.02, under: list, over: page });
  show(cardAt + 0.02 + PUSH, page, page);
  K.page = cardAt;
  // «قوائم تشغيله» (the tab it opens on, lifted), «ودروسه» «المواد», «ومقاطعه القصيرة» «مقاطع قصيرة» (each list in one frame
  // in the app: dissolved)
  const tabBox = (step: string) => k.box(step);
  const playlistsTab: Rect = { x: tabBox("tab-media").x + tabBox("tab-media").w + 60, y: TABS_Y - 6, w: 300, h: 120 };
  spots.push({ from: cue("s4", "قوائم") - 0.1, to: cue("s4", "ودروسه") - 0.15, rect: playlistsTab, radius: 60 });
  const segment = (step: string, at: number, from: number) => {
    const to = k.rest(k.mark(step) + 0.8);
    tap(step, at, 0, { from, to });
    veils.push({ from: at - 0.02, at: at + 0.12, dur: 0.3, r: BELOW_TABS, color: L.PAGE });
    veils.push({ from: at - 0.02, at, dur: 0.12, r: BELOW_TABS, src: from });
    veils.push({ from: at - 0.02, at, dur: 0.18, r: { x: 0, y: TABS_Y - 20, w: SW, h: 160 }, src: from });
    return to;
  };
  const mediaAt = Math.max(cue("s4", "ودروسه") - 0.1, cardAt + PUSH + 0.4);
  const media = segment("tab-media", mediaAt, page);
  const shortsAt = Math.max(cue("s4", "ومقاطعه") - 0.05, mediaAt + 0.7);
  const shorts = segment("tab-shorts", shortsAt, media);
  K.media = mediaAt;
  K.shorts = shortsAt;

  // «وساعات علمه كلها»: his hours, lessons and playlists, lifted
  spots.push({ from: cue("s5", "وساعات") - 0.1, to: E("s5") + 0.2, rect: STATS, radius: 36 });
  K.stats = cue("s5", "وساعات");

  // «وابحث في دروسه عمّا تريد»: «المواد», its field, «كتاب الاستئذان», the lesson first, ✓; then the lesson
  const media2At = S("s6") + 0.05;
  const media2 = segment("tab-media-2", media2At, shorts);
  const lessonsAt = Math.max(cue("s6", "دروسه") + 0.1, media2At + 0.55);
  const lk0 = T.keys["type-lesson"][0];
  tap("tap-lessons", lessonsAt, 0, { from: media2, keyboard: { scroll: LESSONS_SCROLL, over: lk0 - 0.12, top: NAV_BOTTOM } });
  const lTypeAt = lessonsAt + L.RISE + 0.12;
  const lTyped = letters("type-lesson", lTypeAt, "كتاب الاستئذان", 0.085);
  const lFound = k.rest(k.mark("type-lesson-done") + 1.0);
  // from the 10th letter the page held as it was (scrolled up: the app moved it back down there in one frame), the
  // field's text drawn from the frame shown, the list kept; ✓: the keyboard goes over the page's blank, the page going
  // back down, and the results come in once it is down (see Lift)
  const held = lTyped.shownAt(8);
  show(lTyped.end + 0.04, lFound, lFound);
  const lDropAt = lTyped.end + 0.35;
  const lAfter = k.rest(k.mark("done-lessons") + 1.0);
  tap("done-lessons", lDropAt, 0, { from: lFound, to: lAfter });
  // (from the 10th letter's own cut: a frame before it the field there is still the list's, the page being up)
  const lift = { from: lTyped.times[9], typed: lTyped.end + 0.06, drop: lDropAt, held, found: lFound, after: lAfter, blank: T.keys["type-lesson"][9] + 0.55 };
  // the lesson, pushed in on its video (the page as the app shows it once «فيديو» is chosen: that tap is cut)
  const lessonAt = Math.max(lDropAt + DROP + 1.0, S("@sheikh") - 1.0);
  spots.push({ from: lDropAt + DROP + LIST_IN - 0.05, to: lessonAt - 0.1, rect: pad(k.box("lesson-card"), 12), radius: CARD_RADIUS + 12 });
  const lesson = k.rest(k.mark("video") + 0.6);
  tap("lesson", lessonAt, "hold", { from: lAfter });
  pushes.push({ at: lessonAt + 0.02, under: lAfter, over: lesson });
  show(lessonAt + 0.02 + PUSH, lesson, lesson);
  K.lessons = lessonsAt;
  K.lesson = lessonAt;

  // his video: from the lesson's push, his words at @sheikh
  const video = (t: number) => Math.max(0, VOICE_FROM + (t - S("@sheikh")) + LEAD_YT - VIDEO_FROM);
  const done = ed.done();
  return { ...done, spots, pushes, video, lessonAt, lift };
};

const useCamera = (tl: Timeline, ed: ReturnType<typeof edit>, W: number, H: number, tall: boolean, t: number) => {
  const { S, E } = tl;
  const top = tall ? 470 : 300;
  const rows = rowsShot(SW, SH, W, H, top, tall ? 50 : 30);
  const P = <A,>(a: A, b: A) => (tall ? a : b);
  const OPEN = (extra = {}) => rows(-90, SH + 90, extra);
  const BROWSE = P(rows(150, 2622), rows(300, 2400));
  const TYPE = P(rows(300, 2622), rows(380, 2622));
  const PAGE = P(rows(150, 2290), rows(250, 2290));
  const STATS_SHOT = P(rows(250, 1500), rows(300, 1300));
  const LESSONS = P(rows(600, 2622), rows(700, 2622));
  const WATCH = P(rows(348, 1950), rows(348, 1700));
  const { K } = ed;
  const key = (time: number, pose: object, hold = false) => ({ t: time, pose, hold });
  return path([
    key(0, OPEN({ ry: -7, rx: 2 })),
    key(0.8, OPEN(), true),
    key(1.2, OPEN(), true),
    key(S("s1") + 0.4, BROWSE, true),
    key(K.search - 0.3, BROWSE, true),
    key(K.search + 0.4, TYPE, true),
    key(K.erase + 1.6, TYPE, true),
    key(K.list + 0.6, BROWSE, true),
    key(K.page - 0.2, BROWSE, true),
    key(K.page + 0.7, PAGE, true),
    key(K.stats - 0.4, PAGE, true),
    key(K.stats + 0.3, STATS_SHOT, true),
    key(E("s5") + 0.1, STATS_SHOT, true),
    key(E("s5") + 0.7, PAGE, true),
    key(K.lessons - 0.1, PAGE, true),
    key(K.lessons + 0.5, LESSONS, true),
    key(K.lesson - 0.15, LESSONS, true),
    key(K.lesson + 0.7, WATCH, true),
    key(S("cta") - 0.8, WATCH, true),
    key(S("cta") + 0.25, rows(-1400, SH + 1400)),
  ])(t);
};

type LiftSpec = { from: number; typed: number; drop: number; held: number; found: number; after: number; blank: number };

/** the new list fading in over the page's blank once the keyboard is down */
const LIST_IN = 0.35;
/** the keyboard's glass bar (^ ˅ ✓): its top edge, two rows of grey (241, 230); above it the page shows through. Over
 *  the blank list the app writes a hint behind its edge (columns 481–750, its blur in the glass to row 1500, a dot at 455–470): painted out
 *  with the bar's own edge from columns 770–1090, rows 1456–1500 */
const KEYS_EDGE = 1462;
/** the tab bar with nothing under its glass (تصفّح's page, rows 2372 down unchanged from 26 to 36 s in the take) */
const BAR_CLEAN = 30.0;

/** His page held up with the keyboard from the 10th letter: the page as it was (`held`), the field's letters from the
 *  frames shown (`now`: the field is 227 px lower there), the list kept; then ✓: the page going back down as the
 *  keyboard goes, the held page fading off it to the page's blank, and the new list coming in once the keyboard is
 *  down, as in film 1. The keyboard goes over the blank: its glass shows the page under it, so it is the take's
 *  keyboard over the app's own blank list (`blank`, the app searching), the held one fading off it with the list.
 *  (Owner 2026-12-08: v1 read the field from a film time as a take time, a video's frame in it; v2 changed the list
 *  with the keyboard up, the list under its glass changing out of step with the list above it.) */
const Lift: React.FC<{ lift: LiftSpec; t: number; now: number }> = ({ lift, t, now }) => {
  if (t < lift.from || t >= lift.drop + DROP + LIST_IN) return null;
  const S = { file: T.file, sw: SW, sh: SH };
  const dropping = t >= lift.drop - 0.012;
  const p = ease.inOut(clamp((t - lift.drop) / DROP));
  const old = dropping ? 1 - ease.inOut(clamp((t - lift.drop) / 0.18)) : 1;
  const blank = 1 - ease.inOut(clamp((t - lift.drop - DROP) / LIST_IN));
  const up = -PAGE_BACK * (1 - p); // where the page as it ends is drawn
  const kb = (SH - L.GLASS_TOP) * p; // how far the keyboard has gone down
  const fieldY = LESSONS_FIELD.y;
  const fieldB = LESSONS_FIELD.y + LESSONS_FIELD.h;
  // a band of the screen [top, bottom) showing the take at `time` moved down by dy
  const band = (key: string, time: number, top: number, bottom: number, dy: number, opacity = 1) => (
    <div key={key} style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, clipPath: `inset(${top}px 0 ${SH - bottom}px 0)`, opacity }}>
      <Still {...S} time={time} top={0} bottom={SH} dy={dy} />
    </div>
  );
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {dropping && [
        band("nav", lift.after, L.FIXED[0][1], NAV_GLASS, 0),
        // (its rows down to the tab bar only: the bar's own rows would show above it as the page moves)
        band("page", lift.after, NAV_GLASS, PILL_TOP + up, up),
        band("bar", lift.after, PILL_TOP, SH, 0),
        // (with nothing under its glass while the page is blank: the list shows through it with the list)
        band("bar-clean", BAR_CLEAN, PILL_TOP, SH, 0, blank),
        // the new list held back by the page's blank till the keyboard is down
        <div key="blank" style={{ position: "absolute", left: 0, top: fieldB + up, width: SW, height: PILL_TOP - (fieldB + up), background: L.PAGE, opacity: blank }} />,
      ]}
      {p < 1 && (
        <div style={{ position: "absolute", inset: 0, opacity: old }}>
          {band("held-nav", lift.held, L.FIXED[0][1], NAV_GLASS, 0)}
          {band("held-page", lift.held, NAV_GLASS + PAGE_BACK * p, L.GLASS_TOP + PAGE_BACK * p, PAGE_BACK * p)}
          {band("field", t < lift.typed ? now : lift.found, fieldY + up, fieldB + up, up)}
        </div>
      )}
      {p < 1 && [
        // the keyboard over the blank (the hint the app writes above it, under the bar's edge, painted out)
        dropping && band("blank-keys", lift.blank, KEYS_EDGE + kb, SH, kb),
        dropping && (
          <div key="edge" style={{ position: "absolute", inset: 0, transform: `translateY(${kb.toFixed(2)}px)` }}>
            <Patch {...S} time={lift.blank} r={{ x: 770, y: KEYS_EDGE - 6, w: 320, h: 44 }} dx={-325} />
          </div>
        ),
        band("held-keys", lift.held, L.GLASS_TOP + kb, SH, kb, old),
      ]}
    </div>
  );
};

/** Where the lesson's page is (its x offset, capture px) while it is pushed in, or 0 once in; null before. */
const pushX = (at: number, t: number) => (t < at ? null : t < at + PUSH ? -(1 - pushShift(t, at, PUSH)) * SW : 0);

const CAPTIONS: Record<string, string> = {
  s1: "لكلٍّ منّا مشايخ يتابع دروسهم.",
  s2: "ابحث عن شيخك، واضغط القلب على بطاقته،",
  s3: "فيتقدّم على غيره في القائمة.",
  s4: "وافتح صفحته: قوائم تشغيله، ودروسه، ومقاطعه القصيرة،",
  s5: "وساعات علمه كلّها، في مكان واحد.",
  s6: "وابحث في دروسه عمّا تريد.",
  "@sheikh": "فهذا العلم دين، وانظروا عمّن تأخذون دينكم، كما قال محمد بن سيرين.",
};

export const Feature8: React.FC<{ shape: Shape; debug?: boolean }> = ({ shape, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const tl = f8Timeline();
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
              <Rises {...S} list={ed.rises} t={t} headerBottom={RESULTS.y} />
              <Drops {...S} list={ed.drops} t={t} />
              <Veils {...S} list={ed.veils} t={t} />
              <Lift lift={ed.lift} t={t} now={now} />
              {ed.pushes.map((p, i) => (
                <Push key={i} src={T.file} t={t} at={p.at} dur={PUSH} under={p.under} over={p.over} w={SW} h={SH} fixed={[L.FIXED[0], L.FIXED[1]]} />
              ))}
              {px !== null && <PlayerVideo src={VIDEO} r={PLAYER} at={ed.video(t)} dx={px} />}
              <Spotlight list={ed.spots} t={t} />
              <Touches k={k} taps={ed.taps} t={t} />
            </IPhone>
          </Obj>
        </World>
      </AbsoluteFill>
      <TopVeil H={H} band={band} opacity={(tall ? ramp(t, tl.S("s1") - 0.6, 0.6) : ramp(t, 0.8, 0.35)) * (1 - ramp(t, tl.S("cta") - 0.6, 0.5))} />
      <Title name="مشايخك في مكان واحد" t={t} until={tl.S("s1")} top={(tall ? 120 : 60) * u} u={u} />
      <Lines tl={tl} ids={["s1", "s2", "s3", "s4", "s5", "s6", "@sheikh"]} sheikh="@sheikh" linger={{ "@sheikh": 1.0 }} {...lines} />
      <EndCard tl={tl} t={t} shape={shape} u={u} />
      <PhoneAudio tl={tl} ed={ed} src={(id) => (id === "cta" ? "audio/vo/cta/ar/cta.wav" : id.startsWith("@") ? `audio/inserts/f8/${id.slice(1)}.wav` : `audio/vo/f8/ar/${id}.wav`)} />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 30, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} cut {cutAt(ed.beats, t)} src {now.toFixed(2)}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const feature8Duration = () => f8Timeline().duration;
export const feature8Edit = () => edit(f8Timeline());
