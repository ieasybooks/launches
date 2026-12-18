import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import take from "../../data/f7b-take.json";
import voCta from "../../data/vo-cta-ar.json";
import voF7 from "../../data/vo-f7-ar.json";
import { loadFonts } from "../../lib/fonts";
import { ease, ramp } from "../../lib/motion";
import { buildTimeline, type Plan, type Timeline, type VoClip } from "../../lib/timeline";
import { IPhone } from "../../parts/devices";
import { Wall } from "../../v2/scenes/Room";
import { Obj, path, World } from "../../v2/world";
import { cutAt, EndCard, Footage, Lines, type Shape, takeTime, Title, TopVeil } from "../parts";
import { Drops, editor, kit, type Layout, PhoneAudio, type Rect, Rises, rowsShot, type Spot, Spotlight, tabShot, type Take, Touches, Veils } from "../phone";

// Feature film 7, المتحدثون والقنوات وقوائم التشغيل (docs/script-features.md), reworked 2026-12-07 (owner: "explain to the
// watcher that they can search for a speaker, a channel, or a playlist from the browse tab in the app … You went deep"):
// one recorded iPhone take (capture/ios test19F7Browse, FAQIEH_RECORD=ios-f7b-take; scripts/features/take2.py f7b
// ios-f7b-take), nothing opened: the app's home; تصفّح, its three lists named as the line counts them; «لبيب» typed in the
// speakers' search: لبيب نجيب عبدالله (Yemen); «القنوات», «لبيب» again: his channel; «قوائم التشغيل», «شرح بداية الهداية»
// typed: his «شرح بداية الهداية للإمام الغزالي…» first.

const T = take as unknown as Take;
// The letters' own frames, read off the take (its marks run ~0.45 s behind the picture here, so the key finder read
// each letter one late): the first frame each one shows in the field
T.keys["type-speaker"] = [47.44, 47.94, 48.51, 50.64];
T.keys["type-channel"] = [77.14, 77.54, 77.99, 80.19];
T.keys["type-playlist"] = [105.81, 106.41, 106.91, 107.41, 108.01, 108.61, 109.21, 110.11, 110.71, 111.51, 112.21, 112.81, 113.31, 113.81, 114.31, 114.81, 116.91];
const k = kit(T);
const SW = 1206;
const SH = 2622;
const FRAME = SW * 0.035;
const F = 1800;
const L: Layout = { SW, SH, LEAD: 0.32, RISE: 0.42, FIXED: [[0, 150], [2290, 2622]], GLASS_TOP: 1456, KB_TOP: 1630, PAGE: "#ffffff" };
const DROP = 0.32;

/** Where things are on the take's screen (capture px, measured on its frames). */
const PAGE: Rect = { x: 0, y: L.FIXED[0][1], w: SW, h: L.FIXED[1][0] - L.FIXED[0][1] };
const TAB_BAR: Rect = { x: 0, y: L.FIXED[1][0], w: SW, h: SH - L.FIXED[1][0] };
const SEGMENTS: Rect = { x: 0, y: 390, w: SW, h: 176 }; // المتحدثون | القنوات | قوائم التشغيل
const BELOW_SEGMENTS: Rect = { x: 0, y: 580, w: SW, h: L.FIXED[1][0] - 580 }; // the field and the list
const RESULTS: Rect = { x: 0, y: 790, w: SW, h: L.GLASS_TOP - 790 }; // under the field, above the keyboard
/** Each list's segment (the control's three equal thirds; the selected one's pill measured: 787–1155 × 411–543), lifted
 *  as the line counts it by one lens of the pill's own shape gliding from one to the next (owner 2026-12-07: the rings,
 *  square-cornered and cut into their neighbours, were bad). */
