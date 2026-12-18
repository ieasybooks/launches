import React from "react";
import { AbsoluteFill } from "remotion";
import voAr from "../../data/vo-main-ar.json";
import voice from "../../data/sheikh-wave.json";
import { DISPLAY, KITAB, LATIN, UI } from "../../lib/fonts";
import { clamp, ease, lerp, rand, ramp, soft, useStage } from "../../lib/motion";
import { clean, SpokenWords } from "../../parts/Kinetic";
import { LatticeLight } from "../../parts/Lattice";
import { fakeComments } from "../../parts/comments";
import type { Drive } from "../../parts/LivePage";
import { Logo } from "../../parts/Logo";
import { type Box, DOM, domBox, PagePlane } from "../../parts/Panel";
import { C } from "../../theme";
import { MAIN_ROOM, type RoomSpec, useFilm } from "../context";
import { keyTimes, type Times } from "../times";
import { dof, Obj, path, type Pose, settle, World } from "../world";

// The sunlit study, one continuous shot from the light to the sheikh's voice. The UI is the live faqieh.com page.

const F = 1800; // the lens
const PW = 1500; // a page's width in the world
const K = PW / 1440;
type Plane = { x: number; y: number; z: number; rx: number; ry: number };
const SEARCH: Plane = { x: 0, y: 0, z: 0, rx: 3, ry: -9 };
const MEDIA: Plane = { x: -1850, y: 60, z: -260, rx: 2, ry: 11 };
const LOGO = { x: 0, y: -1250, z: 0 };
/** The lesson's page in the room: its top part only. */
const MEDIA_CROP = { x: 0, y: 0, w: 1440, h: 640 };

const rad = (d: number) => (d * Math.PI) / 180;
/** A point on a page plane (page CSS px, lifted lz toward the viewer) in world coordinates. */
const onPlane = (p: Plane, px: number, py: number, lz = 0) => {
  const lx = (px - 720) * K;
  const ly = (py - 450) * K;
  const ax = rad(p.rx);
  const ay = rad(p.ry);
  const y1 = ly * Math.cos(ax) - lz * Math.sin(ax);
  const z1 = ly * Math.sin(ax) + lz * Math.cos(ax);
  return { x: p.x + lx * Math.cos(ay) + z1 * Math.sin(ay), y: p.y + y1, z: p.z - lx * Math.sin(ay) + z1 * Math.cos(ay) };
};
/** The camera centred on world point `at`, showing it at `s`× its world size. */
const look = (at: { x: number; y: number; z: number }, s: number, extra: Partial<Pose> = {}): Partial<Pose> => ({
  x: at.x, y: at.y, z: at.z, s, focus: at.z, rx: 0, ry: 0, rz: 0, ...extra,
});

