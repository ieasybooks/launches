import React from "react";
import { Img, staticFile } from "remotion";
import { DISPLAY } from "../fonts";
import { bezier, clamp, ease, lerp, pop, ramp, rand } from "../motion";
import year from "../data/year.json";
import { useLang } from "../parts/lang";
import { useLayout } from "../parts/layout";
import { Headline, Label, Sub, swift, swing } from "../parts/Text";
import { Books, Cells } from "../parts/charts";
import { Slide, Top, type Scene as S } from "../parts/Slide";
import { Tag } from "../parts/Tag";
import { black, paper, red, sky, teal } from "../theme";
import { ToolIcon } from "./tools";

const settle = bezier(0.3, 0, 0.12, 1);
/** فقيه: the page that opens under باحث's; then a hundred thousand hours, as months of listening without a stop. */
export const OPENS = 2.3;
export const Faqieh: S = ({ t: t0 }) => {
  const L = useLayout();
  const { c, f } = useLang();
  const s = c.faqieh;
  const th = teal;
  const t = t0 - OPENS; // the hours have their own clock
  const go = ramp(t, -0.35, 0.85, swing); // the logo leaves the middle of the page for its place above the headline
  const big = L.pick(330, 260, 380);
  const lh = lerp(big, 62, go);
  const lw = (lh * 104) / 88;
  const inn = ramp(t0, 0.45, 0.8, swift);
  const months = year.faqiehHours / (365.25 * 2);
  const n = ramp(t, 1.35, 3.0, settle) * months;
  const rowH = L.pick(57, 44, 61);
  const under = L.tall ? 30 : 26;
  const top = L.foot - 12 * rowH - under;
  const size = L.of(s.size);
  const sub = L.of(s.subSize);
  // 16:9 centres the headline: the logo has to know where it begins
  const first = L.wide ? (L.H - (106 + 4.42 * size + 14 + sub * 1.6)) / 2 : L.top;
  const used = Math.ceil(months % 12);
  const done = ramp(t, 4.15, 0.6, swift);
  return (
    <Slide bg={th.bg}>
      <Top>
        <Headline t={t0} at={0.4} out={OPENS - 0.45} th={th} size={L.of(s.opens.size)} lines={s.opens.lines} />
      </Top>
      <Img
        src={staticFile("logos/faqieh.svg")}
        style={f({ position: "absolute", height: lh, width: lw, left: lerp(L.m + (L.inner - lw) / 2, L.W - L.m - lw, go), top: lerp(L.pick(930, 640, (L.H - big) / 2), first + 11, go), opacity: clamp(inn * 2), transform: `translateY(${(1 - inn) * 70}px)` })}
      />
      <Top>
        <div style={f({ height: 84, marginBottom: 22, display: "flex", direction: "rtl", alignItems: "center", paddingRight: 93, fontFamily: DISPLAY, fontWeight: 650, fontSize: 52, color: th.ink, opacity: ramp(t, 0.35, 0.45) })}>{s.name}</div>
        <Headline t={t} th={th} size={size} lines={s.lines} />
        <div style={{ marginTop: 14 }}>
          <Sub t={t} at={0.95} th={th} size={sub}>{s.sub}</Sub>
        </div>
      </Top>
      <div style={f({ position: "absolute", left: L.m, top, opacity: ramp(t, 1.0, 0.5) })}>
        <Cells w={L.inner} rowH={rowH} total={months} n={n} fill="#57c3b9" head={th.hi} empty="#0c6a69" />
      </div>
      <div
        style={f({
          position: "absolute",
          left: L.m,
          top: top + 11 * rowH - L.pick(4, 1, 3),
          width: (L.inner / 12) * (12 - used) - 26,
          fontFamily: DISPLAY,
          fontWeight: 800,
          fontSize: L.of(s.yearsSize),
          lineHeight: 1.3,
          color: th.hi,
          direction: "rtl",
          textAlign: "right",
          whiteSpace: "nowrap",
          opacity: done,
          transform: `translateX(${(1 - done) * 30}px)`,
        })}
      >
        {s.years}
      </div>
      <Label x={L.m} y={L.foot - under + 6} w={L.inner} align="right" size={30} weight={500} color={th.soft} o={ramp(t, 1.3, 0.5)}>{s.cell}</Label>
    </Slide>
  );
};

