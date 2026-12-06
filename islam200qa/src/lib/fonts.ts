import { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

// Both apps' faces. The 2026 app's are registered under the family names it uses (so recorded screens draw with
// them as they are): IBM Plex Sans Arabic for the interface, Noto Naskh Arabic for answers, Amiri Quran for verses.
// The 2022 app set everything in Amiri, with Material Icons.
export const PLEX = "IBMPlexSansArabic_400Regular";
export const PLEX_MEDIUM = "IBMPlexSansArabic_500Medium";
export const PLEX_SEMI = "IBMPlexSansArabic_600SemiBold";
export const NASKH = "NotoNaskhArabic_400Regular";
export const QURAN = "AmiriQuran_400Regular";
export const AMIRI = "Amiri2022";
export const MATERIAL = "MaterialIcons2022";

const FACES: [string, string, FontFaceDescriptors?][] = [
  [PLEX, "fonts/IBMPlexSansArabic_400Regular.ttf"],
  [PLEX_MEDIUM, "fonts/IBMPlexSansArabic_500Medium.ttf"],
  [PLEX_SEMI, "fonts/IBMPlexSansArabic_600SemiBold.ttf"],
  [NASKH, "fonts/NotoNaskhArabic_400Regular.ttf"],
  [QURAN, "fonts/AmiriQuran_400Regular.ttf"],
  [AMIRI, "fonts/Amiri-Regular.ttf", { weight: "400" }],
  [AMIRI, "fonts/Amiri-Bold.ttf", { weight: "700" }],
  [MATERIAL, "fonts/MaterialIcons-Regular.otf"],
];

let pending: Promise<void> | null = null;
let done = false;
export const fontsLoaded = () => done;
export const loadFonts = (): Promise<void> | null => {
  if (pending || typeof document === "undefined") return pending;
  const handle = delayRender("fonts");
  pending = Promise.all(
    FACES.map(async ([family, file, desc]) => {
      const face = new FontFace(family, `url(${staticFile(file)})`, desc);
      await face.load();
      document.fonts.add(face);
    }),
  )
    .then(() => {
      done = true;
      continueRender(handle);
    })
    .catch((err) => cancelRender(err));
  return pending;
};

/** Loads the faces and re-renders once they are in, holding the frame until then (so layouts that measure text
 *  measure it in the film's own fonts). */
export const useFontsReady = () => {
  const [ready, setReady] = useState(done);
  const [handle] = useState(() => (done ? null : delayRender("fonts ready")));
  useEffect(() => {
    if (ready) {
      if (handle !== null) continueRender(handle);
      return;
    }
    loadFonts()?.then(() => setReady(true));
  }, [ready, handle]);
  return ready;
};