const searchDrive = (T: Times, t: number, query: string): Drive => ({ doc, q }) => {
  const keys = keyTimes(T, rand, query);
  const typed = keys.filter((k) => k <= t).length;
  const input = q("input") as HTMLInputElement | null;
  if (input) input.value = t < T.typeStart ? "" : Array.from(query).slice(0, typed).join("");
  // our own caret, at the end of the typed text (the page's is hidden)
  let caret = doc.getElementById("film-caret");
  if (!caret && input) {
    caret = doc.createElement("div");
    caret.id = "film-caret";
    caret.style.cssText = "position:absolute;width:1.5px;height:20px;background:#1a1a1a;pointer-events:none;z-index:99";
    doc.body.appendChild(caret);
  }
  if (caret && input) {
    const measure = doc.getElementById("film-measure") ?? doc.body.appendChild(Object.assign(doc.createElement("span"), { id: "film-measure" }));
    const cs = doc.defaultView!.getComputedStyle(input);
    measure.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${cs.font}`;
    measure.textContent = input.value;
    const r = input.getBoundingClientRect();
    const sx = doc.defaultView!.scrollX;
    const sy = doc.defaultView!.scrollY;
    // Arabic typed into the English page's left-to-right field stays at the field's start, the caret before it
    caret.style.left = `${cs.direction === "ltr" ? r.left + parseFloat(cs.paddingLeft) - 1 + sx : r.right - parseFloat(cs.paddingRight) - measure.getBoundingClientRect().width - 2 + sx}px`;
    caret.style.top = `${r.top + r.height / 2 - 10 + sy}px`;
    const blink = t < T.typeStart || t > T.enter ? Math.floor(t * 2.2) % 2 === 0 : true;
    caret.style.opacity = t > T.results ? "0" : blink ? "1" : "0";
  }
  // the results arrive one by one, their highlights painting in, right to left
  const rows = [...doc.querySelectorAll<HTMLElement>("article.global-search-result-row")];
  const lifted = ramp(t, T.here - 0.1, 0.5);
  rows.forEach((row, i) => {
    const at = T.results + 0.07 * i;
    const k = ease.outQuint(ramp(t, at, 0.5, ease.linear));
    const isHit = row.getAttribute("data-film") === "hit";
    row.style.opacity = String(k * (isHit ? 1 - lifted : 1));
    row.style.transform = `translateY(${(1 - k) * 18}px)`;
    row.querySelectorAll<HTMLElement>("mark").forEach((m, j) => {
      if (!m.dataset.bg) m.dataset.bg = doc.defaultView!.getComputedStyle(m).backgroundColor;
      const p = ease.inOut(ramp(t, at + 0.22 + j * 0.035, 0.4, ease.linear)) * 100;
      m.style.background = `linear-gradient(to left, ${m.dataset.bg} ${p}%, transparent ${p}%)`;
    });
  });
  const empty = doc.querySelector<HTMLElement>('[data-film="results-empty"]');
  if (empty) empty.style.opacity = String(1 - ramp(t, T.results, 0.1));
};

/** The lifted result, narrowed: the row laid out `width` px wide (capture/measure_lift.mjs measured it so). */
const liftDrive = (width: number): Drive => ({ q }) => {
  const row = q("hit");
  if (row) row.style.width = `${width}px`;
};

const mediaDrive = (T: Times, t: number): Drive => ({ doc, q }) => {
  fakeComments(doc);
  const box = q("segments");
  const active = q("active");
  if (!box || !active) return;
  // the page opens with the 47:48 line at the top of its transcript, as it does from a search hit: no scrolling
  box.scrollTop += active.getBoundingClientRect().top - box.getBoundingClientRect().top - 12;
  // the line marked as the one being said, coming in as the page settles: the site's tint and the line on its start
  // side (components.css, aria-current="time"), drawn in step; its time fills once it is half in
  const k = ramp(t, T.toMedia + 0.45, 0.6);
  // the passage was just found, not kept: the demo account's bookmark on it (an earlier cut's) is not shown
  active.querySelector<HTMLElement>("[data-transcript-segment-bookmark-state]")?.setAttribute("hidden", "");
  if (k >= 0.5) active.setAttribute("aria-current", "time");
  else active.removeAttribute("aria-current");
  const side = doc.documentElement.dir === "rtl" ? -1 : 1;
  active.style.backgroundColor = `color-mix(in oklab, var(--color-primary) ${(7 * k).toFixed(3)}%, transparent)`;
  active.style.boxShadow = `inset ${(3 * side * k).toFixed(3)}px 0 0 color-mix(in oklab, var(--color-primary) ${(100 * k).toFixed(2)}%, transparent)`;
  active.style.opacity = String(1 - ramp(t, T.lineLift + 0.15, 0.3));
};

const VOICE_FROM = 2880.4; // the sheikh's clip is 48:00.4–48:10.15 of the lesson (data/main/inserts.json)
const clock = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`);

/** His voice as it plays: the clip's own waveform (scripts/waveform.py) filling right to left as he speaks, and the
 *  lesson's time running with it, 48:00 to 48:10. The bars rise in as the card lifts (`appear`, 0→1). */
const VoiceStrip: React.FC<{ t: number; start: number; appear: number; rtl: boolean }> = ({ t, start, appear, rtl }) => {
  const n = voice.bars.length;
  const heard = clamp((t - start) / voice.duration); // how much of his clip has played
  const WIDTH = 444; // the bars' own width in the card (560 less its padding, the disc, the time and the gaps)
  const H = 26;
  const BAR = 3.2;
  const step = BAR + (WIDTH - n * BAR) / (n - 1); // spread edge to edge, the first bar where reading starts
  // Vector bars, not boxes: Chrome rounds a box's fractional edges to whole pixels, and its parallel render tabs
  // rounded these thin bars differently, so they jumped a pixel up and down between frames. SVG shapes aren't rounded.
  const bars = (color: string) =>
    voice.bars.map((v, i) => {
      const grow = ease.outQuint(clamp((appear - (i / n) * 0.35) / 0.65));
      const h = Math.max(2, H * v * grow);
      const r = Math.min(BAR / 2, h / 2);
      return <rect key={i} x={rtl ? WIDTH - BAR - i * step : i * step} y={(H - h) / 2} width={BAR} height={h} rx={r} ry={r} fill={color} />;
    });
  // drawn twice: idle, and heard (in the app's teal) inside a clip that widens from where reading starts as he speaks,
  // so the edge between them glides through the bars rather than stepping from one bar to the next
  const heardW = WIDTH * heard;
  return (
    <div dir={rtl ? "rtl" : "ltr"} style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, paddingTop: 11, borderTop: "1px solid rgba(0,82,83,0.08)" }}>
      <div style={{ width: 22, height: 22, borderRadius: 11, background: C.primary, display: "flex", alignItems: "center", justifyContent: "center", gap: 3, flex: "none", opacity: soft(appear) }}>
        <span style={{ width: 2.5, height: 8, borderRadius: 1, background: "#fff" }} />
        <span style={{ width: 2.5, height: 8, borderRadius: 1, background: "#fff" }} />
      </div>
      <svg width={WIDTH} height={H} viewBox={`0 0 ${WIDTH} ${H}`} shapeRendering="geometricPrecision" style={{ display: "block", flex: "none" }}>
        <defs>
          <clipPath id="voice-heard">
            <rect x={rtl ? WIDTH - heardW : 0} y={0} width={heardW} height={H} />
          </clipPath>
        </defs>
        <g>{bars("rgba(0,82,83,0.18)")}</g>
        <g clipPath="url(#voice-heard)">{bars(C.primary)}</g>
      </svg>
      <span style={{ flex: "none", minWidth: 34, textAlign: rtl ? "left" : "right", fontFamily: LATIN, fontWeight: 600, fontSize: 11.5, color: C.sub, fontVariantNumeric: "tabular-nums", opacity: soft(appear) }}>
        {clock(VOICE_FROM + clamp(t - start, 0, voice.duration))}
      </span>
    </div>
  );
};