/** What people downloaded: every program in the phone with its own number, and the open books, one in the drawing for every hundred thousand. */
export const Downloads: S = ({ t }) => {
  const L = useLayout();
  const { c, f, named } = useLang();
  const s = c.downloads;
  const th = red;
  const b = year.books;
  const piles = [
    { v: b.prophetMosque, colors: ["#ffdf9e", "#ffd07a", "#ffe9bd", "#f6c25f"] },
    { v: b.waqfeya, colors: ["#f39a78", "#ee8a65", "#f8ad8f", "#e67b55"] },
    { v: b.shamelaWaqfeya, colors: ["#f7d9c9", "#efc7b3", "#fbe6da"] },
  ];
  const icons: Record<string, { bg: string; node: (size: number) => React.ReactNode }> = {
    تفريغ: { bg: "#155e47", node: (z) => <ToolIcon name="audio" size={z * 0.62} color="#f0cf8e" /> },
    تحويل: { bg: "#155e47", node: (z) => <ToolIcon name="scan" size={z * 0.6} color="#f0cf8e" /> },
    الجامع: { bg: "#fbe6cb", node: (z) => <Img src={staticFile("logos/aljam3.svg")} style={{ height: z * 0.56 }} /> },
    فقيه: { bg: "#dff1ee", node: (z) => <Img src={staticFile("logos/faqieh.svg")} style={{ height: z * 0.54 }} /> },
    مفيد: { bg: "#efeeea", node: (z) => <Img src={staticFile("logos/mofied.svg")} style={{ height: z * 0.62 }} /> },
  };
  const apps = [...year.apps].sort((p, q) => q.downloads - p.downloads);
  const base = L.foot - 26;
  const phone = L.pick({ w: 424, h: 792 }, { w: 392, h: 640 }, { w: 384, h: 760 });
  const up = ramp(t, 0.75, 0.8, swift);
  const room = L.inner - phone.w - 52; // what the phone leaves to the books
  const gap = 16;
  const w = (room - 2 * gap) / 3;
  const pitch = phone.h / 42; // the tallest pile stands as high as the phone
  const head = L.pick(68, 58, 66);
  const row = (phone.h - 26 - head - 24) / apps.length;
  const icon = L.pick(96, 76, 92);
  const body = "#3a0f06";
  return (
    <Slide bg={th.bg}>
      <Top>
        <Headline t={t} th={th} size={L.of(s.size)} lines={s.lines} />
      </Top>
      <div style={f({ position: "absolute", left: L.m, width: L.inner, top: base, height: 4, borderRadius: 2, background: th.hi, transform: `scaleX(${ramp(t, 0.6, 0.8, swift)})`, transformOrigin: "right" })} />
      <div style={f({ position: "absolute", left: L.right - phone.w, top: base - phone.h + (1 - up) * 120, width: phone.w, height: phone.h, opacity: clamp(up * 1.6), borderRadius: 54, background: body, padding: 13, boxSizing: "border-box" })}>
        <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 42, background: "#fffaf1", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: 16, left: "50%", width: 100, height: 24, marginLeft: -50, borderRadius: 12, background: body }} />
          {apps.map((a, i) => {
            const k = ramp(t, 1.05 + i * 0.22, 0.6, swift);
            const n = Math.floor(a.downloads / 1000);
            return (
              <div key={a.name} style={f({ position: "absolute", top: head + i * row, right: 28, left: 20, height: row, display: "flex", direction: "rtl", alignItems: "center", gap: 24, fontFamily: DISPLAY, whiteSpace: "nowrap", opacity: clamp(k * 1.5), transform: `translateY(${(1 - k) * 44}px)` })}>
                <span style={{ width: icon, height: icon, borderRadius: icon * 0.24, background: icons[a.name].bg, display: "grid", placeItems: "center", flex: "none" }}>{icons[a.name].node(icon)}</span>
                <span style={{ color: body }}>
                  <span style={{ display: "block", fontWeight: 800, fontSize: L.pick(50, 40, 48), lineHeight: L.pick(1.36, 1.3, 1.34), color: th.bg }}>{c.k(n)}</span>
                  <span style={{ display: "block", fontWeight: 600, fontSize: L.pick(33, 27, 32), lineHeight: L.pick(1.36, 1.3, 1.34) }}>{named(a.name)}</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
      {piles.map((p, i) => {
        const count = Math.round(p.v / 100000);
        const k = ramp(t, 1.45 + i * 0.16, 2.3, bezier(0.35, 0, 0.35, 1));
        return (
          <div key={i} style={f({ position: "absolute", left: L.m + room - w * (i + 1) - gap * i, top: base - count * pitch })}>
            <Books w={w} count={count} n={k * (count + 5)} pitch={pitch} colors={p.colors} seed={11 + i * 97} />
          </div>
        );
      })}
      <Label x={L.right - phone.w} y={base + 18} w={phone.w} size={40} weight={650} color={th.ink} o={ramp(t, 1.0, 0.4)}>{s.apps}</Label>
      <Label x={L.m} y={base + 18} w={room} size={40} weight={650} color={th.ink} o={ramp(t, 1.6, 0.4)}>{s.books}</Label>
    </Slide>
  );
};

/** بلا موسيقى: the music falls away from the sound, the speech stays. */
export const Musicless: S = ({ t }) => {
  const L = useLayout();
  const { c, flip } = useLang();
  const s = c.musicless;
  const th = paper;
  const N = 34;
  const pitch = L.inner / N;
  const mid = L.pick(1100, 860, 540);
  const full = L.pick(720, 620, 700);
  return (
    <Slide bg={th.bg}>
      <Top>
        <Tag t={t} at={0.15} logo="musicless.svg" name={s.name} th={th} height={84} />
        <Headline t={t} at={0.22} th={th} size={L.of(s.size)} lines={s.lines} />
      </Top>
      <svg width={L.W} height={L.H} style={{ position: "absolute", inset: 0, overflow: "visible", transform: flip }}>
        {Array.from({ length: N }, (_, i) => {
          const x = L.right - (i + 0.5) * pitch;
          const grow = ramp(t, 0.25 + i * 0.008, 0.5, swift);
          const say = Math.max(0, Math.sin(i * 0.62 + 0.6) * 0.62 + Math.sin(i * 1.9) * 0.3 + 0.22);
          const beat = 1 + Math.sin(t * 7.5 + i * 0.9) * 0.1;
          const voice = (0.05 + say * 0.42) * full * grow * (1 + Math.sin(t * 11 + i * 1.7) * 0.07);
          const music = (0.62 + rand(i + 4) * 0.36) * full * grow * beat;
          const at = 1.6 + i * 0.012; // the music is heard first
          const gone = clamp((t - at) / 0.75);
          const fall = gone * gone * 760;
          const bw = pitch * 0.56;
          const side = Math.max(0, (music - voice) / 2 - 6);
          return (
            <g key={i}>
              {gone < 1
                ? [-1, 1].map((e) => (
                    <rect
                      key={e}
                      x={x - bw / 2}
                      y={e < 0 ? mid - music / 2 : mid + music / 2 - side}
                      width={bw}
                      height={side}
                      rx={bw / 2}
                      fill={th.dim}
                      opacity={1 - ease.in(gone)}
                      transform={`translate(${(rand(i * 3 + e) - 0.5) * 130 * gone} ${fall * (e < 0 ? 0.85 : 1)}) rotate(${(rand(i * 7 + e) - 0.5) * 110 * gone} ${x} ${mid})`}
                    />
                  ))
                : null}
              <rect x={x - bw / 2} y={mid - voice / 2} width={bw} height={voice} rx={bw / 2} fill={th.ink} />
            </g>
          );
        })}
      </svg>
    </Slide>
  );
};

/** مفيد: a few short clips, and then the session is over. */
export const Mofied: S = ({ t }) => {
  const L = useLayout();
  const { c, f } = useLang();
  const s = c.mofied;
  const th = black;
  const n = 3;
  const gap = 20;
  const cw = (L.inner - gap * (n - 1)) / n;
  const ch = cw * L.pick(1.78, 1.72, 1.78);
  const y = L.pick(800, 524, 226);
  const start = 0.65;
  const each = 0.62;
  const tones = ["#e8b45a", "#79b8a6", "#d98268"];
  const over = start + n * each;
  const done = ramp(t, over + 0.02, 0.45, ease.outBack);
  return (
    <Slide bg={th.bg}>
      <Top>
        <Tag t={t} at={0.15} name={s.name} th={th} logo="mofied.svg" height={60} plate="#ffffff" />
        <Headline t={t} at={0.22} th={th} size={L.of(s.size)} lines={s.lines} />
      </Top>
      {tones.map((tone, i) => {
        const inn = ramp(t, 0.3 + i * 0.08, 0.5, swift);
        const p = clamp((t - start - i * each) / each);
        const on = p > 0 && p < 1 ? 1 : 0;
        return (
          <div key={i} style={f({ position: "absolute", left: L.right - cw * (i + 1) - gap * i, top: y + (1 - inn) * 80 - on * 14 * Math.sin(p * Math.PI), width: cw, height: ch, borderRadius: 26, background: th.dim, overflow: "hidden", opacity: inn })}>
            <div style={{ position: "absolute", inset: 0, background: tone, opacity: lerp(0.16, 1, ramp(t, start + i * each - 0.06, 0.2, ease.inOut)) }} />
            <svg viewBox="0 0 40 40" width={cw * 0.3} style={{ position: "absolute", left: cw * 0.36, top: ch * 0.5 - cw * 0.15, opacity: 0.92 * (1 - ramp(t, start + (i + 1) * each - 0.08, 0.12)) }}>
              <path d="M12 7.5c0-1.6 1.7-2.5 3-1.7l18 12.5c1.2.8 1.2 2.6 0 3.4L15 34.200c-1.300.8-3-.1-3-1.700z" fill="#fff" />
            </svg>
            <svg viewBox="0 0 40 40" width={cw * 0.42} style={{ position: "absolute", left: cw * 0.29, top: ch * 0.5 - cw * 0.21, opacity: ramp(t, start + (i + 1) * each, 0.12), transform: `scale(${lerp(0.6, 1, pop(t, start + (i + 1) * each, 420, 20))})` }}>
              <path d="M8 21l8 8 16-17" fill="none" stroke="#121212" strokeWidth={4.6} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        );
      })}
      <div style={f({ position: "absolute", left: L.m, width: L.inner, top: y + ch + 44, height: 12, borderRadius: 6, background: th.dim })}>
        <div style={f({ position: "absolute", right: 0, top: 0, bottom: 0, borderRadius: 6, background: "#fff", width: `${clamp((t - start) / (n * each)) * 100}%` })} />
      </div>
      <Label x={L.m} y={y + ch + 78} w={L.inner} size={50} weight={700} color="#fff" align="center" o={clamp(done * 1.5)}>
        <span style={{ display: "inline-block", transform: `scale(${lerp(0.8, 1, done)})` }}>{s.over}</span>
      </Label>
    </Slide>
  );
};

/** The channel: a bubble for each post, as large as the people who saw it. */
export const Readers: S = ({ t }) => {
  const L = useLayout();
  const { c, f, named } = useLang();
  const th = sky;
  const posts = [...year.telegram.circles].sort((a, b) => a.date.localeCompare(b.date)) as { date: string; views: number; x: number; y: number; r: number; name?: string }[];
  const s = L.pick(1, 0.84, 0.91);
  const w = 912 * s;
  const top = L.pick(L.foot - 20 - 800 * s, 1280 - 800 * s, (L.H - 800 * s) / 2);
  const big = Math.max(...posts.map((p) => p.views));
  return (
    <Slide bg={th.bg}>
      <Top>
        <Headline t={t} th={th} size={L.of(c.readers.size)} lines={c.readers.lines} />
      </Top>
      <div style={f({ position: "absolute", left: L.m + (L.inner - w) / 2, top, width: w })}>
        {posts.map((p, i) => {
          const k = pop(t, 0.75 + i * 0.045, 210, 15);
          if (k <= 0) return null;
          const top1 = p.views === big;
          const r = p.r * s * k;
          return (
            <div
              key={i}
              style={{ position: "absolute", left: p.x * s - r, top: p.y * s - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: top1 ? th.hi : p.name ? "#2b6fa6" : "#4f9fd6", display: "grid", placeItems: "center", overflow: "hidden" }}
            >
              {p.name && p.r > 70 ? (
                <div style={f({ fontFamily: DISPLAY, direction: "rtl", textAlign: "center", color: "#fff", width: 2 * p.r * s * 0.86, transform: `scale(${Math.min(1, k)})`, lineHeight: 1.28 })}>
                  <div style={{ fontWeight: 800, fontSize: p.r * s * 0.36 }}>{c.k(Math.round(p.views / 1000))}</div>
                  <div style={{ fontWeight: 550, fontSize: Math.max(L.pick(24, 21, 23), p.r * s * 0.215) }}>{named(p.name)}</div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </Slide>
  );
};
