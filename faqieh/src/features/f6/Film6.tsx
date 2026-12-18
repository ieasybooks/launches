import React from "react";
import { AbsoluteFill, Freeze, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import takeA from "../../data/f6a-take.json";
import takeR from "../../data/f6r-take.json";
import takeE from "../../data/f6e-take.json";
import voF6 from "../../data/vo-f6-ar.json";
import voCta from "../../data/vo-cta-ar.json";
import { loadFonts } from "../../lib/fonts";
import { clamp, ease, ramp } from "../../lib/motion";
import { buildTimeline, type Plan, type Timeline, type VoClip } from "../../lib/timeline";
import { AndroidPhone } from "../../parts/devices";
import { Wall } from "../../v2/scenes/Room";
import { Obj, path, World } from "../../v2/world";
import { type Cut, cutAt, EndCard, Footage, Lines, Push, type Shape, takeTime, Title, TopVeil } from "../parts";
import { editor, kit, type Layout, PhoneAudio, type Rect, rowsShot, type Scroll, type Spot, Spotlight, type Take, Touches } from "../phone";

// Feature film 6, المقاطع القصيرة (docs/script-features.md), on the new UI (2026-12-07), on the Android app, from three
// recordings (capture/android capture_f6a, capture_f6b; TAKE_SIZE=1080x2400 TAKE_SCALE=1 scripts/features/take2.py):
// A: Home's «مقاطع قصيرة» («فوائد من دروس أهل العلم»), عبدالقادر العثمان's «آية من كتاب الله تعالى أقعدت عمر رضي الله عنه
// شهرا» (media 214043) tapped, the feed playing it with its sound; its title → its page, «شاهد أيضًا» (his lessons).
// R: one whole 20-minute session from Home's «شاهد»: the swipe onto its first «تذكرة» (الأعراف 205) and its countdown.
// E: the same session at 22 minutes: its last short, still playing, and the feed giving way to «حان وقت التوقّف».
// (Owner 2026-12-07: the short before «تذكرة» started frozen — take R's short stalls 0.4 s there, jumped; the move to the
// end, through black and a short already ended on YouTube's grey end card, was off — now the feed's own moves, drawn.)

const TA = takeA as unknown as Take;
const TR = takeR as unknown as Take;
const TE = takeE as unknown as Take;
const kA = kit(TA);
const kR = kit(TR);
const kE = kit(TE);
const SW = 1080;
const SH = 2400;
const F = 1800;
const AFRAME = SW * 0.03;
const L: Layout = { SW, SH, LEAD: 0.32, RISE: 0.42, FIXED: [[0, 80], [2148, 2400]], GLASS_TOP: 2400, KB_TOP: 2400, PAGE: "#ffffff" };
const PUSH = 0.5;
const STATUS = 80; // the status bar's rows
const NAV = 72; // the system's gesture bar at the bottom

/** The short's first frame in take A (its sound starts there: found by matching the take's motion to the short's own,
 *  correlation 0.92). */
const SHORT0 = 19.067;
/** Take A: Home with the rail, as the card is touched; the short's page, loaded (its player on YouTube's cover). */
const HOME = 13.3;
const PAGE = 40.0;
const ALSO: Rect = { x: 350, y: 1440, w: 712, h: 700 }; // «شاهد أيضًا» and his first lesson
/** Take R: its short (9/100) stalls 12.4–12.8 s before the swipe onto «تذكرة»: shown up to the stall, then from its end. */
const R_STALL: [number, number] = [12.35, 12.77];
/** Take E: the session's last short (22/100) still playing (until 13.9: it ends at 14 on YouTube's end cards); the end
 *  screen settled (the recording's last frame). */
const E_PLAYING = 13.9;
const END = 18.6;
/** «حان وقت التوقّف», «أمضيت هنا 22 دقيقة», with room round the hourglass's circle (its top at 355: owner 2026-12-07, the
 *  ring touched it). */
const STOP: Rect = { x: 130, y: 322, w: 820, h: 478 };

export const F6_PLAN: Plan = [
  ["s1", 1.7], // the feature's name over Home's «مقاطع قصيرة»; a short tapped
  ["@short", 0.45], // the feed: his short, with its sound
  ["s2", 0.3], // its title: its page, «شاهد أيضًا»
  ["s3", 0.9], // the feed again: a swipe onto «تذكرة», its countdown
  ["s4", 1.0], // the session's last short gives way to «حان وقت التوقّف»
  ["s5", 0.55], // held
  ["cta", 1.3],
];
const END_HOLD = 2.4;
export const f6Timeline = (): Timeline =>
  buildTimeline("feature-6-ar", "ar", { ...(voF6 as Record<string, VoClip>), cta: (voCta as Record<string, VoClip>).cta }, F6_PLAN, END_HOLD);

/** The feed moving on to its next entry, drawn (the recording blacked out or stalled there): the entry before (`under`,
 *  from `underFile`) goes up, the one after (`over`, from `overFile`) comes up right under it, as the app's own deck
 *  moves: by the height between the status bar and the gesture bar, which stay put (both black in the feed). */
type Slide = { at: number; dur: number; under: number; over: number; underFile: string; overFile: string };
const Slides: React.FC<{ list: Slide[]; t: number }> = ({ list, t }) => {
  const { fps } = useVideoConfig();
  const D = SH - STATUS - NAV;
  return (
    <>
      {list.map((s, i) => {
        if (t < s.at || t > s.at + s.dur) return null;
        const p = ease.inOut(clamp((t - s.at) / s.dur));
        // (each page without its own status bar: that stays in place, drawn last)
        const frame = (file: string, time: number, dy: number, bar = false) => (
          <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, transform: `translateY(${dy.toFixed(2)}px)`, clipPath: bar ? undefined : `inset(${STATUS}px 0 ${NAV}px 0)` }}>
            <Freeze frame={0}>
              <OffthreadVideo src={staticFile(file)} trimBefore={Math.round(time * fps)} muted style={{ width: SW, height: SH, display: "block" }} />
            </Freeze>
          </div>
        );
        const barFrom = p < 0.5 ? ([s.underFile, s.under] as const) : ([s.overFile, s.over] as const);
        return (
          <div key={i} style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, overflow: "hidden", background: "#000" }}>
            {frame(s.underFile, s.under, -p * D)}
            {frame(s.overFile, s.over, (1 - p) * D)}
            {/* the status bar and the gesture bar stay: the ones before, then the ones after */}
            <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: STATUS, overflow: "hidden" }}>{frame(barFrom[0], barFrom[1], 0, true)}</div>
            <div style={{ position: "absolute", left: 0, top: SH - NAV, width: SW, height: NAV, overflow: "hidden" }}>
              <div style={{ position: "absolute", left: 0, top: -(SH - NAV), width: SW, height: SH }}>{frame(barFrom[0], barFrom[1], 0, true)}</div>
            </div>
          </div>
        );
      })}
    </>
  );
};

