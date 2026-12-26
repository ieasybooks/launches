import React from "react";
import { Img, staticFile } from "remotion";
import { DISPLAY, NASKH } from "../fonts";
import { bezier, clamp, ease, ramp, rand } from "../motion";
import { useLang } from "../parts/lang";
import { useLayout } from "../parts/layout";
import { Headline, Label, Sub, swift } from "../parts/Text";
import { Shelf } from "../parts/charts";
import { Slide, Top, type Scene } from "../parts/Slide";
import { Tag } from "../parts/Tag";
import { green, page, sand } from "../theme";

/** الجامع: the library's 63 thousand books come to the computer, a thousand to each spine. */
export const Aljam3: Scene = ({ t }) => {
  const L = useLayout();
  const { c, f } = useLang();
  const s = c.aljam3;
  const th = sand;
  const top = L.pick(846, 640, 236);
  const w = L.inner - L.pick(60, 200, 92);
  const foot = L.pick(L.foot, L.foot, 844);
  const h = foot - top - 34;
  const left = L.m + (L.inner - w) / 2;
  const rows = 3;
  const each = 21;
  const bar = L.tall ? 56 : 44;
  const shelfH = (h - 44 - bar) / rows;
  const up = ramp(t, 0.35, 0.8, swift);
  return (
    <Slide bg={th.bg}>
      <Top>
        <Tag t={t} logo="aljam3.svg" name={s.name} th={th} height={76} />
        <Headline t={t} th={th} size={L.of(s.size)} lines={s.lines} />
        <div style={{ marginTop: 14 }}>
          <Sub t={t} at={0.95} th={th} size={L.tall ? 43 : 38}>{s.sub}</Sub>
        </div>
      </Top>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - up) * 160}px)`, opacity: clamp(up * 2) }}>
        <div style={f({ position: "absolute", left, top, width: w, height: h, boxSizing: "border-box", borderRadius: "34px 34px 14px 14px", background: "#2b1a10", padding: 22 })}>
          <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: "14px 14px 4px 4px", background: "#fffaf1", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: bar, background: "#f3e4cd", display: "flex", alignItems: "center", gap: 12, padding: "0 22px", direction: "ltr" }}>
              {["#d9674a", "#e4b04f", "#7fae7a"].map((dot) => (
                <span key={dot} style={{ width: 18, height: 18, borderRadius: 9, background: dot }} />
              ))}
            </div>
            {Array.from({ length: rows }, (_, r) => (
              <div key={r} style={{ position: "absolute", left: 24, top: bar + r * shelfH, width: w - 44 - 48, height: shelfH - 16 }}>
                <Shelf w={w - 44 - 48} h={shelfH - 16} count={each} n={clamp((t - 1.05 - r * 0.62) / 0.95) * (each + 4)} seed={31 + r * 50} />
              </div>
            ))}
          </div>
        </div>
        <div style={f({ position: "absolute", left: left - 46, top: top + h, width: w + 92, height: 34, borderRadius: "6px 6px 30px 30px", background: "#4a3020" })}>
          <div style={{ position: "absolute", left: "50%", top: 0, width: 170, height: 12, marginLeft: -85, borderRadius: "0 0 12px 12px", background: "#2b1a10" }} />
        </div>
      </div>
      <Label x={L.m} y={foot + 24} w={L.inner} align={L.wide ? "center" : "right"} size={30} weight={500} color={th.soft} o={ramp(t, 1.6, 0.5)}>{s.note}</Label>
    </Slide>
  );
};

const ICONS = {
  audio: <path d="M4.500 4.500h15a2.500 2.500 0 0 1 2.500 2.500v10a2.500 2.500 0 0 1-2.500 2.500h-15a2.500 2.500 0 0 1-2.500-2.500v-10a2.500 2.500 0 0 1 2.500-2.500ZM5.500 19.500 7 16h10l1.500 3.500M7.600 8.100h8.800a2.300 2.300 0 0 1 0 4.600H7.600a2.300 2.300 0 0 1 0-4.600Zm0 0a2.300 2.300 0 0 1 0 4.600m8.800-4.600a2.300 2.300 0 0 0 0 4.600" />,
  scan: <path d="M7.500 20H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v2M7 7h7M7 11h2.500M7 15h1M18.400 18.400l3.300 3.300M11 15.400a4.400 4.400 0 1 0 8.800 0a4.400 4.400 0 1 0-8.800 0" />,
  marks: <path d="M20.500 6.500 17.500 3 9 11.500l-2 6L13 15Zm-7-.200 3.300 3.500M4 21h15M3 11l3-1.500M6 6l3-1.500" />,
};
export const ToolIcon: React.FC<{ name: keyof typeof ICONS; size: number; color: string }> = ({ name, size, color }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", flex: "none" }}>
    {ICONS[name]}
  </svg>
);

const INK = "#172e28";
const GREEN = "#155e47";
const GOLD = "#a4824a";

/** Words that appear one after another, `k` from 0 to 1. */
const Written: React.FC<{ lines: string[]; k: number; size: number }> = ({ lines, k, size }) => {
  const total = lines.join(" ").split(" ").length;
  let i = 0;
  return (
    <div style={{ fontFamily: NASKH, fontWeight: 500, fontSize: size, lineHeight: 1.75, color: INK, direction: "rtl", textAlign: "right", whiteSpace: "nowrap" }}>
      {lines.map((l) => (
        <div key={l}>
          {l.split(" ").map((word, j) => {
            const o = clamp(k * (total + 1) - i++);
            return <span key={j} style={{ opacity: o }}>{word} </span>;
          })}
        </div>
      ))}
    </div>
  );
};

/** أدوات العربية: three tools, each with its own work; one does not feed the next. */
export const ArabiTools: Scene = ({ t }) => {
  const L = useLayout();
  const { c, f, flip } = useLang();
  const s = c.arabi;
  const th = green;
  const top = L.pick(716, 506, 110);
  const gap = L.pick(24, 16, 22);
  const h = (L.pick(1600, 1256, 970) - top - 2 * gap) / 3;
  const pad = L.pick(34, 26, 30);
  const body = L.pick(40, 34, 37);
  const at = [1.15, 2.45, 3.75];
  const sound = clamp((t - at[0]) / 1.35);
  const scan = clamp((t - at[1]) / 1.25);
  const half = (L.inner - 2 * pad) * 0.4;
  const bars = 26;
  const bare = "يقرأ أبي، وأضع إصبعي تحت كل كلمة.".split(" ");
  const marked = "يَقْرَأُ أَبِي، وَأَضَعُ إِصْبَعِي تَحْتَ كُلِّ كَلِمَةٍ.".split(" ");
  const icons = ["audio", "scan", "marks"] as const;
  const zone = h - L.pick(122, 88, 112); // what is left of a card under its name
  return (
    <Slide bg={th.bg}>
      <Top>
        <Tag t={t} logo="arabitools.svg" name={s.name} th={th} height={78} plate="#f8f4ea" />
        <Headline t={t} th={th} size={L.of(s.size)} lines={s.lines} />
        <div style={{ marginTop: 14 }}>
          <Sub t={t} at={0.85} th={th} size={L.tall ? 43 : 38}>{s.sub}</Sub>
        </div>
      </Top>
      {s.tools.map((tool, i) => {
        const k = ramp(t, 0.55 + i * 0.12, 0.75, swift);
        return (
          <div key={tool.name} style={f({ position: "absolute", left: L.m, top: top + i * (h + gap) + (1 - k) * 90, width: L.inner, height: h, borderRadius: 30, background: "#fcfcf9", opacity: clamp(k * 2), overflow: "hidden" })}>
            <div style={f({ position: "absolute", top: L.pick(24, 16, 22), left: pad, right: pad, display: "flex", direction: "rtl", alignItems: "center", gap: 16, fontFamily: DISPLAY, whiteSpace: "nowrap", height: 62 })}>
              <ToolIcon name={icons[i]} size={L.pick(54, 44, 50)} color={GREEN} />
              <span style={{ fontWeight: 750, fontSize: L.of(s.title), color: INK }}>{tool.name}</span>
              <span style={f({ marginRight: "auto", fontWeight: 500, fontSize: L.of(s.note), color: "#596d65" })}>{tool.note}</span>
            </div>
            <div style={{ position: "absolute", left: pad, right: pad, bottom: L.pick(22, 12, 18), height: zone }}>
              {i === 0 ? (
                <>
                  <svg width={half} height={zone} style={{ ...f({ position: "absolute", right: 0, top: 0 }), transform: flip }}>
                    {Array.from({ length: bars }, (_, b) => {
                      const p = half / bars;
                      const v = (0.22 + 0.72 * Math.abs(Math.sin(b * 0.75 + 0.5) * Math.sin(b * 1.9 + 1))) * zone * 0.86 * ramp(t, 0.8 + b * 0.012, 0.5, swift);
                      return <rect key={b} x={half - (b + 0.5) * p - p * 0.29} y={(zone - v) / 2} width={p * 0.58} height={v} rx={p * 0.29} fill={sound * bars > b + 0.5 ? GOLD : "#cfdbd2"} />;
                    })}
                  </svg>
                  <div style={f({ position: "absolute", left: 0, right: half + 40, top: 0, height: zone, display: "flex", alignItems: "center" })}>
                    <div style={{ width: "100%" }}>
                      <Written lines={["بعد صلاة الفجر، كنت أجلس", "بجوار أبي في حلقة القرآن."]} k={sound} size={body} />
                    </div>
                  </div>
                </>
              ) : i === 1 ? (
                <>
                  <div style={f({ position: "absolute", right: 0, top: 0, width: half, height: zone + 40, borderRadius: "10px 10px 0 0", background: "#e9efe7", overflow: "hidden" })}>
                    <div style={{ position: "absolute", top: 12, right: 22, left: 22, transform: "rotate(-1.6deg)", fontFamily: NASKH, fontSize: body * 0.82, fontWeight: 500, lineHeight: 1.5, color: "#40574f", direction: "rtl" }}>
                      ومع مرور السنين، لم يعد أبي يرى الحروف بوضوح.
                    </div>
                    <div style={{ position: "absolute", left: 0, right: 0, top: `${scan * 104 - 4}%`, height: 5, background: GOLD, opacity: clamp(scan * 12) * clamp((1 - scan) * 12) }} />
                  </div>
                  <div style={f({ position: "absolute", left: 0, right: half + 40, top: 0, height: zone, display: "flex", alignItems: "center" })}>
                    <div style={{ width: "100%" }}>
                      <Written lines={["ومع مرور السنين، لم يعد أبي", "يرى الحروف بوضوح."]} k={clamp((scan - 0.12) / 0.88)} size={body} />
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", direction: "rtl", justifyContent: "space-between", fontFamily: NASKH, fontWeight: 500, fontSize: L.pick(57, 47, 51), lineHeight: 1.9, whiteSpace: "nowrap" }}>
                  {bare.map((word, j) => {
                    const m = ramp(t, at[2] + j * 0.17, 0.4, ease.out);
                    return (
                      // the vowelled word in gold lies under the bare one, so that only the marks show in gold
                      <span key={j} style={{ position: "relative" }}>
                        <span style={{ position: "absolute", right: 0, top: 0, color: "#b4873c", opacity: m, transform: `translateY(${(1 - m) * -14}px)` }}>{marked[j]}</span>
                        <span style={{ position: "relative", color: INK }}>{word}</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </Slide>
  );
};

/** A stroke of the marker that blacked out December's posts. */
const Marker: React.FC<{ w: number; h: number; seed: number; k: number; o?: number }> = ({ w, h, seed, k, o = 1 }) => {
  const { f, flip } = useLang();
  const n = 34;
  const edge = (i: number, s: number) => rand(seed + i * 1.7 + s) * h * 0.045;
  const pts = [
    ...Array.from({ length: n + 1 }, (_, i) => `${(i / n) * w},${edge(i, 0) + (i === 0 || i === n ? h * 0.12 : 0)}`),
    ...Array.from({ length: n + 1 }, (_, i) => `${w - (i / n) * w},${h - edge(i, 90) - (i === 0 || i === n ? h * 0.12 : 0)}`),
  ];
  return (
    <svg width={w} height={h} style={{ ...f({ position: "absolute", right: 0, top: 0 }), transform: flip, overflow: "visible", opacity: o, clipPath: `inset(-10% ${k * 102}% -10% -2%)` }}>
      <polygon points={pts.join(" ")} fill="#161514" stroke="#161514" strokeWidth={h * 0.06} strokeLinejoin="round" />
      {[0.24, 0.41, 0.6, 0.77].map((y, i) => (
        <rect key={i} x={w * (0.04 + rand(seed + i) * 0.16)} y={h * y} width={w * (0.5 + rand(seed + i * 5) * 0.3)} height={2} fill="#fff" opacity={0.1} />
      ))}
    </svg>
  );
};

/** The words a stroke hides: they come out exactly as far as it has been wiped away. */
const Under: React.FC<{ w: number; k: number; children: React.ReactNode }> = ({ w, k, children }) => (
  <div style={useLang().f({ position: "absolute", right: 0, top: 0, width: w, clipPath: k < 1 ? `inset(-20% -2% -40% ${(1 - k) * 102}%)` : undefined, visibility: k > 0 ? "visible" : "hidden" })}>{children}</div>
);

/** باحث: December's blacked-out page uncovers its lines, and then the page is folded away (Film's "fold" turn). */
export const Baheth: Scene = ({ t }) => {
  const L = useLayout();
  const { c, f } = useLang();
  const s = c.baheth;
  const th = page;
  const size = L.of(s.size);
  const head = L.pick(214, 96, 150);
  const y0 = head + L.pick(250, 214, 262);
  // in 16:9 the page has two columns under its rule
  const ys = L.wide ? y0 + 6 : y0 + 3 * size * 1.56 + L.pick(56, 48, 0);
  const col = L.wide ? s.col : L.inner;
  const ss = L.of(s.smallSize);
  const open = bezier(0.5, 0, 0.2, 1);
  return (
    <Slide bg={th.bg}>
      <div style={f({ position: "absolute", top: head, left: L.m, right: L.m, height: 120, display: "flex", direction: "rtl", alignItems: "center", gap: 28 })}>
        <Img src={staticFile("logos/baheth.svg")} style={{ height: 104 }} />
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 76, color: th.ink }}>{s.name}</span>
      </div>
      <div style={{ position: "absolute", top: head + 158, left: L.m, right: L.m, height: 5, background: th.ink }} />
      {(s.lines as string[]).map((l, i) => (
        <div key={i} style={f({ position: "absolute", top: y0 + i * size * 1.56, right: L.m, width: L.inner, height: size * 1.4, fontFamily: DISPLAY, fontWeight: 750, fontSize: size, lineHeight: `${size * 1.4}px`, color: th.ink, direction: "rtl", textAlign: "right", whiteSpace: "nowrap" })}>
          <Under w={L.inner * s.strokes[i]} k={ramp(t, 0.75 + i * 0.32, 0.7, open)}>{l}</Under>
          <div style={f({ position: "absolute", right: 0, top: size * 0.26, width: L.inner * s.strokes[i] })}>
            <Marker w={L.inner * s.strokes[i]} h={size * 0.98} seed={3 + i * 21} k={ramp(t, 0.75 + i * 0.32, 0.7, open)} />
          </div>
        </div>
      ))}
      {s.small.map((l, i) => (
        <div key={i} style={f({ position: "absolute", top: ys + i * ss * 1.7, right: L.wide ? L.W - L.m - col : L.m, width: col, height: ss * 1.6, fontFamily: DISPLAY, fontWeight: 550, fontSize: ss, lineHeight: `${ss * 1.6}px`, color: th.soft, direction: "rtl", textAlign: "right", whiteSpace: "nowrap" })}>
          <Under w={col * s.smallStrokes[i]} k={ramp(t, 1.85 + i * 0.24, 0.6, open)}>{l}</Under>
          <div style={f({ position: "absolute", right: 0, top: ss * 0.3, width: col * s.smallStrokes[i] })}>
            <Marker w={col * s.smallStrokes[i]} h={ss * 1.06} seed={83 + i * 17} k={ramp(t, 1.85 + i * 0.24, 0.6, open)} />
          </div>
        </div>
      ))}
    </Slide>
  );
};
