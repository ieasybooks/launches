import React from "react";
import { Img, staticFile } from "remotion";
import { DISPLAY } from "../fonts";
import { clamp, ease, lerp, pop, ramp } from "../motion";
import year from "../data/year.json";
import { useLang } from "../parts/lang";
import { useLayout } from "../parts/layout";
import { Mark } from "../parts/Mark";
import { Slide, Top, type Scene } from "../parts/Slide";
import { Headline, Label, swift } from "../parts/Text";
import { gold, night, plum } from "../theme";
import * as themes from "../theme";

export const APPS = {
  aljam3: { logo: "aljam3.svg", h: 0.78 },
  arabi: { logo: "arabitools.svg", h: 1 },
  faqieh: { logo: "faqieh.svg", h: 0.86 },
  mofied: { logo: "mofied.svg", h: 1 },
  musicless: { logo: "musicless.svg", h: 1.1 },
};
const Logo: React.FC<{ app: keyof typeof APPS; size: number }> = ({ app, size }) => (
  <span style={{ width: size * 1.2, display: "grid", placeItems: "center", flex: "none" }}>
    <Img src={staticFile(`logos/${APPS[app].logo}`)} style={{ height: size * APPS[app].h, width: "auto" }} />
  </span>
);

/** The year's bill: everything is free, and what is asked for is a prayer. */
export const Free: Scene = ({ t }) => {
  const L = useLayout();
  const { c, f } = useLang();
  const s = c.free;
  const th = night;
  const slot = L.pick(604, 432, 146);
  const w = L.pick(740, 720, 690);
  const rowH = L.pick(104, 92, 96);
  const pad = 56;
  const rows = Object.keys(APPS) as (keyof typeof APPS)[];
  const headH = L.pick(60, 48, 48);
  const footH = L.pick(266, 218, 232);
  const h = headH + rows.length * rowH + footH;
  // the printer feeds a row at a time
  const steps = rows.length + 1;
  const fed = Array.from({ length: steps }, (_, i) => ramp(t, 0.85 + i * 0.3, 0.24, ease.inOut)).reduce((a, b) => a + b, 0) / steps;
  const left = L.m + (L.inner - w) / 2;
  const teeth = 22;
  const ask = ramp(t, 3.15, 0.5, swift);
  const line = f({ display: "flex", direction: "rtl", alignItems: "center", justifyContent: "space-between", fontFamily: DISPLAY, whiteSpace: "nowrap", color: "#1a1733" });
  return (
    <Slide bg={th.bg}>
      <Top>
        <Headline t={t} th={th} size={L.of(s.size)} lines={s.lines} />
      </Top>
      <div style={f({ position: "absolute", left: left - 44, top: slot - 22, width: w + 88, height: 44, borderRadius: 22, background: "#120f38", opacity: ramp(t, 0.45, 0.4) })} />
      <div style={f({ position: "absolute", left: left - 20, top: slot, width: w + 40, height: h + 60, overflow: "hidden" })}>
        <div style={{ position: "absolute", left: 20, top: (fed - 1) * (h + 20), width: w, height: h }}>
          <svg width={w} height={h + 20} style={{ position: "absolute", inset: 0 }}>
            <path d={`M0 0H${w}V${h}${Array.from({ length: teeth }, (_, i) => `L${w - ((i + 0.5) * w) / teeth} ${h + 18}L${w - ((i + 1) * w) / teeth} ${h}`).join("")}Z`} fill="#ffffff" />
          </svg>
          <div style={{ position: "absolute", left: pad, right: pad, top: headH }}>
            {rows.map((a) => (
              <div key={a} style={{ ...line, height: rowH }}>
                <span style={{ display: "flex", alignItems: "center", gap: 24, fontWeight: 650, fontSize: L.tall ? 44 : 38 }}>
                  <Logo app={a} size={L.tall ? 56 : 46} />
                  {c[a].name}
                </span>
                <span style={{ fontWeight: 500, fontSize: L.tall ? 40 : 34, color: "#6a6690" }}>{s.free}</span>
              </div>
            ))}
            <div style={{ height: 0, borderTop: "4px dashed #c9c6de", margin: "14px 0 18px" }} />
            <div style={{ ...line, height: L.tall ? 96 : 70, fontWeight: 800, fontSize: L.tall ? 60 : 48 }}>
              <span>{s.total}</span>
              <span>{s.zero}</span>
            </div>
            <div style={{ ...line, height: L.tall ? 84 : 62, fontWeight: 650, fontSize: L.tall ? 42 : 36, opacity: ask, transform: `translateY(${(1 - ask) * 18}px)`, color: "#3d33b0" }}>
              <span>{s.ask}</span>
              <span>{s.prayer}</span>
            </div>
          </div>
        </div>
      </div>
    </Slide>
  );
};

const Star: React.FC<{ size: number; k: number }> = ({ size, k }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} style={{ transform: `scale(${k})` }}>
    <path d="M12 2.300l2.950 6.050 6.650.950-4.820 4.670 1.150 6.620L12 17.450l-5.930 3.140 1.150-6.620L2.400 9.300l6.650-.950z" fill="#e39a12" stroke="#e39a12" strokeWidth={1.200} strokeLinejoin="round" />
  </svg>
);

