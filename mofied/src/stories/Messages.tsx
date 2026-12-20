import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { LATIN, UI } from "../lib/fonts";
import { clamp, ease, ramp, spr, useStage } from "../lib/motion";
import { Mark } from "../film/parts/Brand";
import { dir, ink, Touch, type SceneProps } from "./common";
import script from "../../data/story-edit.json";
import { media } from "../film/parts/app";

const { actions, cues } = script.father;
const link = "mofied.com/?start=" + media("2047").id;
const family = (ar: boolean) => (ar ? UI : LATIN);
const thread = {
  ar: {
    dad: "أبي",
    son: "عبد الله",
    shared: "مشاركة المادة",
    today: "اليوم",
    title: "كلمة تغرسها اليوم قد تُنقذه بعد سنوات",
    message: "رسالة",
    contacts: ["أبي", "أخي", "أحمد", "يوسف"],
    actions: ["نسخ الرابط", "المزيد"],
  },
  en: {
    dad: "Dad",
    son: "Abdullah",
    shared: "Share media",
    today: "Today",
    title: "A lesson you teach today may save him years later",
    message: "Message",
    contacts: ["Dad", "Omar", "Ahmad", "Yusuf"],
    actions: ["Copy link", "More"],
  },
};

function Avatar({ letter, i = 0 }: { letter: string; i?: number }) {
  const tones = [
    ["#a56f3b", "#604023"],
    ["#718986", "#364f51"],
    ["#98939e", "#59525b"],
    ["#8a8774", "#534c39"],
  ];
  return (
    <div
      style={{
        width: 54,
        height: 54,
        borderRadius: "50%",
        display: "grid",
        placeItems: "center",
        background: `linear-gradient(145deg,${tones[i][0]},${tones[i][1]})`,
        color: "white",
        fontSize: 27,
        fontWeight: 600,
        lineHeight: 1,
        flexShrink: 0,
      }}
    >
      {letter}
    </div>
  );
}

export function LinkPreview({ lang, dark = false }: { lang: "ar" | "en"; dark?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        direction: dir(lang),
        padding: 10,
        background: dark ? "#393937" : "#fff",
        color: dark ? "#fff" : ink,
        borderRadius: 17,
        boxShadow: "0 2px 9px #4936100d",
        border: `1px solid ${dark ? "#fff2" : "#392c1712"}`,
      }}
    >
      <Img
        src={staticFile("stories/link.jpg")}
        style={{ width: 66, height: 70, objectFit: "cover", borderRadius: 11, flexShrink: 0 }}
      />
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontWeight: lang === "ar" ? 600 : 700,
            fontSize: lang === "ar" ? 16.5 : 15.5,
            lineHeight: lang === "ar" ? 1.36 : 1.15,
            textWrap: "pretty",
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: 2,
            overflow: "hidden",
          }}
        >
          {thread[lang].title}
        </div>
        <div
          style={{
            display: "flex",
            gap: 4,
            alignItems: "center",
            fontFamily: LATIN,
            fontSize: 12.5,
            marginTop: 6,
            fontWeight: 500,
            color: dark ? "#e9c296" : "#785227",
          }}
        >
          <Mark size={13} color="currentColor" />
          <span dir="ltr">{link}</span>
        </div>
      </div>
    </div>
  );
}

// A generic operating-system sheet. No contacts or messages are stored in Mofied.
export function ShareSheet({ lang }: SceneProps) {
  const { t } = useStage();
  const ar = lang === "ar";
  const ui = thread[lang];
  const k = ramp(t, actions.share + 0.05, 0.54, ease.outQuint);
  const select = ramp(t, actions.contact - 0.1, 0.25);
  return (
    <AbsoluteFill style={{ zIndex: 8, fontFamily: family(ar), color: ink, background: `rgba(0,0,0,${k * 0.41})` }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 472,
          borderRadius: "29px 29px 0 0",
          padding: "10px 22px 0",
          background: "#f5f4f0",
          transform: `translateY(${(1 - k) * 100}%)`,
          direction: dir(lang),
        }}
      >
        <div style={{ width: 40, height: 5, borderRadius: 6, background: "#c2beb7", margin: "0 auto" }} />
        <div
          style={{
            fontSize: ar ? 21 : 18,
            textAlign: "center",
            fontWeight: 600,
            margin: "11px 0 13px",
            lineHeight: "32px",
          }}
        >
          {ui.shared}
        </div>
        <LinkPreview lang={lang} />
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 18 }}>
          {ui.contacts.map((contact, i) => (
            <div
              key={contact}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
                width: 76,
                opacity: i === 0 ? 1 : 1 - 0.63 * select,
                transform: i === 0 ? `scale(${1 - 0.09 * Math.sin(Math.PI * select)})` : "none",
              }}
            >
              <Avatar letter={contact[0]} i={i} />
              <div style={{ fontSize: ar ? 20 : 17, fontWeight: 600 }}>{contact}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 20, padding: "0 17px", background: "white", borderRadius: 15 }}>
          {ui.actions.map((action, i) => (
            <div
              key={action}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                height: 54,
                fontSize: ar ? 19 : 16,
                borderTop: i ? "1px solid #edeae5" : undefined,
              }}
            >
              {action}
              {i ? (
                <span style={{ letterSpacing: 1 }}>•••</span>
              ) : (
                <svg width={19} height={21} viewBox="0 0 20 22" fill="none" stroke="currentColor" strokeWidth={1.5}>
                  <rect x={6} y={6} width={12} height={14} rx={3} />
                  <path d="M3 15H2V5a3 3 0 0 1 3-3h9v1" />
                </svg>
              )}
            </div>
          ))}
        </div>
      </div>
      <Touch x={ar ? 333 : 60} y={589} at={actions.contact} />
    </AbsoluteFill>
  );
}

