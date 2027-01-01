import type { Lang } from "../lib/timeline";

/** The film's own words on screen. Arabic follows Musicless's conventions (docs/translations.md in the musicless
 *  repository): the name is «بلا موسيقى», Latin names (Safari, iPhone, iPad, Mac, YouTube) stay Latin, and the
 *  voices are الأصوات. The player's words are the extension's own (extension/_locales: control_on, control_name). */
export const COPY = {
  en: {
    dir: "ltr" as const,
    nowOn: "Now on",
    devices: ["iPhone", "iPad", "Mac"],
    // the value, over the player: "music" shrinks when its notes snap. The first two words land on "most", the
    // rest on "YouTube"; the second row on "voices".
    value: [["Less", "music", "on", "YouTube."], ["The", "voices", "stay."]],
    toggle: [["Want", "the", "original", "sound?"], ["Tap", "the", "note."]],
    local: ["On your device.", "Never uploaded."],
    restore: "Restore original sound",
    remove: "Remove music",
    free: "Free",
    url: "musicless.ieasybooks.com",
  },
  ar: {
    dir: "rtl" as const,
    nowOn: "الآن في",
    devices: ["iPhone", "iPad", "Mac"],
    value: [["موسيقى", "أقل", "في", "YouTube."], ["وتبقي", "الأصوات."]],
    toggle: [["تريد", "الصوت", "الأصلي؟"], ["اضغط", "على", "النوتة."]],
    local: ["على جهازك.", "لا يُرسل إلى أي مكان."],
    restore: "استعادة الصوت الأصلي",
    remove: "إزالة الموسيقى",
    free: "مجانية",
    url: "musicless.ieasybooks.com",
  },
} satisfies Record<Lang, unknown>;
export type Copy = (typeof COPY)[Lang];
