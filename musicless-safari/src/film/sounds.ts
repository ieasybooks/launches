import { useFilm } from "./context";
import { typingOf } from "./scenes/Outro";

// Non-musical sound design, from the Musicless films' own effects (audio/sfx_raw, ElevenLabs Sound Effects): taps, a
// wooden snap, scattering pieces, paper, air, keystrokes. No bells, chimes or tones (scripts/qa_sfx.py checks every
// file for a sustained pitch), and no music of any kind: the music is only ever shown, as notes.
export type Sfx = { t: number; name: string; vol: number; fadeOut?: number; loop?: boolean };
export const SFX_LEN: Record<string, number> = {
  click: 0.5, snap: 0.6, scatter: 1.2, thud: 0.8, whoosh: 1.2, zip: 0.6, card: 0.5, pop: 0.5, type: 1.2, air: 30,
  "key-0": 0.1, "key-1": 0.1, "key-2": 0.1, "key-3": 0.1,
};
/** The file a sound event plays, relative to public/. */
export const sfxFile = (e: Sfx) => `audio/sfx/${e.name}.wav`;

export const useSoundEvents = (): Sfx[] => {
  const { T, W, tl, copy } = useFilm();
  const ev: Sfx[] = [];
  const add = (t: number, name: string, vol: number) => ev.push({ t, name, vol });
  // a tap on the glass: the click, softer than a mouse's
  const tap = (t: number) => add(t - 0.015, "click", 0.4);
  const keys = (at: number, step: number, text: string, vol: number) =>
    Array.from(text).forEach((ch, i) => add(at + (i + 1) * step - 0.012, `key-${ch === " " ? 3 : i % 3}`, ch === "." ? vol * 0.7 : vol * (0.85 + (0.15 * ((i * 7) % 3)) / 2)));
  ev.push({ t: 0, name: "air", vol: 0.16, fadeOut: tl.duration, loop: true });

  // the opening: the notes already streaming, "Safari", the devices named one by one
  [0.06, 0.2, 0.34].forEach((x, i) => add(x, "pop", 0.07 + 0.02 * i));
  add(T.safari - 0.05, "thud", 0.3);
  T.devices.forEach((x) => add(x - 0.09, "card", 0.34));
  // the iPad's player comes forward; its note is tapped on "music" and every note snaps
  add(T.forward, "whoosh", 0.2);
  tap(T.music - 0.12);
  add(T.music, "snap", 0.8);
  add(T.music + 0.07, "scatter", 0.45);
  add(T.voices - 0.08, "pop", 0.1);

  // paper rises; the note is tapped off (the music's notes come back), then on again
  add(T.paper + 0.02, "whoosh", 0.22);
  add(T.original - 0.05, "pop", 0.1);
  tap(T.tap + 0.06);
  [0, 1, 2].forEach((i) => add(T.tap + 0.18 + i * 0.12, "pop", 0.06 + 0.015 * i));
  tap(T.retap);
  add(T.retap + 0.05, "snap", 0.5);
  add(T.retap + 0.12, "scatter", 0.3);

  // on your device, never uploaded
  add(W.local[0] + 0.02, "whoosh", 0.18);
  [0, 1, 2].forEach((i) => add(W.local[0] + 0.05 + i * 0.07, "card", 0.2));
  [0, 1, 2].forEach((i) => add(T.device - 0.12 + i * 0.08, "pop", 0.11));
  add(T.never + 0.02, "zip", 0.16);

  // the end card
  add(W.outro[0] + 0.02, "whoosh", 0.18);
  add(W.outro[0] + 0.25, "thud", 0.4);
  add(W.outro[0] + 0.52, "snap", 0.34);
  [0, 1, 2].forEach((i) => add(W.outro[0] + 0.8 + i * 0.1, "card", 0.22));
  add(T.free - 0.12, "pop", 0.16);
  const typing = typingOf(T, copy.url);
  keys(typing.at, typing.step, copy.url, 0.2);
  return ev.sort((a, b) => a.t - b.t);
};
