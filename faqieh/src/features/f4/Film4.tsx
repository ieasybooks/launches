import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import takeA from "../../data/f4a-take.json";
import takeB from "../../data/f4b-take.json";
import takeI from "../../data/f4-take.json";
import voF4 from "../../data/vo-f4-ar.json";
import voCta from "../../data/vo-cta-ar.json";
import { loadFonts } from "../../lib/fonts";
import { clamp, ease, ramp } from "../../lib/motion";
import { buildTimeline, type Plan, type Timeline, type VoClip } from "../../lib/timeline";
import { AndroidPhone, IPhone } from "../../parts/devices";
import { Wall } from "../../v2/scenes/Room";
import { Obj, path, World } from "../../v2/world";
import { cutAt, EndCard, Footage, Lines, type Shape, takeTime, Title, TopVeil } from "../parts";
import { editor, kit, type Layout, Patch, PhoneAudio, PlayerVideo, type Rect, rowsShot, type Spot, Spotlight, type Take, Touches } from "../phone";

// Feature film 4, الاستماع في الخلفية (docs/script-features.md), on the new UI (2026-12-06): عثمان الخميس's «40 من 50 | كن
// في الدنيا كأنك غريب | الأربعون النووية» (faqieh.com media 24823). The iPhone simulator's lock screen cannot be shown
// (its Now Playing card draws neither the lesson's artwork nor its buttons, and its words are English), so the film runs
// on the Android phone, cut to Mazen's lines: the lesson on its video, paused (owner 2026-12-07: «صوتيات» shows only while
// it is paused; capture_f4b, TAKE_SIZE=1080x2400 TAKE_SCALE=1 take2.py f4b android-f4b-take); «صوتيات»; the screen off
// while the sheikh goes on: «اغتنم فراغك قبل شغلك…»; the lock screen's card (capture_f4: adb screenrecord, the phone's
// clock at 9:41; take2.py f4a android-f4-take); then both phones, the iPhone on its own «صوتيات» page (capture/ios
// test14F4Take, take2.py f4 ios-f4-take), held before its take locks the screen (owner: it went dim at 0:24).

const T = takeA as unknown as Take;
const TI = takeI as unknown as Take;
const TB = takeB as unknown as Take;
const k = kit(T);
const kb = kit(TB);
const SW = 1080;
const SH = 2400;
const ISW = 1206;
const ISH = 2622;
const F = 1800;
const AFRAME = SW * 0.03;
const IFRAME = ISW * 0.035;
const L: Layout = { SW, SH, LEAD: 0.32, RISE: 0.42, FIXED: [[0, 210], [2148, 2400]], GLASS_TOP: 2400, KB_TOP: 2400, PAGE: "#ffffff" };

/** Where things are on the Android take's screen (screen px: capture/raw/android-f4-rects.json, CSS px × 2.625 + the
 *  web view's top, 210). */
const PLAYER: Rect = { x: 0, y: 210, w: 1080, h: 608 };
const CARD: Rect = { x: 42, y: 534, w: 996, h: 484 }; // the lock screen's media card

/** His lesson's video (public/video/lesson-24823-480.mp4 starts at YouTube 480 s; YouTube 0.0354 s ahead of the hosted
 *  audio, whose clock his voice keeps). */
const VIDEO = "video/lesson-24823-480.mp4";
const VIDEO_FROM = 480;
const LEAD_YT = 0.0354;
/** The second take's first frame paused (its pause icon turned to play; the video stopped two frames before), and the
 *  clip's frame it stopped on (matched: tmp/vmatch.py). */
const PAUSED = 11.517;
const VIDEO_PAUSED = 20.32;
/** YouTube's controls over the player while it plays (see the edit), and how they come in. */
const CONTROLS_PNG = "features/f4b/yt-controls.png";
/** The iPhone's «صوتيات» page playing (its take's time), and its last frame before the take locks the screen. */
const IOS_AUDIO = 12.0;
const IOS_UNTIL = 16.9;

