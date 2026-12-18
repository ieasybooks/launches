import React from "react";
import { AbsoluteFill, Freeze, Img, OffthreadVideo, staticFile, useVideoConfig } from "remotion";
import { DISPLAY, LATIN } from "../lib/fonts";
import { clamp, ease, lerp, ramp, soft } from "../lib/motion";
import type { Timeline } from "../lib/timeline";
import { clean, SpokenWords } from "../parts/Kinetic";
import { Logo } from "../parts/Logo";
import { C } from "../theme";
import { BADGES, END } from "../v2/scenes/Finale";

// Parts the feature films share: the phone's footage cut from a recorded take, the narration's words above the
// phone, the feature's name over the first shot, and the main film's end card.

export type Shape = "9x16" | "4x5";

/** One cut of a recorded take: from film time `at` the take plays from `from` (seconds in the take) at `rate`, and
 *  holds on `until` once it gets there. `xf`: a dissolve from the cut before, for a jump inside one screen. */
export type Cut = { at: number; from: number; until?: number; rate?: number; xf?: number };

const sourceAt = (c: Cut, t: number) => {
  const s = c.from + Math.max(0, t - c.at) * (c.rate ?? 1);
  return c.until !== undefined ? Math.min(s, c.until) : s;
};
/** Which cut is on screen at film time t (cuts in time order). */
export const cutAt = (cuts: Cut[], t: number) => {
  let k = 0;
  cuts.forEach((c, i) => {
    if (c.at <= t) k = i;
  });
  return k;
};
/** The take's time shown at film time t. */
export const takeTime = (cuts: Cut[], t: number) => sourceAt(cuts[cutAt(cuts, t)], t);

/** The take, cut and held as `cuts` say: every frame is the take's own frame at that moment. The frame is reached by
 *  trimming the video to it and freezing on its first frame: a frozen frame number past the composition's own length
 *  is clamped to its last frame (a 135 s take in a 41 s film showed 41.4 s for everything after). */
export const Footage: React.FC<{ src: string; cuts: Cut[]; t: number; w: number; h: number }> = ({ src, cuts, t, w, h }) => {
  const { fps } = useVideoConfig();
  const k = cutAt(cuts, t);
  const cur = cuts[k];
  const layers: { time: number; opacity: number }[] = [];
  const xf = cur.xf ?? 0;
  if (k > 0 && xf > 0 && t < cur.at + xf) layers.push({ time: sourceAt(cuts[k - 1], t), opacity: 1 });
  layers.push({ time: sourceAt(cur, t), opacity: layers.length ? ease.inOut(clamp((t - cur.at) / xf)) : 1 });
  return (
    <>
      {layers.map((l, i) => (
        <div key={i} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, opacity: l.opacity }}>
          <Freeze frame={0}>
            <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(l.time * fps)} muted style={{ width: w, height: h, display: "block" }} />
          </Freeze>
        </div>
      ))}
    </>
  );
};

/** A fingertip on the phone's screen (capture px), as a viewer would see a person touch it: it lands just before the
 *  screen answers (`at`, film time), rests while the finger is down, then lifts as a widening ring. */
export const Touch: React.FC<{ t: number; at: number; x: number; y: number; hold?: number; r?: number }> = ({ t, at, x, y, hold = 0.16, r = 64 }) => {
  const land = 0.2;
  if (t < at - land || t > at + hold + 0.9) return null; // gone (0.42 s) well before it leaves the page (see Lines)
  const k = ease.outQuint(clamp((t - (at - land)) / land));
  const up = clamp((t - (at + hold)) / 0.42);
  const dot = (1 - ease.inOut(clamp(up / 0.6))) * soft(k);
  const ring = lerp(1, 1.75, ease.outQuint(up));
  const press = lerp(1.3, 1, k) * lerp(1, 0.92, ease.inOut(clamp((t - at + 0.05) / 0.12)) * (1 - up));
  return (
    <>
      {up > 0 && (
        <div
          style={{
            position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%",
            border: `${5}px solid rgba(11,92,85,${(0.5 * (1 - ease.in(up))).toFixed(3)})`, transform: `scale(${ring.toFixed(4)})`,
          }}
        />
      )}
      <div
        style={{
          position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", opacity: dot,
          background: "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.62), rgba(236,244,241,0.5) 70%)",
          border: "5px solid rgba(11,92,85,0.62)", boxShadow: "0 10px 26px rgba(10,40,35,0.28), inset 0 0 0 3px rgba(255,255,255,0.7)",
          transform: `scale(${press.toFixed(4)})`,
        }}
      />
    </>
  );
};

/** How far a pushed page has come in (0–1) at film time t: UIKit's push is a critically damped spring, close to this. */
export const pushShift = (t: number, at: number, dur: number) => ease.outQuint(clamp((t - at) / dur));