// Hold each complete thought for the duration of its reading. The text never reflows mid-sentence.
function Message({ lang, index, incoming }: { lang: "ar" | "en"; index: 4 | 5; incoming: boolean }) {
  const { t } = useStage();
  const ar = lang === "ar";
  const cue = cues[index];
  const at = incoming ? actions.swap + (index === 4 ? 0.7 : 1.0) : cue.start - 0.05;
  if (t < at) return null;
  const side = incoming === ar ? "right" : "left";
  const k = spr(t, at, { damping: 22, stiffness: 200 });
  const payoff = index === 5;
  const bg = incoming ? "#393937" : payoff ? "#244938" : "#405448";
  return (
    <div style={{ display: "flex", justifyContent: side === "left" ? "flex-start" : "flex-end", direction: "ltr" }}>
      <div
        style={{
          maxWidth: 312,
          padding: "11px 15px",
          borderRadius: side === "left" ? "21px 21px 21px 5px" : "21px 21px 5px 21px",
          background: bg,
          boxShadow: "0 3px 12px #3126100d",
          textAlign: ar ? "right" : "left",
          textWrap: payoff ? "balance" : "pretty",
          opacity: clamp(k * 1.8),
          transformOrigin: side + " bottom",
          transform: `translateY(${(1 - k) * 12}px) scale(${0.96 + 0.04 * k})`,
          fontSize: ar ? (payoff ? 29 : 26) : payoff ? 23.5 : 21.5,
          fontWeight: ar ? 600 : payoff ? 700 : 500,
          lineHeight: ar ? 1.48 : 1.29,
          direction: dir(lang),
          color: "white",
        }}
      >
        {cue[lang]}
      </div>
    </div>
  );
}

export function Conversation({ lang, incoming = false }: SceneProps & { incoming?: boolean }) {
  const { t } = useStage();
  const ar = lang === "ar";
  const ui = thread[lang];
  const who = incoming ? ui.son : ui.dad;
  const enter = ramp(t, incoming ? actions.swap + 0.42 : actions.chat + 0.26, 0.36);
  const touching = incoming ? ramp(t, actions.link - 0.08, 0.23) : 0;
  return (
    <AbsoluteFill
      style={{
        fontFamily: family(ar),
        background: incoming ? "#161615" : "#f4f1ea",
        color: incoming ? "#fbfaf6" : ink,
        direction: dir(lang),
      }}
    >
      <div
        style={{
          marginTop: 58,
          height: 79,
          padding: "0 21px",
          display: "flex",
          alignItems: "center",
          gap: 14,
          borderBottom: "1px solid #9c948d33",
          background: incoming ? "#212120" : "#fffcf7",
        }}
      >
        <svg
          width={12}
          height={22}
          viewBox="0 0 12 22"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          style={{ transform: `scaleX(${ar ? -1 : 1})` }}
        >
          <path d="M11 2 2 11l9 9" />
        </svg>
        <Avatar letter={who[0]} i={incoming ? 1 : 0} />
        <span style={{ fontWeight: ar ? 600 : 700, fontSize: ar ? 30 : 25 }}>{who}</span>
      </div>
      <div style={{ margin: "16px 0 18px", height: 22, opacity: 0.62, textAlign: "center", fontSize: ar ? 16 : 14 }}>
        {ui.today}
      </div>
      <div
        style={{
          padding: "0 20px",
          display: "flex",
          flexDirection: "column",
          gap: 13,
          opacity: enter,
          transform: `translateY(${(1 - enter) * 18}px)`,
        }}
      >
        <div
          style={{
            width: 316,
            alignSelf: incoming ? "flex-start" : "flex-end",
            transform: `scale(${1 - 0.04 * Math.sin(Math.PI * touching)})`,
          }}
        >
          <LinkPreview lang={lang} dark={incoming} />
        </div>
        <Message lang={lang} index={4} incoming={incoming} />
        <Message lang={lang} index={5} incoming={incoming} />
      </div>
      <div
        style={{
          position: "absolute",
          left: 16,
          right: 16,
          bottom: 48,
          border: "1px solid #95857855",
          borderRadius: 24,
          fontSize: 17,
          opacity: 0.68,
          padding: "10px 18px",
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <span>{ui.message}</span>
        <span>＋</span>
      </div>
      {incoming && <Touch at={actions.link} x={ar ? 226 : 166} y={242} />}
    </AbsoluteFill>
  );
}
