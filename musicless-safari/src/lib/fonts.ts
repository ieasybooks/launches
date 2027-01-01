import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

// Alexandria (OFL, Latin and Arabic) is the film's voice in both languages: the extension and the website already use
// it for their Arabic headings, and its letters match the Arabic logo. The player's own words (its tooltip) use
// Roboto and Noto Sans Arabic, as YouTube's player does (both OFL).
export const DISPLAY = "'Alexandria', sans-serif";
export const UI = "'Roboto', 'Noto Sans Arabic', sans-serif";
export const UI_AR = "'Noto Sans Arabic', 'Roboto', sans-serif";

const FACES: [string, string, FontFaceDescriptors][] = [
  ["Alexandria", "fonts/Alexandria.ttf", { weight: "100 900" }],
  ["Roboto", "fonts/Roboto.ttf", { weight: "100 900" }],
  ["Noto Sans Arabic", "fonts/NotoSansArabic.ttf", { weight: "100 900" }],
];

let loaded = false;
export const loadFonts = () => {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  const handle = delayRender("fonts");
  Promise.all(
    FACES.map(async ([family, file, desc]) => {
      const face = new FontFace(family, `url(${staticFile(file)})`, desc);
      await face.load();
      document.fonts.add(face);
    }),
  )
    .then(() => continueRender(handle))
    .catch((err) => cancelRender(err));
};