const edit = (tl: Timeline) => {
  const { S, E, cue } = tl;
  const A = editor(kA, L);
  const R = editor(kR, L);
  const Ed = editor(kE, L);
  const spots: Spot[] = [];
  const pushes: { at: number; under: number; over: number }[] = [];
  const slides: Slide[] = [];
  const swipes: Scroll[] = [];

  // A: Home's «مقاطع قصيرة», «فوائد من دروس أهل العلم» (the rail's own swipes cut: they passed a card the film leaves out)
  A.show(0, HOME, HOME);
  // his short tapped; the feed opens on it (its loading cut: the home page dims, the short comes in)
  const cardAt = E("s1") - 0.25;
  A.tap("card", cardAt, "hold", { from: HOME });
  // (through black, the feed's own background: the switch happens under it)
  const intoFeed = S("@short") - 0.2;
  A.beats.push({ at: intoFeed, from: SHORT0, until: SHORT0 });
  A.show(S("@short"), SHORT0, 36.0);
  // «ومن كل مقطع، تصل إلى دروس الشيخ كاملة»: its title: its page pushed in, «شاهد أيضًا» (his lessons) lifted
  const titleAt = cue("s2", "مقطع") + 0.1;
  const playing = SHORT0 + (titleAt - S("@short"));
  A.taps.push({ step: "title", at: titleAt });
  pushes.push({ at: titleAt, under: playing, over: PAGE });
  A.show(titleAt, playing, playing);
  A.show(titleAt + PUSH, PAGE, PAGE);
  const alsoAt = cue("s2", "دروس") - 0.1;
  spots.push({ from: alsoAt, to: E("s2") + 0.5, rect: ALSO });
  const aEnd = S("s3") - 0.25;

  // R: later in a session: a short playing (its stall jumped), the swipe up onto «تذكرة» (recorded as it moved), its
  // countdown
  const swipeAt = cue("s3", "تذكرة") - 0.4;
  const swipeTake = kR.onset("next9");
  const jumpAt = swipeAt - (swipeTake - R_STALL[1]);
  R.show(aEnd - 0.05, R_STALL[0] - (jumpAt - (aEnd - 0.05)), R_STALL[0]);
  R.show(jumpAt, R_STALL[1], swipeTake + 12);
  swipes.push({ step: "next9", at: swipeAt - 0.02, under: 0, after: 0, total: 1050, y0: 0, y1: 0, dur: 0.26 });
  const rTake = (t: number) => swipeTake + (t - swipeAt);

  // «وبعد عشرين دقيقة»: the feed moves on (drawn) to the session's 22nd short, playing; «ينبهك فقيه أن تتوقف»: it gives
  // way to «حان وقت التوقّف» (drawn: the recording blacked out there)
  const SLIDE = 0.5;
  const s1At = cue("s4", "عشرين") - 0.15;
  const rEnd = s1At + SLIDE;
  const slideAt = Math.max(cue("s4", "ينبهك") - 0.25, rEnd + 0.7);
  const eFrom = E_PLAYING - (slideAt - rEnd);
  slides.push({ at: s1At, dur: SLIDE, under: rTake(s1At), over: eFrom, underFile: TR.file, overFile: TE.file });
  Ed.show(rEnd - 0.05, eFrom, E_PLAYING);
  slides.push({ at: slideAt, dur: SLIDE, under: E_PLAYING, over: END, underFile: TE.file, overFile: TE.file });
  Ed.show(slideAt + SLIDE, END, END);
  spots.push({ from: cue("s4", "تتوقف") - 0.2, to: E("s5") + 0.3, rect: STOP });

  const a = A.done();
  const r = R.done();
  const e = Ed.done();
  /** which recording the phone shows (and its opacity) at film time t */
  const windows = [
    { take: TA, beats: a.beats, from: -1, to: aEnd, k: kA, ed: a },
    { take: TR, beats: r.beats, from: aEnd, to: rEnd, k: kR, ed: r },
    { take: TE, beats: e.beats, from: rEnd, to: tl.duration + 5, k: kE, ed: e },
  ];
  /** the dips through black: into the feed, and from the short's page to the feed later on (each switch at its middle) */
  const dips = [intoFeed, aEnd];
  const black = (t: number) => Math.max(0, ...dips.map((d) => ramp(t, d - 0.14, 0.14, ease.inOut) * (1 - ramp(t, d + 0.04, 0.24, ease.inOut))));
  // the sounds of every take's touches together (one editor's shape for PhoneAudio)
  const all = { beats: a.beats, K: {}, taps: [...a.taps, ...r.taps, ...e.taps], keys: [], veils: [], rises: [], drops: [], scrolls: swipes };
  return { all, windows, black, spots, pushes, slides, swipes, cardAt, titleAt, swipeAt, slideAt, aEnd, rEnd };
};