const SEG = {
  speakers: { x: 780, y: 404, w: 382, h: 146 }, // round the selected pill
  channels: { x: 429, y: 404, w: 348, h: 146 }, // inside their thirds: clear of the selected pill's edge
  playlists: { x: 55, y: 404, w: 348, h: 146 },
};
const SEG_RADIUS = 73;
/** The cards' corners. */
const CARD_RADIUS = 36;
const pad = (r: Rect, d: number): Rect => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });

export const F7_PLAN: Plan = [
  ["s1", 3.2], // the feature's name over the app's home; close on the tab bar, تصفّح; its three lists, each lifted as it is counted
  ["s2", 0.35], // «ابحث فيها:»; the speakers' field, the keyboard
  ["s3", 0.25], // «لبيب» typed, his card; the keyboard down
  ["s4", 1.9], // «القنوات», «لبيب» again, his channel
  ["s5", 2.3], // «قوائم التشغيل», «شرح بداية الهداية» typed, his course first
  ["cta", 4.0], // his course typed, found, lifted
];
const END_HOLD = 2.4;
export const f7Timeline = (): Timeline =>
  buildTimeline("feature-7b-ar", "ar", { ...(voF7 as Record<string, VoClip>), cta: (voCta as Record<string, VoClip>).cta }, F7_PLAN, END_HOLD);

const edit = (tl: Timeline) => {
  const { S, E, cue } = tl;
  const ed = editor(k, L);
  const { show, tap, letters, veils, drops, K } = ed;
  const spots: Spot[] = [];

  // the app's home, settled
  const home = k.before("browse", 0.6);
  show(0, home, home);
  // تصفّح, the camera close on the tab bar (owner 2026-12-07): the speakers (the app's loading logo between never shown:
  // old page, blank page, new; the tab bar dissolved)
  const browseAt = S("s1") - 1.0;
  const browse = k.rest(k.arrive(k.mark("browse") + 1.5, 3000) + 0.3);
  tap("browse", browseAt, 0, { from: home, to: browse });
  veils.push({ from: browseAt - 0.02, at: browseAt + 0.14, dur: 0.32, r: PAGE, color: L.PAGE });
  veils.push({ from: browseAt - 0.02, at: browseAt, dur: 0.14, r: PAGE, src: home });
  veils.push({ from: browseAt - 0.02, at: browseAt, dur: 0.3, r: TAB_BAR, src: home });
  K.browse = browseAt;
  // «أكثر من مئتي متحدّث، ومئتي قناة، وعشرين ألف قائمة تشغيل»: each list's segment as it is counted
  const counted = [
    { word: "متحدث", r: SEG.speakers },
    { word: "قناة", r: SEG.channels },
    { word: "قائمة", r: SEG.playlists },
  ].map(({ word, r }) => ({ at: cue("s1", word) - 0.1, r }));
  spots.push({ from: counted[0].at, to: E("s1") + 0.2, rect: counted[0].r, radius: SEG_RADIUS, moves: counted.slice(1).map((c) => ({ at: c.at - 0.18, rect: c.r, dur: 0.34 })) });

  /** A search: the field (the keyboard drawn rising), its letters, the list held as it was until the answer, ✓ (the
   *  keyboard drawn going down), the card it found lifted. */
  const search = (name: string, field: string, at: number, text: string, pace: number, before: number, cardBox: Rect, hold: number) => {
    const first = T.keys[`type-${name}`][0];
    tap(field, at, 0, { from: before, keyboard: { scroll: 0, over: first - 0.12, top: RESULTS.y } });
    const typeAt = at + L.RISE + 0.2;
    const typed = letters(`type-${name}`, typeAt, text, pace);
    const found = k.rest(k.mark(`type-${name}-done`) + 1.0);
    veils.push({ from: typeAt - 0.02, at: typed.end + 0.08, dur: 0.35, r: RESULTS, src: first - 0.12 });
    show(typed.end + 0.06, found, found);
    const dropAt = typed.end + 0.7;
    const after = k.rest(k.mark(`done-${name}`) + 1.0);
    tap(`done-${name}`, dropAt, 0, { from: found, to: after });
    drops.push({ at: dropAt, dur: DROP, under: found, over: after });
    spots.push({ from: dropAt + DROP + 0.1, to: dropAt + DROP + 0.1 + hold, rect: pad(cardBox, 14), radius: CARD_RADIUS + 14 });
    return { typeAt, end: typed.end, dropAt, after };
  };
  /** A list's segment tapped: the pill moves and the list under it changes in one frame in the app: dissolved. */
  const segment = (step: string, at: number, from: number) => {
    const to = k.rest(k.mark(step) + 0.8);
    tap(step, at, 0, { from, to });
    veils.push({ from: at - 0.02, at, dur: 0.18, r: SEGMENTS, src: from });
    veils.push({ from: at - 0.02, at: at + 0.12, dur: 0.3, r: BELOW_SEGMENTS, color: L.PAGE });
    veils.push({ from: at - 0.02, at, dur: 0.12, r: BELOW_SEGMENTS, src: from });
    return to;
  };

  // «ابحث فيها:» (the tab is not named: the voice kept reading «تَصَفُّح»); «عن الشيخ باسمه»: «لبيب», his card
  const speakerAt = Math.max(E("s2") + 0.05, S("s3") - 0.3);
  const sp = search("speaker", "tap-speakers", speakerAt, "لبيب", 0.13, browse, { ...boxOf("speaker-card") }, 0.9);
  K.speaker = speakerAt;
  K.speakerDrop = sp.dropAt;

  // «أو عن قناته»: «القنوات», «لبيب» again, his channel
  const channelsAt = Math.max(cue("s4", "قناته") - 0.15, sp.dropAt + DROP + 1.1);
  const channels = segment("channels", channelsAt, sp.after);
  const channelAt = channelsAt + 0.75;
  const ch = search("channel", "tap-channels", channelAt, "لبيب", 0.11, channels, { ...boxOf("channel-card") }, 0.7);
  K.channels = channelsAt;
  K.channelDrop = ch.dropAt;

  // «أو عن قائمة تشغيل بعنوانها»: «قوائم التشغيل», «شرح بداية الهداية», his course first
  const listsAt = Math.max(S("s5") - 0.05, ch.dropAt + DROP + 0.8);
  const lists = segment("playlists", listsAt, ch.after);
  const listAt = listsAt + 0.62;
  const pl = search("playlist", "tap-playlists", listAt, "شرح بداية الهداية", 0.075, lists, { ...boxOf("playlist-card") }, 1.1);
  K.lists = listsAt;
  K.listDrop = pl.dropAt;

  const done = ed.done();
  return { ...done, spots };
};

