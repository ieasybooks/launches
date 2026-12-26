import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

// Alexandria (OFL) is the website's display face; it carries Arabic, Latin and the Arabic-Indic digits.
export const DISPLAY = "'Alexandria', sans-serif";
// Noto Naskh Arabic UI (OFL) is what arabi.tools sets its texts in.
export const NASKH = "'Naskh', serif";

let loaded = false;
export const loadFonts = () => {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  const handle = delayRender("fonts");
  Promise.all(
    [
      new FontFace("Alexandria", `url(${staticFile("fonts/Alexandria.ttf")})`, { weight: "100 900" }),
      new FontFace("Naskh", `url(${staticFile("fonts/NotoNaskhArabicUI.woff2")})`, { weight: "400 700" }),
    ].map((face) => face.load().then((f) => document.fonts.add(f))),
  )
    .then(() => continueRender(handle))
    .catch((err) => cancelRender(err));
};