/** A page pushed in (or popped) the way iOS does it in Arabic: the new page slides in from the left edge while the one
 *  it covers drifts right and dims; `fixed` bands (the status bar, the tab bar: capture px) stay where they are. Both
 *  pages are held frames of the take, so a page still loading never shows. */
export const Push: React.FC<{
  src: string; t: number; at: number; dur?: number; under: number; over: number; w: number; h: number; pop?: boolean; fixed?: [number, number][];
  /** the page pushed in from another take (default: the same one) */
  overSrc?: string;
}> = ({ src, t, at, dur = 0.5, under, over, w, h, pop = false, fixed = [], overSrc }) => {
  const { fps } = useVideoConfig();
  if (t < at || t > at + dur) return null;
  const p = pushShift(t, at, dur);
  const frame = (time: number, style: React.CSSProperties, clip?: [number, number]) => (
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, overflow: "hidden", ...(clip ? { clipPath: `inset(${clip[0]}px 0 ${h - clip[1]}px 0)` } : {}), ...style }}>
      <Freeze frame={0}>
        <OffthreadVideo src={staticFile(time === over && overSrc ? overSrc : src)} trimBefore={Math.round(time * fps)} muted style={{ width: w, height: h, display: "block" }} />
      </Freeze>
    </div>
  );
  // how much of the screen the top page covers: push brings `over` in from the left, pop takes it out to the left
  const front = pop ? 1 - p : p;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, overflow: "hidden", background: "#fff" }}>
      {frame(under, { transform: `translateX(${(front * w * 0.3).toFixed(2)}px)` })}
      <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${(0.1 * front).toFixed(3)})` }} />
      {frame(over, { transform: `translateX(${(-(1 - front) * w).toFixed(2)}px)`, boxShadow: "0 0 40px rgba(0,0,0,0.18)" })}
      {fixed.map(([a, b], i) => (
        <React.Fragment key={i}>{frame(front > 0.5 ? over : under, {}, [a, b])}</React.Fragment>
      ))}
    </div>
  );
};

/** A soft band of the wall at the top of the frame, so the narration's words read over the phone when it rises
 *  under them. */
export const TopVeil: React.FC<{ H: number; band: number; opacity?: number }> = ({ band, opacity = 1 }) => (
  <div
    style={{
      position: "absolute", left: 0, right: 0, top: 0, height: band * 1.45, opacity,
      background: `linear-gradient(180deg, rgba(232,240,235,0.97) 0%, rgba(232,240,235,0.93) ${(100 / 1.45).toFixed(0)}%, rgba(232,240,235,0) 100%)`,
    }}
  />
);

/** The narration's lines, each word as it is spoken, one line at a time in the band at the top. An entry can be a
 *  group of clips (a line cut at its own pauses so the picture gets a beat between its parts): shown as one line. */
/** The narration's words on screen, each appearing as it is spoken. `captions`: the text shown for a part, word for word
 *  in place of the recording's own text (which is the voice's fully vowelled script, or the speech recognition's text
 *  for a sheikh's own words: «متعدد» where he says «متعدٍّ»); used only where its words match the recording's one to one. */
export const Lines: React.FC<{
  tl: Timeline; ids: (string | string[])[]; t: number; top: number; size: number; width: number;
  /** his own words: one id, or the ids of one quote cut in parts (its «» open on the first and close on the last) */
  sheikh?: string | string[]; captions?: Record<string, string>;
  /** how long a part's words stay after its last one is spoken (by its first id; otherwise until the next part) */
  linger?: Record<string, number>;
}> = ({ tl, ids, t, top, size, width, sheikh, captions = {}, linger = {} }) => {
  const { width: W } = useVideoConfig();
  const groups = ids.map((g) => (Array.isArray(g) ? g : [g]).filter((id) => tl.has(id))).filter((g) => g.length);
  return (
    <>
      {groups.map((group, i) => {
        const id = group[0];
        const last = group[group.length - 1];
        const next = groups[i + 1]?.[0];
        const from = tl.S(id) - 0.1;
        const to = Math.min(next ? tl.S(next) - 0.12 : tl.E(last) + 0.6, tl.E(last) + (linger[id] ?? Infinity));
        // kept on the page well after it has faded: removed while still faint, a parallel render tab can keep its last
        // faint paint (a ghost of the line, every 4th frame, seen in feature film 1)
        if (t < from - 0.05 || t > to + 0.7) return null;
        const out = ramp(t, to, 0.28, ease.in);
        const quote = Array.isArray(sheikh) ? sheikh : sheikh ? [sheikh] : [];
        const his = quote.includes(id);
        const opens = his && id === quote[0];
        const closes = his && last === quote[quote.length - 1];
        // his own words in quotation marks, held to the first and last word
        const shown = (g: string) => {
          const spoken = tl.words(g);
          const text = captions[g]?.split(/\s+/).filter(Boolean);
          if (text && text.length !== spoken.length) throw new Error(`caption for ${g}: ${text.length} words, the recording has ${spoken.length}`);
          return text ? spoken.map((w, j) => ({ ...w, word: text[j] })) : spoken;
        };
        const words = group.flatMap(shown).map((w, j, all) => ({ ...w, word: his ? `${j === 0 && opens ? "«" : ""}${w.word}${j === all.length - 1 && closes ? "»" : ""}` : w.word }));
        return (
          <div key={id} style={{ position: "absolute", left: (W - width) / 2, width, top, opacity: 1 - out, transform: `translateY(${-out * 14}px)` }}>
            <SpokenWords
              words={words}
              t={t}
              rtl
              balance
              dur={0.36}
              style={{ fontFamily: DISPLAY, fontSize: size * (his ? 1.02 : 1), lineHeight: 1.38, color: his ? C.ink : C.primary }}
            />
          </div>
        );
      })}
    </>
  );
};

/** The feature's name and the mark over the film's first shot, gone as the narration starts. */
export const Title: React.FC<{ name: string; t: number; until: number; top: number; u: number }> = ({ name, t, until, top, u }) => {
  const { width: W } = useVideoConfig();
  const k = ramp(t, 0.12, 0.7, ease.outQuint);
  const out = ramp(t, until - 0.35, 0.35, ease.in);
  if (t > until + 0.5) return null; // transparent for a while before it leaves the page (see Lines)
  const logoW = 260 * u;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, opacity: soft(k) * (1 - out), transform: `translateY(${(1 - k) * 18 * u - out * 12 * u}px)` }}>
      <div style={{ position: "absolute", left: W / 2 - logoW / 2, top: 0 }}>
        <Logo width={logoW} />
      </div>
      <div dir="rtl" style={{ position: "absolute", left: 0, right: 0, top: logoW * 0.37 + 26 * u, textAlign: "center", fontFamily: DISPLAY, fontSize: 92 * u, color: C.primary }}>
        {name}
      </div>
    </div>
  );
};

/** The main film's last card (logo, tagline, the three stores, faqieh.com), timed from the recorded «فقيه… حمِّله الآن…». */
export const EndCard: React.FC<{ tl: Timeline; t: number; shape: Shape; u: number }> = ({ tl, t, shape, u }) => {
  const { width: W, height: H } = useVideoConfig();
  const from = tl.S("cta") - 0.45;
  if (t < from) return null;
  const L = END[shape];
  const appear = ramp(t, from, 0.5);
  const settle = ramp(t, from, 1.6, ease.outQuint);
  const logoW = L.logo * u;
  const top = H * L.top;
  const rise = `translateY(${((1 - settle) * 30 * u).toFixed(3)}px)`;
  const download = tl.cue("cta", "حمله");
  const account = tl.cue("cta", "حسابك");
  return (
    <AbsoluteFill style={{ opacity: appear }}>
      <div style={{ position: "absolute", left: W / 2 - logoW / 2, top, transform: `${rise} scale(${lerp(0.96, 1, settle)})` }}>
        <Logo width={logoW} />
      </div>
      <div dir="rtl" style={{ position: "absolute", left: 0, right: 0, top: top + logoW * 0.37 + 38 * u, textAlign: "center", fontFamily: DISPLAY, fontSize: 56 * u, color: C.primary, opacity: ramp(t, from + 0.4, 0.5), transform: rise }}>
        ابحث في دروس العلماء ومحاضراتهم
      </div>
      <div dir="rtl" style={{ position: "absolute", left: 0, right: 0, top: top + logoW * 0.37 + 160 * u, display: "flex", flexDirection: L.column ? "column" : "row", alignItems: "center", justifyContent: "center", gap: 28 * u, transform: rise }}>
        {BADGES("ar").map((b, i) => {
          const k = ramp(t, download - 0.15 + i * 0.14, 0.45, ease.outQuint);
          return <Img key={b} src={staticFile(b)} style={{ height: L.badge * u, opacity: soft(k), transform: `translateY(${(1 - k) * 24 * u}px)` }} />;
        })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: L.site * u, textAlign: "center", opacity: ramp(t, account - 0.1, 0.5) }}>
        <span style={{ fontFamily: LATIN, fontWeight: 700, fontSize: 48 * u, color: C.primary, letterSpacing: 0.5 }}>faqieh.com</span>
      </div>
    </AbsoluteFill>
  );
};

export { clean };