export const F4_PLAN: Plan = [
  ["s1", 1.6], // the feature's name over the lesson on its video
  ["s2_1", 0.8], // «أوقف الفيديو»: YouTube's controls, its pause; the switch back
  ["s2_2", 0.55], // «صوتيات»
  ["s3", 1.0], // the screen off
  ["@sheikh", 0.35], // his voice, the screen dark; the lock screen lights with his lesson playing
  ["s4", 0.7], // its card: pause, play
  ["s5", 1.4], // both phones
  ["cta", 1.3],
];
const END_HOLD = 2.4;
export const f4Timeline = (): Timeline =>
  buildTimeline("feature-4-ar", "ar", { ...(voF4 as Record<string, VoClip>), cta: (voCta as Record<string, VoClip>).cta }, F4_PLAN, END_HOLD);

const edit = (tl: Timeline) => {
  const { S, E, cue } = tl;
  // the opening, from the second take (capture_f4b): the lesson playing, paused, «صوتيات»
  const eb = editor(kb, L);
  // the lesson playing on its video (his video drawn in the player over the take, YouTube having stalled there)
  const PLAYING = 9.6;
  eb.show(0, PLAYING, PLAYING);
  // «أوقف الفيديو»: a tap on the video shows YouTube's controls, a tap on its pause stops it. His video stays drawn
  // until it stops, with YouTube's controls laid over it (public/features/f4b/yt-controls.png, taken from the take's
  // own frame 11.2 s over the clip's 20.04 s: tmp/overlay.py): the take's own video stutters there (the emulator plays
  // it unevenly; owner 2026-12-07: «the video/speaker lag/flicker» at the pause). The video reaches the frame the take
  // stopped on (clip 20.32 s) as the take's own frames take over, from its pause icon turning to play (11.517 s); then
  // the switch over the player as the app sees it paused.
  const controlsAt = cue("s2_1", "أوقف") - 0.05;
  eb.tap("controls", controlsAt, "hold", { from: PLAYING });
  const pauseAt = Math.max(controlsAt + 0.8, E("s2_1") - 0.05);
  eb.tap("pause", pauseAt, "hold", { from: PLAYING });
  const freezeAt = pauseAt + 0.1;
  eb.show(freezeAt, PAUSED, PAUSED + 2.4);
  // «واختر «صوتيات»»: the lesson as audio, the app's own player card
  // (a frame of the page half drawn as it switches: dissolved straight to the card playing)
  const audioAt = cue("s2_2", "صوتيات") + 0.05;
  const lit = kb.rest(kb.onset("audio") + 0.6);
  eb.tap("audio", audioAt, 0, { from: kb.before("audio", 0.3), to: lit, xf: 0.22 });
  eb.show(audioAt + 0.3, lit, kb.T.frames / kb.T.fps - 0.2);
  const opening = eb.done();

  // the rest from the first take (capture_f4): the screen off (the side button), dark while he goes on
  const ed = editor(k, L);
  const { show, tap, K } = ed;
  const spots: Spot[] = [];
  const offAt = cue("s3", "وأغلق") + 0.3;
  show(0, k.start("wake", 200) - 0.02, k.start("wake", 200) - 0.02);
  // woken: the lock screen, his lesson's card, playing on
  const wakeAt = S("@sheikh") + 2.1;
  show(wakeAt, k.start("wake", 200) - 0.02, k.T.frames / k.T.fps - 0.1);
  K.last = k.T.frames / k.T.fps - 0.1;
  K.off = offAt;
  K.wake = wakeAt;
  // «وتحكَّم فيه من شاشة القفل»: its card (and, where the take has them, its pause and play pressed)
  const last = k.T.frames / k.T.fps - 0.1;
  if (k.has("lock-pause")) {
    // (the take pressed them half a minute after it woke: the card's progress has moved on; dissolved to it)
    const pauseAt = cue("s4", "شاشة") - 0.1;
    show(pauseAt - L.LEAD - 0.35, k.before("lock-pause"), k.before("lock-pause"), 0.3);
    tap("lock-pause", pauseAt, "hold", { from: k.before("lock-pause") });
    show(pauseAt, k.start("lock-pause") - 0.01, last);
    if (k.has("lock-play")) {
      const playAt = E("s4") + 0.6;
      tap("lock-play", playAt, "hold", { from: k.before("lock-play") });
      show(playAt, k.start("lock-play") - 0.01, last);
    }
  }
  // (no spotlight: its pale veil greys the dark lock screen; the presses carry the line)
  const done = ed.done();
  // his video until it stops: arriving at the frame the take stopped on as the take takes over (clip frames are 1/25 s:
  // 20.33 shows the 20.32 frame)
  const video = (t: number) => (t < freezeAt ? VIDEO_PAUSED + 0.01 - (freezeAt - t) : null);
  const all = { ...done, taps: [...opening.taps, ...done.taps], keys: [...opening.keys, ...done.keys] };
  return { ...done, all, opening, spots, controlsAt, pauseAt, freezeAt, audioAt, offAt, wakeAt, video };
};