const useCamera = (tl: Timeline, ed: ReturnType<typeof edit>, W: number, H: number, tall: boolean, t: number) => {
  const { S, E } = tl;
  const top = tall ? 470 : 300;
  const rows = rowsShot(SW, SH, W, H, top, tall ? 50 : 30);
  const P = <A,>(a: A, b: A) => (tall ? a : b);
  const OPEN = (extra = {}) => rows(-90, SH + 90, extra);
  const HOME_SHOT = P(rows(250, 1700), rows(300, 1600));
  const FEED = P(rows(-40, SH + 40), rows(100, SH - 100));
  const PAGE_SHOT = P(rows(80, 2150), rows(400, 2150));
  const STOP_SHOT = P(rows(60, 2150), rows(80, 1500));
  const key = (time: number, pose: object, hold = false) => ({ t: time, pose, hold });
  return path([
    key(0, OPEN({ ry: -7, rx: 2 })),
    key(0.8, OPEN(), true),
    key(1.1, OPEN(), true),
    key(S("s1") + 0.4, HOME_SHOT, true),
    key(ed.cardAt + 0.1, HOME_SHOT, true),
    key(S("@short") + 0.3, FEED, true),
    key(ed.titleAt - 0.1, FEED, true),
    key(ed.titleAt + 0.8, PAGE_SHOT, true),
    key(ed.aEnd - 0.4, PAGE_SHOT, true),
    key(ed.aEnd + 0.3, FEED, true),
    key(ed.slideAt + 0.2, FEED, true),
    key(ed.slideAt + 1.0, STOP_SHOT, true),
    key(S("cta") - 0.6, STOP_SHOT, true),
    key(S("cta") + 0.25, rows(-1300, SH + 1300)),
  ])(t);
};

