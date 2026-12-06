import React, { useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, Img, staticFile } from "remotion";
import { PLEX, PLEX_SEMI } from "../../lib/fonts";
import { ease, lerp, ramp, useStage } from "../../lib/motion";
import { useFilm } from "../context";

// The post that announced the app on the Telegram channel (t.me/ieasybooks/11, 7 January 2023), its words as
// written: the card rises with the post's picture (the 2022 logo), scrolls to «…ولكن هناك مجال للتحسين دائما!»,
// which lights as it's quoted, and then, without a word, to the first thing it asked of its readers: «تحسين
// تصميم التطبيق وإرسال النسخة المحسنة لنا».

const W = 860;
const X = (1080 - W) / 2;
const PAD = 34;
const BLUE = "#2f7fc1";
const TEXT: React.CSSProperties = { fontFamily: PLEX, fontSize: 32, lineHeight: 1.62, color: "#17212b", direction: "rtl", textAlign: "right" };

const Mark: React.FC<{ k: number; children: React.ReactNode }> = ({ k, children }) => (
  <span style={{ background: `rgba(213,172,117,${0.62 * k})`, boxShadow: `0 0 0 4px rgba(213,172,117,${0.62 * k})`, borderRadius: 4, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{children}</span>
);

export const Post: React.FC = () => {
  const { T } = useFilm();
  const { t } = useStage();
  const a = T.post - 0.75;
  const b = T.step + 0.7;
  if (t < a || t > b) return null;
  return <Card t={t} />;
};

const Card: React.FC<{ t: number }> = ({ t }) => {
  const { T, L } = useFilm();
  const key = useRef<HTMLSpanElement>(null);
  const ask = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ key: number; ask: number } | null>(null);
  const [handle] = useState(() => delayRender("post layout"));
  useLayoutEffect(() => {
    if (at || !key.current || !ask.current) return;
    const mid = (el: HTMLElement) => {
      let y = el.offsetHeight / 2;
      for (let e: HTMLElement | null = el; e && e.dataset.card === undefined; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
      return y;
    };
    setAt({ key: mid(key.current), ask: mid(ask.current) });
    continueRender(handle);
  }, [at, handle]);

  // the card's top on the frame: it rises showing its picture, then scrolls to the two lines (their middle a little
  // above the frame's middle), then steps back for what came after
  const rise = ramp(t, T.post - 0.45, 1.0, ease.out);
  const scroll = ramp(t, T.post + 0.55, Math.max(0.8, T.always - 0.1 - (T.post + 0.55)), ease.inOut);
  const centre = L.cy - L.v(60, 40);
  const shown = L.v(300, 90); // the top once risen: the channel and the whole picture in view
  const target = at ? centre - (at.key + at.ask) / 2 : shown;
  const top = lerp(lerp(L.H + 40, shown, rise), target, scroll);
  const lit = ramp(t, T.always - 0.05, 0.4, ease.out);
  const asked = ramp(t, T.postEnd + 0.4, 0.4, ease.out);
  const leave = ramp(t, T.step - 0.15, 0.7, ease.inOut);
  return (
    <div
      data-card=""
      style={{
        position: "absolute", left: X, top, width: W, borderRadius: 26, background: "#fff", overflow: "hidden",
        boxShadow: "0 40px 90px -40px rgba(26,32,54,.45), 0 10px 30px -12px rgba(26,32,54,.25)",
        opacity: 1 - leave, transform: `scale(${1 - 0.12 * leave})`, transformOrigin: `50% ${centre - top}px`,
      }}
    >
      {/* the channel */}
      <div style={{ display: "flex", direction: "rtl", alignItems: "center", gap: 20, padding: `24px ${PAD}px` }}>
        <Img src={staticFile("old/tg-avatar.jpg")} style={{ width: 76, height: 76, borderRadius: 38 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div style={{ fontFamily: PLEX_SEMI, fontSize: 32, color: BLUE, direction: "rtl" }}>الكتب المُيسّرة</div>
          <div style={{ fontFamily: PLEX, fontSize: 26, color: "#8a96a3", direction: "rtl" }}>٧ يناير ٢٠٢٣</div>
        </div>
      </div>
      <Img src={staticFile("old/tg-photo.jpg")} style={{ display: "block", width: W, height: W }} />
      <div style={{ ...TEXT, padding: `26px ${PAD}px 40px` }}>
        <div>مشروع تطبيق وموقع "الإسلام في ٢٠٠ سؤال وجواب"</div>
        <div style={{ marginTop: 52 }}>
          يسعى تطبيق "الإسلام في ٢٠٠ سؤال وجواب" إلى تقريب العقيدة الصحيحة إلى أفهام المسلمين من خلال توفير محتوى كتاب "أعلام السنة المنشورة لاعتقاد الطائفة الناجية المنصورة" للشيخ "حافظ بن أحمد الحكمي" بشرح الشيخ "إبراهيم رفيق" بطريقة حديثة، سهلة وممتعة وفي متناول الجميع بتضمينه لشرح الكتاب المرئي والمسموع ليتمكن المسلم من قراءة المحتوى ومتابعة الشرح في آنٍ واحد.
        </div>
        <div style={{ marginTop: 52 }}>
          شارفنا على الإنتهاء من هذا المشروع ولكن{" "}
          <span ref={key}>
            <Mark k={lit}>هناك مجال للتحسين دائما!</Mark>
          </span>
        </div>
        <div style={{ marginTop: 52 }}>يمكنك دعمنا من خلال:</div>
        <div ref={ask}>
          - <Mark k={asked}>تحسين تصميم التطبيق وإرسال النسخة المحسنة لنا</Mark>
        </div>
        <div>- تحسين جودة الشيفرة البرمجية للمشروع وإضافة مميزات جديدة للتطبيق</div>
        <div>- مراجعة المحتوى ومراسلتنا بأية أخطاء أو تحسينات يمكن العمل عليها</div>
        <div>- نشر التطبيق والموقع للناس</div>
      </div>
    </div>
  );
};