/** A step's box from the take (capture px). */
function boxOf(step: string): Rect {
  return k.box(step);
}

const useCamera = (tl: Timeline, ed: ReturnType<typeof edit>, W: number, H: number, tall: boolean, t: number) => {
  const { S } = tl;
  const top = tall ? 470 : 300;
  const rows = rowsShot(SW, SH, W, H, top, tall ? 50 : 30);
  const P = <A,>(a: A, b: A) => (tall ? a : b);
  // 4:5: the feature's name takes two lines (to ≈400 px): the opening phone starts below it, not under its second line
  const openRows = tall ? rows : rowsShot(SW, SH, W, H, 440, 30);
  const OPEN = (extra = {}) => openRows(-90, SH + 90, extra);
  const BROWSE = P(rows(150, 2622), rows(300, 2400));
  const TABBAR = tabShot(SW, SH, W, H, tall);
  const TYPE = P(rows(300, 2622), rows(380, 2622));
  const { K } = ed;
  const key = (time: number, pose: object, hold = false) => ({ t: time, pose, hold });
  return path([
    key(0, OPEN({ ry: -7, rx: 2 })),
    // close on the tab bar for تصفّح (owner 2026-12-07: the move here was too fast), then out to its page
    key(0.65, OPEN(), true),
    key(K.browse - 0.2, TABBAR, true),
    key(K.browse + 0.35, TABBAR, true),
    key(K.browse + 1.3, BROWSE, true),
    key(K.speaker - 0.3, BROWSE, true),
    key(K.speaker + 0.4, TYPE, true),
    key(K.speakerDrop, TYPE, true),
    key(K.speakerDrop + 0.6, BROWSE, true),
    key(K.channels + 0.4, BROWSE, true),
    key(K.channels + 1.0, TYPE, true),
    key(K.channelDrop, TYPE, true),
    key(K.channelDrop + 0.6, BROWSE, true),
    key(K.lists + 0.4, BROWSE, true),
    key(K.lists + 1.0, TYPE, true),
    key(K.listDrop, TYPE, true),
    key(K.listDrop + 0.6, BROWSE, true),
    key(S("cta") - 0.8, BROWSE, true),
    key(S("cta") + 0.25, rows(-1400, SH + 1400)),
  ])(t);
};

