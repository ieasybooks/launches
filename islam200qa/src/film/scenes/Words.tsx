import React from "react";
import { AMIRI, PLEX_MEDIUM, PLEX_SEMI } from "../../lib/fonts";
import { clamp, ease, lerp, ramp, spr, useStage } from "../../lib/motion";
import { useFilm } from "../context";
import { Mark } from "../parts/Brand";
import { arDigits, Line } from "../parts/Line";
import { ACC, BROWN22, INK, INK2, NIGHT_ACC, NIGHT_INK, NIGHT_INK2 } from "../theme";

// The words above the phone. The 2022 part is set in Amiri, the 2022 app's face; from «واليوم» on, in IBM Plex
// Sans Arabic, the 2026 app's.

const INK22 = "#2a211a";

/** The opening: 2022, the first app, its name, its book, its installs. */
export const Opening: React.FC = () => {
  const { T, L } = useFilm();
  const { t } = useStage();
  if (t > T.post) return null;
  const v = L.v;
  const toName = ramp(t, T.name - 0.45, 0.55, ease.inOut);
  // the 2022 mark is there from the first frame (it is the film's first picture), the year comes on its word
  const settle = ramp(t, 0, 1.6, ease.out);
  const year = spr(t, T.year - 0.08, { damping: 18, stiffness: 140 });
  const firstApp = ramp(t, T.firstApp - 0.05, 0.45);
  const nameIn = ramp(t, T.nameWord - 0.1, 0.5);
  const bookOut = ramp(t, T.book - 0.35, 0.35, ease.inOut);
  const title = ramp(t, T.bookTitle - 0.08, 0.45);
  const author = ramp(t, T.author - 0.08, 0.45);
  const sheikh = ramp(t, T.sheikh - 0.08, 0.45);
  const instOut = ramp(t, T.installs - 0.35, 0.35, ease.inOut);
  // the count runs from the line's start and arrives on «مئة»; «+» comes on «ألف»
  const count = ramp(t, T.installs + 0.15, Math.max(0.6, T.hundred + 0.25 - T.installs - 0.15), ease.inOut);
  const countIn = ramp(t, T.installs - 0.05, 0.45);
  const plus = spr(t, T.thousand - 0.05, { damping: 14, stiffness: 220 });
  const allOut = ramp(t, T.post - 0.75, 0.45, ease.inOut);
  const B = { font: AMIRI, style: { fontWeight: 700 } };
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - allOut }}>
      {toName < 1 && (
        <div style={{ position: "absolute", inset: 0, opacity: 1 - toName, transform: `translateY(${-60 * toName}px)` }}>
          <Mark which="y2022" x={540} y={v(640, 430)} h={lerp(v(400, 340), v(380, 325), settle)} />
          <Line y={v(1010, 775)} k={year} size={v(190, 165)} color={INK22} {...B}>
            {arDigits(2022)}
          </Line>
          <Line y={v(1200, 945)} k={firstApp} size={v(70, 62)} color={BROWN22} {...B}>
            أول تطبيق لنا
          </Line>
        </div>
      )}
      {toName > 0 && (
        <>
          <Line y={v(330, 100)} k={toName} out={bookOut} size={v(54, 48)} color={BROWN22} {...B}>
            {arDigits(2022)}
          </Line>
          <Line y={v(470, 220)} k={nameIn} out={bookOut} size={v(80, 74)} color={INK22} {...B}>
            الإسلام في {arDigits(200)} سؤال وجواب
          </Line>
          <Line y={v(360, 110)} k={title} out={instOut} size={v(84, 76)} color={INK22} {...B}>
            أعلام السنة المنشورة
          </Line>
          <Line y={v(478, 218)} k={author} out={instOut} font={AMIRI} size={v(52, 46)} color={INK22}>
            للشيخ حافظ الحكمي
          </Line>
          <Line y={v(564, 292)} k={sheikh} out={instOut} size={v(52, 46)} color={BROWN22} {...B}>
            بشرح الشيخ إبراهيم رفيق
          </Line>
          <Line y={v(410, 145)} k={countIn} size={v(150, 128)} color={INK22} {...B}>
            <span style={{ display: "inline-block", color: BROWN22, opacity: clamp(plus * 1.4), transform: `scale(${0.6 + 0.4 * plus})`, marginInlineEnd: "0.02em" }}>+</span>
            {arDigits(Math.round(100 * count))} ألف
          </Line>
          <Line y={v(580, 285)} k={ramp(t, T.installs + 0.3, 0.45)} size={v(52, 46)} color={BROWN22} {...B}>
            تنزيل
          </Line>
        </>
      )}
    </div>
  );
};

