import genericVo from "../data/vo-mashayikh-ar.json";
import type { VoClip } from "../lib/timeline";
import { PERSONAL } from "./personal.gen";

// Every مشايخ film is one lesson the whole way. The generic film (addressed to «أصحاب الفضيلة») follows سعد الخثلان's
// lesson; each personal film (one per speaker, src/data/personal/<id>.json, built by scripts/personal/) follows one of
// that speaker's own lessons. Its name is spoken, its portrait and its numbers open it, and its page closes it. A
// spec holds everything that differs between them.

export type Rect = { x: number; y: number; w: number; h: number };

export type LessonSpec = {
  id: number;
  /** As the voice card under the player names it. */
  title: string;
  speaker: string;
  duration: number;
  durationLabel: string;
  /** The film's copy of the YouTube video (no audio): its file under public/ and the lesson time it starts at. */
  video: { file: string; from: number };
  /** The site's hosted audio (and so the transcript's times) runs this far behind the YouTube video. */
  videoLead: number;
  /** His voice in the film starts here (hosted-audio time). */
  voiceFrom: number;
  /** The transcript line the search lands on, and its label in the results. */
  hitLine: number;
  hitLabel: string;
  /** The line found by the panel's search, where the note and the bookmark go. */
  noteLine: number;
};

export type SpeakerSpec = {
  id: number;
  name: string;
  /** His portrait, under public/. */
  image: string;
  /** His numbers as the opening shows them, and the words of the numbers line they land on. */
  numbers: { value: string; label: string; cue: string }[];
};

export type MSpec = {
  /** Composition id: Mashayikh-<key>-9x16. */
  key: string;
  /** The audio's directory: public/audio/vo/<film>/ar and public/audio/inserts/<film>. */
  film: string;
  vo: Record<string, VoClip>;
  /** The live pages' ids start with this (capture/pages.mjs). */
  prefix: string;
  speaker: SpeakerSpec | null;
  lesson: LessonSpec;
  /** The question typed into the search; the word typed into the transcript's search; the note written. */
  query: string;
  find: string;
  note: string;
  /** The lifted result's width (RoomSpec.liftWidth). */
  liftWidth: number;
  /** The phone captures (public/). */
  shots: { ios: string; media: string; playing: string; lock: string; clip: string; share: string };
};

export const GENERIC: MSpec = {
  key: "ar",
  film: "mashayikh",
  vo: genericVo as Record<string, VoClip>,
  prefix: "m-",
  speaker: null,
  lesson: {
    id: 352762,
    title: "(147) التعليق على كتاب لطائف الفوائد",
    speaker: "سعد الخثلان",
    duration: 1401,
    durationLabel: "23:21",
    video: { file: "video/lesson-352762-140.mp4", from: 140 },
    videoLead: 0.036,
    voiceFrom: 239.6, // «قد سئل الإمام أحمد»
    hitLine: 237.2,
    hitLabel: "3:57",
    noteLine: 147.15, // «من يرد الله به خيرًا يفقهه في الدين»
  },
  query: "كيف يكون الإخلاص في طلب العلم",
  find: "يفقهه",
  note: "من علامات إرادة الله بالعبد الخير: أن يوفّقه للفقه في الدين.",
  liftWidth: 640,
  shots: {
    ios: "capture/ios-media-film-m.png",
    media: "capture/android-m-media.png",
    playing: "capture/android-m-playing.png",
    lock: "capture/android-m-lock.png",
    clip: "capture/android-m-clip.png",
    share: "capture/android-m-share.png",
  },
};

/** A personal film's spec, from its data file (src/data/personal/<id>.json) and its narration. */
type PersonalData = Omit<MSpec, "key" | "film" | "vo" | "prefix" | "shots"> & { speaker: SpeakerSpec };
const personal = (data: PersonalData, vo: Record<string, VoClip>): MSpec => {
  const id = data.speaker.id;
  // capture/android/run.sh (FAQIEH_M=m<id>,…) and capture/ios (FAQIEH_M_TAG=m<id>, patch_comments.py … -m<id>)
  const android = (name: string) => `capture/android-m${id}-${name}.png`;
  return {
    ...data,
    key: String(id),
    film: `mashayikh-${id}`,
    vo,
    prefix: `m${id}-`,
    shots: { ios: `capture/ios-media-film-m${id}.png`, media: android("media"), playing: android("playing"), lock: android("lock"), clip: android("clip"), share: android("share") },
  };
};

export const SPECS: MSpec[] = [GENERIC, ...PERSONAL.map(({ data, vo }) => personal(data as PersonalData, vo as Record<string, VoClip>))];
export const specOf = (key: string): MSpec => SPECS.find((s) => s.key === key) ?? GENERIC;