const CAPTIONS: Record<string, string> = {
  s1: "فوائد قصيرة، من دروس أهل العلم.",
  "@short": "عمر رضي الله عنه كان يعس في سكك المدينة في الليل، فسمع قارئًا يقرأ…",
  s2: "ومن كل مقطع، تصل إلى دروس الشيخ كاملة.",
  s3: "وبين المقاطع، تذكرة تقرؤها على مهل.",
  s4: "وبعد عشرين دقيقة، ينبّهك فقيه أن تتوقّف.",
  s5: "مقاطع قصيرة، تحترم وقتك.",
};

export const Feature6: React.FC<{ shape: Shape; debug?: boolean }> = ({ shape, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const tl = f6Timeline();
  const tall = shape === "9x16";
  const u = W / 1080;
  const ed = edit(tl);
  const cam = useCamera(tl, ed, W, H, tall, t);
  // 4:5: taller while the title is up (its words reach ≈300 px) and the phone starts up under it
  const band = tall ? 360 : 230 + 90 * (1 - ramp(t, tl.S("s1"), 0.5));
  const phoneOut = ramp(t, tl.S("cta") - 0.5, 0.7, ease.in);
  return (
    <AbsoluteFill style={{ background: "#e6efe9", overflow: "hidden" }}>
      <Wall t={t} wall={1} patch={1} W={W} H={H} drift={-t * 7} />
      <AbsoluteFill style={{ opacity: 1 - phoneOut }}>
        <World cam={cam} W={W} H={H} f={F}>
          <Obj x={0} y={0} z={0} w={SW + AFRAME * 2} h={SH + AFRAME * 2}>
            <AndroidPhone w={SW} h={SH} shadow={1.2}>
              {ed.windows.map((w, i) => {
                if (t < w.from || t >= w.to) return null;
                return (
                  <div key={i} style={{ position: "absolute", inset: 0 }}>
                    <Footage src={w.take.file} cuts={w.beats as Cut[]} t={t} w={SW} h={SH} />
                    {i === 0 && ed.pushes.map((p, j) => <Push key={j} src={w.take.file} t={t} at={p.at} dur={PUSH} under={p.under} over={p.over} w={SW} h={SH} fixed={[[0, 80]]} />)}
                  </div>
                );
              })}
              <Slides list={ed.slides} t={t} />
              {ed.black(t) > 0 && <div style={{ position: "absolute", inset: 0, background: "#000", opacity: ed.black(t) }} />}
              <Spotlight list={ed.spots} t={t} />
              <Touches k={kA} taps={ed.windows[0].ed.taps} t={t} />
              <Touches k={kR} taps={[]} scrolls={ed.swipes} t={t} />
            </AndroidPhone>
          </Obj>
        </World>
      </AbsoluteFill>
      {/* 4:5: the phone sits close under the title and its top passes under it as the camera moves (from 1.2 s): the band
          is in before (9:16: the title has gone before the phone gets there) */}
      <TopVeil H={H} band={band} opacity={(tall ? ramp(t, tl.S("s1") - 0.6, 0.6) : ramp(t, 0.8, 0.35)) * (1 - ramp(t, tl.S("cta") - 0.6, 0.5))} />
      <Title name="المقاطع القصيرة" t={t} until={tl.S("s1")} top={(tall ? 120 : 60) * u} u={u} />
      <Lines
        tl={tl}
        ids={["s1", "@short", "s2", "s3", "s4", "s5"]}
        t={t}
        top={(tall ? 110 : 44) * u}
        size={(tall ? 62 : 50) * u}
        width={W - 120 * u}
        sheikh="@short"
        captions={CAPTIONS}
        linger={{ "@short": 0.5 }}
      />
      <EndCard tl={tl} t={t} shape={shape} u={u} />
      <PhoneAudio tl={tl} ed={ed.all} src={(id) => (id === "cta" ? "audio/vo/cta/ar/cta.wav" : id.startsWith("@") ? `audio/inserts/f6/${id.slice(1)}.wav` : `audio/vo/f6/ar/${id}.wav`)} />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 30, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} cut {cutAt(ed.windows[0].beats, t)} src {takeTime(ed.windows[0].beats, t).toFixed(2)}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const feature6Duration = () => f6Timeline().duration;
export const feature6Edit = () => edit(f6Timeline());
