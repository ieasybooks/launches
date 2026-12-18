import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

export const BODY = "'Gilroy', 'Readex', sans-serif";
export const DISPLAY = "'Newsreader', 'Thmanyah', serif";
export const MONO = "'NotoMono', monospace";

const FACES: [string, string, string][] = [
  ["Newsreader", "fonts/Newsreader_400Regular.ttf", "400"],
  ["Readex", "fonts/ReadexPro_400Regular.ttf", "400"],
  ["Readex", "fonts/ReadexPro_500Medium.ttf", "500"],
  ["Readex", "fonts/ReadexPro_600SemiBold.ttf", "600 700"],
  ["NotoMono", "fonts/NotoSansMono.ttf", "400 700"],
  ["Thmanyah", "fonts/Thmanyah.ttf", "400 700"],
  ["Kitab", "fonts/Kitab.ttf", "400"],
  ["KitabLetters", "fonts/KitabLetters.ttf", "400"],
  ["KitabMarks", "fonts/KitabMarks.ttf", "400"],
  ["Gilroy", "fonts/Gilroy-Regular.woff2", "400"],
  ["Gilroy", "fonts/Gilroy-Medium.woff2", "500"],
  ["Gilroy", "fonts/Gilroy-Bold.woff2", "700"],
];

let loaded = false;
export const loadFonts = () => {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  const handle = delayRender("fonts");
  Promise.all(
    FACES.map(async ([family, file, weight]) => {
      const face = new FontFace(family, `url(${staticFile(file)})`, { weight });
      await face.load();
      document.fonts.add(face);
    }),
  )
    .then(() => continueRender(handle))
    .catch((err) => {
      cancelRender(err);
    });
};