/** The 47:48 line as a card; its words light up as the sheikh says them, his voice playing beneath them. Sized in world
 *  px (seen ~2.7×). */
const LineCard: React.FC<{ t: number; lang: string }> = ({ t, lang }) => {
  const { tl, T } = useFilm();
  const words = tl.words("@sheikh");
  const shown = (voAr as Record<string, { caption: string }>)["@sheikh"].caption.split(" ");
  return (
    <div style={{ width: 560, padding: "16px 20px 18px", borderRadius: 14, background: "#ffffff", boxShadow: "0 0 0 1px rgba(50,185,180,0.5), 0 0 26px rgba(50,185,180,0.3), 0 24px 50px rgba(20,60,50,0.28)" }}>
      <div dir="rtl" style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 8, whiteSpace: "nowrap" }}>
        <span style={{ fontFamily: LATIN, fontWeight: 700, fontSize: 13, color: C.primary, padding: "1px 6px", borderRadius: 5, background: "rgba(50,185,180,0.15)" }}>47:48</span>
        <span style={{ fontFamily: UI, fontWeight: 600, fontSize: 11, color: C.ink }}>عبدالرزاق البدر</span>
        <span style={{ fontFamily: UI, fontSize: 10.5, color: C.sub }}>· 006 - شرح الأدب المفرد</span>
      </div>
      <div dir="rtl" style={{ fontFamily: KITAB, fontSize: 20, lineHeight: 1.68, display: "flex", flexWrap: "wrap", columnGap: "0.27em" }}>
        {words.map((w, i) => {
          const now = t >= w.at - 0.03 && t < w.end + 0.12;
          const said = t >= w.at - 0.03;
          return (
            <span key={i} style={{ color: now ? C.primary : said ? C.ink : "#a9b8b5", background: now ? "rgba(50,185,180,0.17)" : "transparent", borderRadius: 4, padding: "0 2px", margin: "0 -2px" }}>
              {shown.length === words.length ? shown[i] : w.word}
            </span>
          );
        })}
      </div>
      {lang === "en" && <div style={{ marginTop: 9, fontFamily: LATIN, fontSize: 11.5, lineHeight: 1.45, color: C.sub }}>“{tl.clips["@sheikh"].caption}”</div>}
      <VoiceStrip t={t} start={T.sheikh} appear={ramp(t, T.lineLift + 0.2, 0.6, ease.linear)} rtl={lang !== "en"} />
    </div>
  );
};

