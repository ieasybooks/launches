import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

// Faqieh's own fonts (faqieh-web-app app/assets/fonts): Thmanyah Serif Display for display type, Noto Naskh Arabic
// UI for interface text, Kitab for transcript text (as on the media page) and Gilroy for Latin and numbers.
export const DISPLAY = "'Thmanyah Serif Display', 'Noto Naskh Arabic UI', serif";
export const UI = "'Noto Naskh Arabic UI', 'Gilroy', sans-serif";
export const LATIN = "'Gilroy', 'Noto Naskh Arabic UI', sans-serif";
export const KITAB = "'Kitab', 'Noto Naskh Arabic UI', serif";
/** Stand-ins for macOS's system fonts (SF Pro, SF Arabic) where the films draw a piece of the Mac's own interface. */
export const MAC = "'Inter', 'Noto Sans Arabic', sans-serif";

const FACES: [string, string, string][] = [
  ["Thmanyah Serif Display", "fonts/ThmanyahSerifDisplay-Medium.woff2", "500"],
  ["Noto Naskh Arabic UI", "fonts/NotoNaskhArabicUI.woff2", "400 700"],
  ["Kitab", "fonts/Kitab-Regular.woff2", "400"],
  ["Gilroy", "fonts/Gilroy-Regular.woff2", "400"],
  ["Gilroy", "fonts/Gilroy-Medium.woff2", "500"],
  ["Gilroy", "fonts/Gilroy-Bold.woff2", "700"],
  ["Inter", "fonts/Inter-Regular.woff2", "400"],
  ["Noto Sans Arabic", "fonts/NotoSansArabic-Regular.woff2", "400"],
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
    .catch((err) => cancelRender(err));
};