const CAPTIONS: Record<string, string> = {
  s1: "أكثر من مئتي متحدّث، ومئتي قناة، وعشرين ألف قائمة تشغيل،",
  s2: "ابحث فيها:",
  s3: "عن الشيخ باسمه،",
  s4: "أو عن قناته،",
  s5: "أو عن قائمة تشغيل بعنوانها.",
};

export const Feature7: React.FC<{ shape: Shape; debug?: boolean }> = ({ shape, debug }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const tl = f7Timeline();
  const tall = shape === "9x16";
  const u = W / 1080;
  const ed = edit(tl);
  const cam = useCamera(tl, ed, W, H, tall, t);
  // (taller while the feature's two-line name is up over the page, close on the tab bar: 4:5's second line reaches ≈420 px)
  // the name leaves just after the tab is tapped, while the camera is still close on the tab bar: the page that comes up
  // as it goes back out (its photos) must not pass under it; the band back once it has gone
  const nameUntil = ed.K.browse + 0.4;
  const band = (tall ? 360 : 230) + (tall ? 150 : 200) * (1 - ramp(t, nameUntil, 0.5));
  const phoneOut = ramp(t, tl.S("cta") - 0.5, 0.7, ease.in);
  const S = { file: T.file, L };
  const now = takeTime(ed.beats, t);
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
              <Spotlight list={ed.spots} t={t} />
              <Touches k={k} taps={ed.taps} t={t} />
            </IPhone>
          </Obj>
        </World>
      </AbsoluteFill>
      {/* the band comes in with the title, before the camera moves in on the tab bar (0.65 s): the phone's top passes under the title on the way */}
      <TopVeil H={H} band={band} opacity={ramp(t, 0.25, 0.4) * (1 - ramp(t, tl.S("cta") - 0.6, 0.5))} />
      <Title name="المتحدثون والقنوات وقوائم التشغيل" t={t} until={nameUntil} top={(tall ? 120 : 60) * u} u={u} />
      <Lines
        tl={tl}
        ids={["s1", ["s2", "s3"], "s4", "s5"]}
        t={t}
        top={(tall ? 110 : 44) * u}
        size={(tall ? 62 : 50) * u}
        width={W - 120 * u}
        captions={CAPTIONS}
        linger={{ s5: 1.0 }}
      />
      <EndCard tl={tl} t={t} shape={shape} u={u} />
      <PhoneAudio tl={tl} ed={ed} src={(id) => (id === "cta" ? "audio/vo/cta/ar/cta.wav" : `audio/vo/f7/ar/${id}.wav`)} />
      {debug && (
        <div style={{ position: "absolute", left: 10, bottom: 10, fontFamily: "monospace", fontSize: 30, color: "#c00", background: "#fff" }}>
          t {t.toFixed(2)} cut {cutAt(ed.beats, t)} src {now.toFixed(2)}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const feature7Duration = () => f7Timeline().duration;
export const feature7Edit = () => edit(f7Timeline());
