// The tutorial's narration, v3 (data/tut3/make_scripts.py → one take per chapter for the new lines, the kept v2 lines
// copied in: scripts/tut/assemble_vo.py), merged here; each clip keeps its chapter, for its sound file
// (public/audio/vo/tut3-<ch>/<lang>/<id>.wav) and the film's chapter list.
import type { Lang, VoClip } from "../lib/timeline";
import c00ar from "../data/vo-tut3-c00-ar.json";
import c00en from "../data/vo-tut3-c00-en.json";
import c01ar from "../data/vo-tut3-c01-ar.json";
import c01en from "../data/vo-tut3-c01-en.json";
import c02ar from "../data/vo-tut3-c02-ar.json";
import c02en from "../data/vo-tut3-c02-en.json";
import c03ar from "../data/vo-tut3-c03-ar.json";
import c03en from "../data/vo-tut3-c03-en.json";
import c04ar from "../data/vo-tut3-c04-ar.json";
import c04en from "../data/vo-tut3-c04-en.json";
import c05ar from "../data/vo-tut3-c05-ar.json";
import c05en from "../data/vo-tut3-c05-en.json";
import c06ar from "../data/vo-tut3-c06-ar.json";
import c06en from "../data/vo-tut3-c06-en.json";
import c07ar from "../data/vo-tut3-c07-ar.json";
import c07en from "../data/vo-tut3-c07-en.json";
import c08ar from "../data/vo-tut3-c08-ar.json";
import c08en from "../data/vo-tut3-c08-en.json";
import c09ar from "../data/vo-tut3-c09-ar.json";
import c09en from "../data/vo-tut3-c09-en.json";
import c10ar from "../data/vo-tut3-c10-ar.json";
import c10en from "../data/vo-tut3-c10-en.json";
import c11ar from "../data/vo-tut3-c11-ar.json";
import c11en from "../data/vo-tut3-c11-en.json";

const CH: Record<Lang, [string, Record<string, VoClip>][]> = {
  ar: [["c00", c00ar as Record<string, VoClip>], ["c01", c01ar as Record<string, VoClip>], ["c02", c02ar as Record<string, VoClip>], ["c03", c03ar as Record<string, VoClip>], ["c04", c04ar as Record<string, VoClip>], ["c05", c05ar as Record<string, VoClip>], ["c06", c06ar as Record<string, VoClip>], ["c07", c07ar as Record<string, VoClip>], ["c08", c08ar as Record<string, VoClip>], ["c09", c09ar as Record<string, VoClip>], ["c10", c10ar as Record<string, VoClip>], ["c11", c11ar as Record<string, VoClip>]],
  en: [["c00", c00en as Record<string, VoClip>], ["c01", c01en as Record<string, VoClip>], ["c02", c02en as Record<string, VoClip>], ["c03", c03en as Record<string, VoClip>], ["c04", c04en as Record<string, VoClip>], ["c05", c05en as Record<string, VoClip>], ["c06", c06en as Record<string, VoClip>], ["c07", c07en as Record<string, VoClip>], ["c08", c08en as Record<string, VoClip>], ["c09", c09en as Record<string, VoClip>], ["c10", c10en as Record<string, VoClip>], ["c11", c11en as Record<string, VoClip>]],
};

export const VO: Record<Lang, Record<string, VoClip>> = { ar: {}, en: {} };
export const CHAPTER_OF: Record<string, string> = {};
for (const lang of ["ar", "en"] as Lang[]) {
  for (const [ch, clips] of CH[lang]) {
    for (const [id, clip] of Object.entries(clips)) {
      VO[lang][id] = clip;
      CHAPTER_OF[id] = ch;
    }
  }
}
export const soundFile = (lang: Lang, id: string) => `audio/vo/tut3-${CHAPTER_OF[id]}/${lang}/${id}.wav`;
