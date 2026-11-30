import { useFilm } from "./context";
import { fastStretches } from "./fast";

// Non-musical sound design: taps, a wooden snap, paper, air. No bells, chimes or tones (scripts/qa_sfx.py checks
// every file for a sustained pitch). The only music in the film is never heard: the hook's music is drawn as notes,
// and the phone's video plays with Musicless already removing it (its own sound, recorded from the phone).
export type Sfx = { t: number; name: string; vol: number; fadeOut?: number; loop?: boolean; file?: string; from?: number; dur?: number; env?: [number, number][] };
export const SFX_LEN: Record<string, number> = {
  click: 0.5, ffwd: 0.7, ffstop: 0.6, snap: 0.6, scatter: 1.2, thud: 0.8, whoosh: 1.2, zip: 0.6, card: 0.5, pop: 0.5, type: 1.2, air: 20,
};
/** The file a sound event plays, relative to public/. */
export const sfxFile = (e: Sfx) => e.file ?? `audio/sfx/${e.name}.wav`;

/** The phone's own sound (the video, with its music removed): about 1 dB under the narration (−23 LUFS) where nobody
 *  speaks, as in the launch film, and well under it while the narrator talks. Gains from each take's loudness
 *  (ffmpeg ebur128 over its playing stretch: English −18.9 LUFS, Arabic −20.8 LUFS). */
const PHONE_LUFS: Record<string, number> = { en: -18.9, ar: -20.8 };
const PHONE_TARGET = -24;
const DUCK = 0.16;

export const useSoundEvents = (): Sfx[] => {
  const { T, W, tl, edit, lang } = useFilm();
  const ev: Sfx[] = [];
  const add = (t: number, name: string, vol: number) => ev.push({ t, name, vol });
  ev.push({ t: 0, name: "air", vol: 0.14, fadeOut: tl.duration, loop: true });

  // the hook: the notes snapping, the player going into a phone, the ad blocked, the screen off, the small window
  add(T.music, "snap", 0.75);
  add(T.music + 0.07, "scatter", 0.42);
  add(T.phone - 0.15, "whoosh", 0.16);
  add(T.ads - 0.55, "pop", 0.16);
  add(T.ads - 0.06, "pop", 0.22);
  add(T.ads + 0.05, "zip", 0.16);
  add(T.screen, "thud", 0.3);
  add(T.screen + 0.3, "card", 0.24);
  add(T.window - 0.05, "whoosh", 0.18);
  add(T.window + 0.25, "card", 0.28);

  // the phone: paper rises; a soft click for each tap on the glass
  add(T.paper + 0.02, "whoosh", 0.22);
  edit.touches.forEach((e) => add(e.at - 0.015, "click", e.kind === "tap" ? 0.34 : 0.14));
  // a sped-up stretch: a reel spinning up as its badge springs in, winding down as it goes
  fastStretches(edit, lang).forEach((f) => {
    add(f.from - 0.12, "ffwd", 0.3);
    add(f.to - 0.3, "ffstop", 0.2);
  });
  // the phone's own sound, where a shot keeps it (always at its own speed), dipped under the narration
  const vol = 10 ** ((PHONE_TARGET - (PHONE_LUFS[lang] ?? -19)) / 20);
  const spoken = tl.order.map((c) => [c.start - 0.12, c.end + 0.1] as [number, number]);
  const gainAt = (t: number) => {
    let g = 1;
    for (const [a, b] of spoken) {
      const down = Math.min(1, Math.max(0, (t - (a - 0.3)) / 0.3));
      const up = Math.min(1, Math.max(0, (t - b) / 0.45));
      g = Math.min(g, 1 - (1 - DUCK) * down * (1 - up));
    }
    return g;
  };
  edit.shots.filter((s) => s.sound).forEach((s) => {
    // consecutive pieces at their own speed that continue each other play as one stretch
    const runs: { from: number; to: number; src0: number }[] = [];
    s.pieces.filter((p) => Math.abs(p.rate - 1) < 1e-3).forEach((p) => {
      const last = runs[runs.length - 1];
      if (last && Math.abs(last.to - p.from) < 1e-3 && Math.abs(last.src0 + (last.to - last.from) - p.src0) < 1e-3) last.to = p.to;
      else runs.push({ from: p.from, to: p.to, src0: p.src0 });
    });
    runs.forEach((r) => {
      const env: [number, number][] = [];
      for (let t = r.from; t <= r.to + 1e-6; t += 0.05) env.push([Math.round(t * 1000) / 1000, Math.round(gainAt(t) * 1000) / 1000]);
      ev.push({ t: r.from, name: "phone", vol, file: `footage/${lang}/${s.take}.wav`, from: r.src0, dur: r.to - r.from, env });
    });
  });
  if (edit.dim) add(edit.dim[0], "thud", 0.22);

  // the end card
  add(W.outro[0] + 0.02, "whoosh", 0.18);
  add(T.ctaMusicless - 0.12, "thud", 0.4);
  add(T.ctaMusicless + 0.25, "snap", 0.34);
  [0, 1, 2].forEach((i) => add(T.ctaSet - 0.2 + i * 0.13, "card", 0.3));
  return ev.sort((a, b) => a.t - b.t);
};