const useCamera = (tl: Timeline, ed: ReturnType<typeof edit>, W: number, H: number, tall: boolean, t: number) => {
  const { S } = tl;
  const top = tall ? 470 : 300;
  const rows = rowsShot(SW, SH, W, H, top, tall ? 50 : 30);
  const P = <A,>(a: A, b: A) => (tall ? a : b);
  const OPEN = (extra = {}) => rows(-90, SH + 90, extra);
  const WATCH = P(rows(100, 1700), rows(100, 1450));
  const PLAYER_SHOT = P(rows(60, 1300), rows(60, 1150));
  const LOCK = P(rows(-60, SH + 60), rows(150, 1700));
  const CARD_SHOT = P(rows(260, 1350), rows(380, 1200));
  // both phones: the Android on the right, the iPhone on its left (centred between them)
  const BOTH = { ...rows(-700, SH + 700), x: -(SW / 2 + 80 + (ISW * IS) / 2) / 2 - 40, y: 0 };
  const key = (time: number, pose: object, hold = false) => ({ t: time, pose, hold });
  return path([
    key(0, OPEN({ ry: -7, rx: 2 })),
    key(0.8, OPEN(), true),
    key(1.2, OPEN(), true),
    key(S("s1") + 0.5, WATCH, true),
    key(ed.controlsAt - 0.4, WATCH, true),
    key(ed.controlsAt + 0.3, PLAYER_SHOT, true),
    key(ed.audioAt + 0.4, PLAYER_SHOT, true),
    key(ed.audioAt + 1.0, WATCH, true),
    key(ed.offAt - 0.6, WATCH, true),
    key(ed.offAt + 0.4, LOCK, true),
    key(S("s4") - 0.9, LOCK, true),
    key(S("s4") - 0.1, CARD_SHOT, true),
    key(S("s5") - 0.5, CARD_SHOT, true),
    key(S("s5") + 0.9, BOTH, true),
    key(S("cta") - 0.8, BOTH, true),
    key(S("cta") + 0.25, { ...BOTH, s: (BOTH.s ?? 0.4) * 0.6 }),
  ])(t);
};
/** The iPhone beside it, scaled to the Android's height. */
const IS = (SH + AFRAME * 2) / (ISH + IFRAME * 2);

const CAPTIONS: Record<string, string> = {
  s1: "الدرس لا يحتاج أن تبقى أمام الشاشة.",
  s2_1: "أوقف الفيديو،",
  s2_2: "واختر «صوتيات»،",
  s3: "وأغلق الشاشة، والشيخ يُكمل درسه.",
  "@sheikh": "اغتنم فراغك قبل شغلك. كونك فارغًا الآن، احرص على طلب العلم.",
  s4: "وتحكّم فيه من شاشة القفل.",
  s5: "في طريقك، وفي عملك، الدرس معك، على آيفون وأندرويد.",
};