/** From «واليوم» to the end of the tour: one or two short lines above the phone, then the tour's four verbs. */
export const Heads: React.FC = () => {
  const { T, L } = useFilm();
  const { t } = useStage();
  if (t < T.back || t > T.free) return null;
  // one line on y1; two on y2a and y2b
  const y1 = L.v(370, 180);
  const y2a = L.v(330, 135);
  const y2b = L.v(425, 230);
  const night = ramp(t, T.nightWord - 0.3, 1.0, ease.inOut);
  const ink = `color-mix(in srgb, ${NIGHT_INK} ${night * 100}%, ${INK})`;
  const ink2 = `color-mix(in srgb, ${NIGHT_INK2} ${night * 100}%, ${INK2})`;
  const H = { font: PLEX_SEMI, size: 62, color: ink };
  const k = (at: number) => ramp(t, at - 0.08, 0.45);
  const out = (at: number) => ramp(t, at, 0.35, ease.inOut);
  // the tour's verbs: dim until named, then lit, then in ink
  const verbs: [string, number][] = [["نزّل", T.download], ["احفظ", T.save], ["ابحث", T.search], ["أكمل", T.resume]];
  const tourIn = ramp(t, T.tour - 0.3, 0.45);
  const tourOut = ramp(t, T.free - 0.75, 0.4, ease.inOut);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Line y={y1} k={spr(t, T.today + 0.1, { damping: 18, stiffness: 140 })} out={out(T.same - 0.3)} font={PLEX_SEMI} size={L.v(150, 130)} color={ink}>
        {arDigits(2026)}
      </Line>
      <Line y={y2a} k={k(T.question)} out={out(T.changed + 0.1)} {...H}>السؤال نفسه،</Line>
      <Line y={y2b} k={k(T.answer)} out={out(T.changed + 0.1)} {...H}>والجواب نفسه.</Line>
      <Line y={y2a} k={k(T.video + 0.1)} out={out(T.play - 0.2)} {...H}>الشرح في أعلى الصفحة</Line>
      <Line y={y2b} k={k(T.watch)} out={out(T.play - 0.2)} {...H} color={ACC}>
        تشاهده أو تسمعه
      </Line>
      <Line y={y1} k={k(T.play + 0.1)} out={out(T.text - 0.3)} font={PLEX_MEDIUM} size={46} color={ink2}>
        بصوت الشيخ إبراهيم رفيق
      </Line>
      <Line y={y1} k={k(T.text)} out={out(T.night - 0.25)} {...H}>صفحة واحدة، بخط أوضح</Line>
      <Line y={y1} k={k(T.nightWord + 0.2)} out={out(T.tour - 0.4)} {...H}>ألوان تريح العين</Line>
      {tourIn > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: y1 - 50, height: 100, display: "flex", direction: "rtl", justifyContent: "center", alignItems: "center", gap: 54, opacity: tourIn * (1 - tourOut), transform: `translateY(${(1 - tourIn) * 20}px)` }}>
          {verbs.map(([w, at]) => {
            const on = ramp(t, at - 0.06, 0.25, ease.out);
            const pop = spr(t, at - 0.06, { damping: 12, stiffness: 260 });
            return (
              <div key={w} style={{ fontFamily: PLEX_SEMI, fontSize: 68, color: on > 0 ? `color-mix(in srgb, ${NIGHT_ACC} ${on * 100}%, rgba(240,233,223,0.28))` : "rgba(240,233,223,0.28)", transform: `scale(${1 + 0.08 * Math.sin(clamp(pop) * Math.PI)})` }}>
                {w}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
