import type { Lang, Timeline } from "../lib/timeline";

/** Every word that moves something on screen, per language: [clip, needle]. */
const CUES: Record<Lang, Record<string, [string, string]>> = {
  en: {
    safari: ["hook1", "Safari"], iphone: ["hook1", "iPhone"], ipad: ["hook1", "iPad"], mac: ["hook1", "Mac"],
    most: ["hook2", "most"], music: ["hook2", "music"], youtube: ["hook2", "YouTube"], voices: ["hook2", "voices"],
    original: ["toggle", "original"], tap: ["toggle", "tap"],
    device: ["local", "device"], never: ["local", "never"],
    free: ["cta", "free"], get: ["cta", "Get"],
  },
  ar: {
    safari: ["hook1", "سفاري"], iphone: ["hook1", "آيفون"], ipad: ["hook1", "آيباد"], mac: ["hook1", "ماك"],
    most: ["hook2", "معظم"], music: ["hook2", "موسيقى"], youtube: ["hook2", "يوتيوب"], voices: ["hook2", "الأصوات"],
    original: ["toggle", "الأصلي"], tap: ["toggle", "اضغط"],
    device: ["local", "جهازك"], never: ["local", "يرسل"],
    free: ["cta", "مجانية"], get: ["cta", "احصل"],
  },
};

export const makeTimes = (tl: Timeline) => {
  const c = (k: string) => tl.cue(...CUES[tl.lang][k]);
  const T = {
    safari: c("safari"),
    devices: [c("iphone"), c("ipad"), c("mac")],
    // the iPad's player comes forward as the second line starts
    forward: tl.S("hook2") - 0.3,
    most: c("most"),
    // the player's note is tapped and every note snaps on "music"
    music: c("music"),
    youtube: c("youtube"),
    voices: c("voices"),
    // paper rises with the player on it
    paper: tl.S("toggle") - 0.85,
    original: c("original"),
    tap: c("tap"),
    // after the line, the note is tapped again: the music goes once more
    retap: tl.E("toggle") + 0.15,
    // the devices, and what happens on them
    devicesIn: tl.S("local") - 0.25,
    device: c("device"),
    never: c("never"),
    outro: tl.S("cta") - 0.55,
    free: c("free"),
    get: c("get"),
  };
  // scene windows: [start, end]
  const W = {
    hook: [0, T.paper + 0.7],
    toggle: [T.paper, T.devicesIn + 0.6],
    local: [T.devicesIn, T.outro + 0.6],
    outro: [T.outro, tl.duration],
  } as Record<string, [number, number]>;
  return { T, W };
};
export type Times = ReturnType<typeof makeTimes>;