export const Feature4: React.FC<{ shape: Shape; debug?: boolean }> = ({ shape, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const tl = f4Timeline();
  const tall = shape === "9x16";
  const u = W / 1080;
  const ed = edit(tl);
  const cam = useCamera(tl, ed, W, H, tall, t);
  // 4:5: taller while the title is up (its words reach ≈300 px) and the phone starts up under it
  const band = tall ? 360 : 230 + 90 * (1 - ramp(t, tl.S("s1"), 0.5));
  const phoneOut = ramp(t, tl.S("cta") - 0.5, 0.7, ease.in);
  const at = ed.video(t);
  // the screen: off (black) from the side button until it is woken
  const dark = ramp(t, ed.offAt, 0.09, ease.out) * (1 - ramp(t, ed.wakeAt, 0.22, ease.inOut));
  // the iPhone comes in beside it for the last line
  const iIn = ramp(t, tl.S("s5") - 0.2, 0.8, ease.outQuint);
  const ix = -(SW / 2 + AFRAME + 80 + ((ISW + IFRAME * 2) * IS) / 2);
  return (
    <AbsoluteFill style={{ background: "#e6efe9", overflow: "hidden" }}>
      <Wall t={t} wall={1} patch={1} W={W} H={H} drift={-t * 7} />
      <AbsoluteFill style={{ opacity: 1 - phoneOut }}>
        <World cam={cam} W={W} H={H} f={F}>
          {iIn > 0 && (
            <Obj x={ix - (1 - iIn) * 300} y={0} z={0} s={IS} w={ISW + IFRAME * 2} h={ISH + IFRAME * 2} opacity={iIn}>
              <IPhone w={ISW} shadow={1.2}>
                <Footage src={TI.file} cuts={[{ at: 0, from: IOS_AUDIO - (tl.S("s5") - 0.2), until: IOS_UNTIL }]} t={t} w={ISW} h={ISH} />
              </IPhone>
            </Obj>
          )}
          <Obj x={0} y={0} z={0} w={SW + AFRAME * 2} h={SH + AFRAME * 2}>
            <AndroidPhone w={SW} h={SH} shadow={1.2}>
              {t >= ed.offAt + 0.1 && <Footage src={T.file} cuts={ed.beats} t={t} w={SW} h={SH} />}
              {t < ed.offAt + 0.1 && <Footage src={TB.file} cuts={ed.opening.beats} t={t} w={SW} h={SH} />}
              {at !== null && <PlayerVideo src={VIDEO} r={PLAYER} at={at} />}
              {at !== null && t > ed.controlsAt - 0.02 && (
                <Img src={staticFile(CONTROLS_PNG)} style={{ position: "absolute", left: PLAYER.x, top: PLAYER.y, width: PLAYER.w, height: PLAYER.h, opacity: ease.outQuint(clamp((t - ed.controlsAt) / 0.15)) }} />
              )}
              <Spotlight list={ed.spots} t={t} />
              <Touches k={kb} taps={ed.opening.taps} t={t} />
              <Touches k={k} taps={ed.taps} t={t} />
              {dark > 0 && <div style={{ position: "absolute", inset: 0, background: "#000", opacity: dark }} />}
            </AndroidPhone>
          </Obj>
        </World>
      </AbsoluteFill>
      {/* 4:5: the phone sits close under the title and its top passes under it as the camera moves (from 1.2 s): the band
          is in before (9:16: the title has gone before the phone gets there) */}
      <TopVeil H={H} band={band} opacity={(tall ? ramp(t, tl.S("s1") - 0.6, 0.6) : ramp(t, 0.8, 0.35)) * (1 - ramp(t, tl.S("cta") - 0.6, 0.5))} />
      <Title name="الاستماع في الخلفية" t={t} until={tl.S("s1")} top={(tall ? 120 : 60) * u} u={u} />
      <Lines
        tl={tl}
        ids={["s1", ["s2_1", "s2_2"], "s3", "@sheikh", "s4", "s5"]}
        t={t}
        top={(tall ? 110 : 44) * u}
        size={(tall ? 62 : 50) * u}
        width={W - 120 * u}
        sheikh="@sheikh"
        captions={CAPTIONS}
        linger={{ "@sheikh": 1.0 }}
      />
      <EndCard tl={tl} t={t} shape={shape} u={u} />
      <PhoneAudio
        tl={tl}
        ed={ed.all}
        src={(id) => (id === "cta" ? "audio/vo/cta/ar/cta.wav" : id.startsWith("@") ? `audio/inserts/f4/${id.slice(1)}.wav` : `audio/vo/f4/ar/${id}.wav`)}
        extra={[{ t: ed.offAt - 0.03, name: "tap", vol: 0.16 }, { t: ed.wakeAt - 0.05, name: "tap", vol: 0.12 }]}
      />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 30, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} cut {cutAt(ed.beats, t)} src {takeTime(ed.beats, t).toFixed(2)}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const feature4Duration = () => f4Timeline().duration;
export const feature4Edit = () => edit(f4Timeline());