/** What people wrote about the apps this year, in their own words (public store reviews, five stars each). */
export const Words: Scene = ({ t }) => {
  const L = useLayout();
  const { c, f, rtl } = useLang();
  const s = c.words;
  const th = gold;
  const top = L.pick(724, 516, 140);
  const gap = L.pick(28, 18, 26);
  const n = year.words.length;
  const h = (L.pick(1586, 1230, 900) - top - gap * (n - 1)) / n;
  return (
    <Slide bg={th.bg}>
      <Top>
        <Headline t={t} th={th} size={L.of(s.size)} lines={s.lines} />
      </Top>
      {year.words.map((q, i) => {
        const at = 1.0 + i * 0.95;
        const text = rtl ? q.text : q.en;
        const k = pop(t, at, 170, 19);
        const size = L.pick(1, 0.84, 0.88) * s.fit(text.length);
        const side = i % 2 ? "left" : "right"; // the bubbles lean one way, then the other
        return (
          <div
            key={i}
            style={f({ position: "absolute", top: top + i * (h + gap), [side]: side === "right" ? L.W - L.right : L.m, width: L.inner - 60, height: h, boxSizing: "border-box", borderRadius: 40, borderTopRightRadius: i % 2 ? 40 : 10, borderTopLeftRadius: i % 2 ? 10 : 40, background: "#fffdf7", padding: L.tall ? "26px 44px 24px" : "16px 34px", direction: "rtl", fontFamily: DISPLAY, display: "flex", flexDirection: "column", justifyContent: "space-between", opacity: clamp(k * 3), transform: `scale(${lerp(0.82, 1, k)}) translateY(${(1 - k) * 40}px)`, transformOrigin: `${side} top` })}
          >
            <div style={{ fontWeight: 700, fontSize: size, lineHeight: 1.42, color: "#2a0a21", textWrap: "balance", flex: 1, display: "flex", alignItems: "center" }}>
              <span>{c.quote(text)}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 14, fontWeight: 600, fontSize: L.tall ? 34 : 29, color: "#6d4a5f" }}>
                <Logo app={q.app as keyof typeof APPS} size={L.tall ? 44 : 38} />
                {s.about(c[q.app as keyof typeof APPS].name)}
              </span>
              <span style={{ display: "flex", gap: 6 }}>
                {Array.from({ length: q.stars }, (_, n) => (
                  <Star key={n} size={L.tall ? 38 : 32} k={pop(t, at + 0.3 + n * 0.06, 300, 17)} />
                ))}
              </span>
            </div>
          </div>
        );
      })}
      <Label x={L.m} y={L.pick(1608, 1248, 926)} w={L.inner} align="right" size={30} weight={500} color={th.soft} o={ramp(t, 1.3, 0.5)}>{s.source}</Label>
    </Slide>
  );
};

/** 2027: the film's own pages turn past, and the next one is blank. */
export const Next: Scene = ({ t }) => {
  const L = useLayout();
  const { c, f } = useLang();
  const th = plum;
  const pw = L.pick(440, 420, 395);
  const ph = L.pick(590, 510, 540);
  const top = L.pick(850, 580, 222);
  const mid = L.m + L.inner / 2;
  const order = [themes.sand.bg, themes.green.bg, themes.page.bg, themes.teal.bg, themes.black.bg, themes.paper.bg, themes.night.bg, themes.red.bg, themes.sky.bg, themes.gold.bg, themes.lilac.bg];
  const inn = ramp(t, 0.3, 0.8, swift);
  const end = ramp(t, 3.0, 0.6);
  return (
    <Slide bg={th.bg}>
      <Top>
        <Headline t={t} at={0.35} th={th} size={L.of(c.next.size)} lines={c.next.lines} step={0.14} />
      </Top>
      <div style={{ position: "absolute", inset: 0, opacity: clamp(inn * 2), transform: `translateY(${(1 - inn) * 120}px)` }}>
        <div style={f({ position: "absolute", left: mid - pw - 16, top: top - 14, width: 2 * pw + 32, height: ph + 28, borderRadius: 24, background: "#3f0a31" })} />
        {/* the blank page */}
        <div style={f({ position: "absolute", left: mid - pw, top, width: pw, height: ph, borderRadius: "14px 0 0 14px", background: "#fffaf0" })} />
        <div style={f({ position: "absolute", left: mid, top, width: pw, height: ph, borderRadius: "0 14px 14px 0", background: "#e9dfc9" })} />
        {order.map((color, i) => {
          const a = ramp(t, 0.75 + i * 0.14, 0.75, ease.inOutSine) * 180;
          return (
            <div key={i} style={f({ position: "absolute", left: mid - pw, top, width: pw, height: ph, transformOrigin: "100% 50%", transform: `perspective(2600px) rotateY(${a}deg)`, zIndex: a < 90 ? 40 - i : 41 + i, borderRadius: "14px 0 0 14px", background: color, overflow: "hidden" })}>
              <div style={{ position: "absolute", inset: 0, background: "#000", opacity: 0.32 * Math.sin((a * Math.PI) / 180) }} />
            </div>
          );
        })}
        <div style={f({ position: "absolute", left: mid - 40, top, width: 80, height: ph, zIndex: 90, background: "linear-gradient(to right, transparent, rgba(40,5,30,.28) 50%, transparent)" })} />
      </div>
      <div style={f({ position: "absolute", left: L.m, width: L.inner, top: top + ph + L.pick(62, 48, 56), display: "flex", direction: "rtl", alignItems: "center", justifyContent: "center", gap: 24, fontFamily: DISPLAY, fontWeight: 600, fontSize: L.tall ? 46 : 38, color: th.ink, opacity: end })}>
        <Mark height={L.tall ? 84 : 66} color={th.hi} />
        <span>{c.name}</span>
        <span style={{ color: th.soft, fontWeight: 500, direction: "ltr" }}>ieasybooks.com</span>
      </div>
    </Slide>
  );
};