/** The lesson as a timeline: (in the main film) an hour and seven minutes, the playhead diamond landing on 47:48. */
const Timeline: React.FC<{ t: number; T: Times; w: number; rtl: boolean; spec: RoomSpec }> = ({ t, T, w, rtl, spec }) => {
  const appear = ramp(t, T.minuteN - 0.35, 0.45, ease.outQuint);
  const travel = ramp(t, T.minuteN - 0.15, 0.95, ease.inOut);
  const p = (spec.hitAt / spec.duration) * travel; // 47:48 of 1:07:20
  const x = rtl ? w * (1 - p) : w * p; // the playhead runs the way the film's language reads
  const hour = ramp(t, T.hour - 0.1, 0.4);

  return (
    <div style={{ position: "relative", width: w, height: 120, opacity: soft(appear), transform: `translateY(${(1 - appear) * 20}px)` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 58, height: 5, borderRadius: 5, background: "rgba(0,82,83,0.16)" }} />
      <div style={{ position: "absolute", ...(rtl ? { left: x, right: 0 } : { left: 0, width: x }), top: 58, height: 5, borderRadius: 5, background: C.accent }} />
      <div style={{ position: "absolute", left: x - 13, top: 47, width: 26, height: 26, background: C.green, transform: "rotate(45deg)", boxShadow: "0 0 24px rgba(60,210,120,0.65)" }} />
      <div style={{ position: "absolute", left: x - 70, top: 0, width: 140, textAlign: "center", fontFamily: LATIN, fontWeight: 700, fontSize: 32, color: C.primary }}>
        {clock(p * spec.duration)}
      </div>
      <div style={{ position: "absolute", [rtl ? "right" : "left"]: 0, top: 80, fontFamily: LATIN, fontSize: 20, color: C.sub }}>0:00</div>
      <div style={{ position: "absolute", [rtl ? "left" : "right"]: 0, top: 80, fontFamily: LATIN, fontWeight: hour > 0.5 ? 700 : 400, fontSize: lerp(20, 26, hour), color: lerp(0, 1, hour) > 0.5 ? C.primary : C.sub }}>{spec.durationLabel}</div>
    </div>
  );
};

/** A sage wall, and sunlight through a mashrabiya falling on it as one soft patch from the upper right,
 *  drifting slowly, as in the site's hero images. `patch` can lead `wall` so the light arrives first. */
export const Wall: React.FC<{ t: number; wall: number; patch: number; W: number; H: number; drift: number }> = ({ t, wall, patch, W, H, drift }) => {
  const mask = "radial-gradient(ellipse 52% 48% at 50% 46%, #000 30%, transparent 78%)";
  return (
    <>
      <AbsoluteFill style={{ background: "linear-gradient(165deg, #edf3ef 0%, #dde9e1 52%, #cfdfd5 100%)", opacity: wall }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 76% 20%, rgba(255,244,214,0.5) 0%, rgba(255,244,214,0) 58%)", opacity: wall }} />
      <div
        style={{
          position: "absolute", left: W * 0.34 + drift, top: -H * 0.18, width: W * 0.95, height: H * 1.15, transform: "rotate(-8deg) skewX(-22deg)",
          opacity: 0.9 * patch, mixBlendMode: "screen", WebkitMaskImage: mask, maskImage: mask, filter: "blur(9px)",
        }}
      >
        <LatticeLight w={W * 0.95} h={H * 1.15} cell={300} color="#fff3d6" offset={t * 10} />
      </div>
    </>
  );
};

export const Room: React.FC = () => {
  const { t } = useStage();
  const { T, W, H, u, tl, text, rtl, lang, P, room = MAIN_ROOM } = useFilm();
  if (t < T.light - 0.05 || t > T.sheikhEnd + 0.7) return null;
  // Portrait frames are as wide as 16:9 is high, so the page is never shown whole there: the camera keeps to its right
  // part, where an Arabic page begins (the field and the typed words, the results from their thumbnails, the hit's
  // title and time), at sizes that stay readable on a phone, and reads along the lines it shows.
  const pick = <V,>(wide: V, tall: V) => (P ? tall : wide);
  // The English film shows the English pages, which are laid out as mirror images of the Arabic ones: its world is
  // shown mirrored (World mirror) with each page the right way round, so every position here, in the Arabic page's
  // frame, lands on its English counterpart, and the camera moves as the Arabic film's does, mirrored: it reads along
  // a result from its thumbnail on, left to right. (The result's Arabic words read the other way on the English page,
  // but the English film's eye travels the way its viewer reads; following the Arabic words made this the one move in
  // the film that ran the Arabic way.) Clips are in the page's own frame.
  const page = (id: string) => (rtl ? id : `${id}-en`);
  const read = (x: number) => x;
  const own = (b: Box) => (rtl ? b : { ...b, x: 1440 - b.x - b.w });
  const HX = pick(660, 885); // where the camera looks across the lifted hit (in portrait: its right edge, the thumbnail, just in)
  /** In portrait, the page y the camera centres on so that page y `edge` is at the frame's top (seen at scale s). */
  const fromTop = (edge: number, s: number) => edge + H / 2 / (s * K);

  const hit = domBox(room.search, "hit");
  const shownH = P ? (DOM[page(room.search)]?.viewport.height ?? 900) : 900;
  const row0 = domBox(room.search, room.read);
  // the main film goes on to the lesson's page; the مشايخ film's room ends on the hit and its timeline
  const lesson = room.opensLesson;
  const leave = lesson ? T.toMedia : Infinity;
  // the lifted hit as a card: the whole row (the film shows pages without a scrollbar, so the row is 15 px wider
  // than dom.json's box, which cut the thumbnail off), with the same margin at its sides as above and below it.
  // Or (the مشايخ film), narrowed: the row laid out as the site lays a result out on a narrower screen, its snippet
  // wrapping, so all of it fits a portrait frame. It fades in as it lifts, while the row beneath it fades out.
  const narrow = room.liftWidth ? domBox(room.search, "hit-lift") : null;
  const card = narrow ?? { ...hit, w: hit.w + 15 };
  const liftBox = narrow ?? hit; // what the camera and the timeline sit under
  const HXc = narrow ? narrow.x + narrow.w / 2 : HX;
  const CARD_PAD = 12;
  const lift = ramp(t, T.here - 0.1, 0.95, ease.inOut) * 230; // from rest: no first-frame jump
  const hitAt = onPlane(SEARCH, card.x + card.w / 2, card.y + card.h / 2, lift);
  const lineAt = onPlane(SEARCH, P ? HXc : hit.x + hit.w / 2, liftBox.y + liftBox.h + 70, lift);
  const TLW = narrow ? 660 : pick(1090, 760); // the timeline's width (world px); under the narrowed card, as narrow
  const active = domBox("media-4748", "active");
  const cardLift = ease.outQuint(ramp(t, T.lineLift, 0.75, ease.linear));
  const activeAt = onPlane(MEDIA, active.x + active.w / 2, active.y + active.h / 2, 30 + 60 * cardLift);

  // One shot. The camera keeps travelling right to left across the page and on to the lesson's page, and keeps
  // moving down the results to the hit; only the zoom reverses, so it never stops dead between beats.
  const at = (px: number, py: number, lz = 0, plane = SEARCH) => onPlane(plane, px, py, lz);
  const hold = path([
    { t: T.light, pose: look({ ...LOGO, y: LOGO.y + 110 }, 0.95) },
    { t: T.turnEnd + 0.3, pose: look({ ...LOGO, y: LOGO.y + 110 }, 1.02) }, // until «ومحاضراتهم» has landed
    // in portrait the field sits in the frame's upper part, the room for the results below it
    { t: T.typeStart - 0.15, pose: look(at(pick(1120, 1060), pick(145, fromTop(-40, 2.1))), pick(2.2, 2.1), { ry: -4, rx: 2 }) },
    { t: T.typeEnd + 0.1, pose: look(at(pick(1040, 1060), pick(145, fromTop(-40, 2.2))), pick(2.35, 2.2), { ry: -4, rx: 2 }) },
    // in portrait only a little way out (2.2 → 1.55 → 1.9, not down to 1.15), the results filling the frame from the
    // field down, their thumbnails in
    { t: T.results + 0.75, pose: look(at(pick(720, 950), pick(360, fromTop(60, 1.55))), pick(1.2, 1.55), { ry: -3, rx: 2 }) },
    // as the narrator says it searches what the scholars said, the camera reads along a highlighted line
    { t: T.inside + 0.25, pose: look(at(read(pick(1010, 1000)), row0.y + 24), pick(2.25, 1.9), { ry: -3, rx: 2 }) },
    { t: T.titles + 0.5, pose: look(at(read(pick(740, 700)), row0.y + 28), pick(2.35, 1.95), { ry: -3, rx: 2 }) },
    // (the narrowed card is seen closer: all of it fits, and its words read on a phone)
    { t: T.here + 0.8, pose: look(at(HXc, liftBox.y + liftBox.h / 2, lift), narrow ? 1.4 : 1.25, { ry: -2, rx: 1 }) },
    { t: T.minuteN + 0.5, pose: look(at(HXc, liftBox.y + liftBox.h + pick(40, 60), lift), narrow ? 1.3 : pick(1.15, 1.2), { ry: -2, rx: 1 }) },
    { t: T.search3End - 0.15, pose: look(at(HXc, liftBox.y + liftBox.h + pick(44, 64), lift), narrow ? 1.32 : pick(1.17, 1.22), { ry: -2, rx: 1 }) },
  ]);
  const g0 = T.search3End - 0.15;
  const g1 = T.lineLift + 0.8;
  const settled = onPlane(MEDIA, active.x + active.w / 2, active.y + active.h / 2, 90); // the line, fully lifted
  const stay = path([
    // the card fills the frame's width in portrait
    { t: g1, pose: look(settled, pick(2.7, 1.68)) },
    { t: T.sheikhEnd + 0.7, pose: look({ ...settled, y: settled.y + 3 }, pick(2.85, 1.74)) },
  ]);
  // From the hit to the sheikh's line: one unbroken move, not a path through stops. The camera travels across to
  // the lesson's page and arrives on the line, turning a little toward the page as it passes; the push-in starts
  // once it is on its way and ends as the line settles. Nothing stops or turns back on the way.
  const glide = (t: number): Pose => {
    const a = hold(g0);
    const b = stay(g1);
    const m = settle((t - g0) / 2.55);
    const k = settle((t - g0 - 0.8) / (g1 - g0 - 0.8));
    const mix = (key: keyof Pose) => lerp(a[key], b[key], m);
    return { x: mix("x"), y: mix("y"), z: mix("z"), focus: mix("focus"), rx: mix("rx"), rz: mix("rz"), ry: mix("ry") + 3 * Math.sin(Math.PI * m), s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), k)) };
  };
  const cam = t <= g0 || !lesson ? hold(t) : t >= g1 ? stay(t) : glide(t);

  // light through the lattice: first patches of light out of the dark, then the room
  const draw = clamp((t - (T.light + 0.25)) / 1.5);
  const words = tl.words("turn").slice(1).map((w) => ({ ...w, word: clean(w.word) }));
  const searchOn = t > T.searchIn - 0.6 && t < leave + 1.3;
  const mediaOn = lesson && t > T.toMedia - 0.3;
  const mediaTop = onPlane(MEDIA, 720, MEDIA_CROP.h / 2); // the cropped panel's centre on the page's plane
  const dim = ramp(t, T.lineLift + 0.1, 0.5);

  return (
    <AbsoluteFill style={{ opacity: 1 - ramp(t, T.sheikhEnd - 0.05, 0.65) }}>
      <World cam={cam} W={W} H={H} f={F} mirror={!rtl}>
        <Obj x={LOGO.x} y={LOGO.y} z={LOGO.z} w={700} h={260} opacity={1 - ramp(t, T.typeStart - 0.5, 0.4)} flat>
          <Logo k={draw} width={700} />
        </Obj>
        {text && (
          <Obj x={LOGO.x} y={LOGO.y + 245} z={LOGO.z} w={P && !rtl ? 960 : 1500} h={130} opacity={1 - ramp(t, T.typeStart - 0.5, 0.4)} flat>
            <div style={{ fontFamily: DISPLAY, fontSize: 76, lineHeight: 1.3, color: C.primary }}>
              <SpokenWords words={words} t={t} rtl={rtl} balance={!rtl} />
            </div>
          </Obj>
        )}
        {text && tl.has("what_2") && (
          // the مشايخ film's second line under the mark: «من مبادرةٍ غير ربحية،»
          <Obj x={LOGO.x} y={LOGO.y + 380} z={LOGO.z} w={1100} h={110} opacity={1 - ramp(t, T.typeStart - 0.5, 0.4)} flat>
            <div style={{ fontFamily: DISPLAY, fontSize: 58, lineHeight: 1.3, color: C.accent }}>
              <SpokenWords words={tl.words("what_2").map((w) => ({ ...w, word: clean(w.word) }))} t={t} rtl={rtl} />
            </div>
          </Obj>
        )}
        {searchOn && (
          <Obj x={SEARCH.x} y={SEARCH.y} z={SEARCH.z} rx={SEARCH.rx} ry={SEARCH.ry} w={PW} h={900 * K} opacity={ramp(t, T.searchIn - 0.6, 0.5) * (1 - ramp(t, leave + 0.7, 0.5))} blur={(lift / 230) * 2.4}>
            {/* in portrait the page runs on below 900 (its snapshot is taller), so the results fill the frame; in 16:9
                it is a laptop's page, laid out at 900 as it was approved */}
            <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: shownH * K, borderRadius: 22, boxShadow: "0 0 0 1px rgba(0,82,83,0.08), 0 60px 120px rgba(20,60,50,0.24)" }} />
            <PagePlane id={page(room.search)} width={PW} radius={22} viewHeight={shownH} drive={searchDrive(T, t, room.query)} />
          </Obj>
        )}
        {searchOn && t > T.here - 0.12 && (
          <Obj x={hitAt.x} y={hitAt.y} z={hitAt.z} rx={SEARCH.rx} ry={SEARCH.ry} w={(card.w + 2 * CARD_PAD) * K} h={card.h * K} opacity={(narrow ? ramp(t, T.here - 0.1, 0.35) : 1) * (1 - ramp(t, leave + 0.5, 0.5))} flat>
            <div style={{ padding: `0 ${CARD_PAD * K}px`, borderRadius: 16, overflow: "hidden", background: "#fff", boxShadow: `0 0 0 2px rgba(50,185,180,${0.6 * clamp(lift / 120)}), 0 0 ${40 * clamp(lift / 230)}px rgba(50,185,180,${0.28 * clamp(lift / 230)}), 0 ${40 * clamp(lift / 230)}px ${70 * clamp(lift / 230)}px rgba(20,60,50,${0.3 * clamp(lift / 230)})` }}>
              <PagePlane id={page(room.search)} width={PW} clip={own(card)} viewHeight={shownH} drive={narrow ? liftDrive(room.liftWidth!) : undefined} />
            </div>
          </Obj>
        )}
        {t > T.minuteN - 0.5 && t < leave + 1.2 && (
          <Obj x={lineAt.x} y={lineAt.y + 40} z={lineAt.z} rx={SEARCH.rx} ry={SEARCH.ry} w={TLW + 60} h={120} opacity={1 - ramp(t, leave + 0.5, 0.5)} flat>
            <div style={{ padding: "10px 0 6px", borderRadius: 18, background: "rgba(255,255,255,0.94)", boxShadow: "0 30px 60px rgba(20,60,50,0.22)", opacity: ramp(t, T.minuteN - 0.35, 0.4) }}>
              <div style={{ margin: "0 30px" }}>
                <Timeline t={t} T={T} w={TLW} rtl={rtl} spec={room} />
              </div>
            </div>
          </Obj>
        )}
        {mediaOn && (
          // only the page's top (player, transcript, title): its comments are never in the scene
          <Obj x={mediaTop.x} y={mediaTop.y} z={mediaTop.z} rx={MEDIA.rx} ry={MEDIA.ry} w={PW} h={MEDIA_CROP.h * K} opacity={ramp(t, T.toMedia - 0.35, 0.5)} blur={dim * 6}>
            <div style={{ position: "absolute", inset: 0, borderRadius: 22, boxShadow: "0 0 0 1px rgba(0,82,83,0.08), 0 60px 120px rgba(20,60,50,0.24)" }} />
            {/* behind the card while the sheikh speaks, the page recedes: softer, quieter in colour (its artwork is a
                strong red), a little darker */}
            <PagePlane id={page("media-4748")} width={PW} clip={own(MEDIA_CROP)} radius={22} drive={mediaDrive(T, t)} style={{ filter: `saturate(${(1 - 0.8 * dim).toFixed(3)})` }} />
            <div style={{ position: "absolute", inset: 0, borderRadius: 22, background: C.night, opacity: dim * 0.34 }} />
          </Obj>
        )}
        {lesson && t > T.lineLift - 0.05 && (
          <Obj x={activeAt.x} y={activeAt.y} z={activeAt.z} rx={lerp(MEDIA.rx, 0, cardLift)} ry={lerp(MEDIA.ry, 0, cardLift)} w={560} h={lang === "en" ? 275 : 233} s={lerp(0.82, 1, cardLift)} opacity={soft(cardLift) * (1 - ramp(t, T.sheikhEnd - 0.05, 0.5))} flat>
            <LineCard t={t} lang={lang} />
          </Obj>
        )}
      </World>
    </AbsoluteFill>
  );
};
