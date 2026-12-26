import React from "react";
import { DISPLAY } from "../fonts";
import { ramp } from "../motion";
import year from "../data/year.json";
import { Books, Cells, Shelf } from "../parts/charts";
import { useLang } from "../parts/lang";
import { useLayout } from "../parts/layout";
import { Mark } from "../parts/Mark";
import { swift } from "../parts/Text";
import { green, lilac, plum, red, sand, sky, teal, type Theme } from "../theme";
import { ToolIcon } from "./tools";

const Tile: React.FC<{ x: number; y: number; w: number; h: number; k: number; th: Theme; big: string; small: string; size?: number; note?: number; pad?: number; children?: React.ReactNode }> = ({ x, y, w, h, k, th, big, small, size = 70, note = 32, pad = 24, children }) => {
  const { f } = useLang();
  const below = useLayout().pick(10, 9, 8);
  return (
  <div style={f({ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 30, background: th.bg, overflow: "hidden", opacity: Math.min(1, k * 2), transform: `translateY(${(1 - k) * 60}px) scale(${0.94 + 0.06 * k})` })}>
    {children}
    <div style={f({ position: "absolute", top: pad, right: 28, left: 28, direction: "rtl", textAlign: "right", fontFamily: DISPLAY, whiteSpace: "nowrap" })}>
      <div style={{ fontWeight: 800, fontSize: size, lineHeight: 1.4, color: th.hi }}>{big}</div>
      <div style={{ fontWeight: 600, fontSize: note, lineHeight: 1.4, marginTop: below, color: th.ink }}>{small}</div>
    </div>
  </div>
  );
};

// launches until September, then month by month
const months = ["01", "10", "11", "12"].map((m, i) => year.launches.filter((l) => (i ? l.date.slice(5, 7) === m : l.date.slice(5, 7) < "10")).length);

/** The year on one card: the film's last figures, and an image to share. */
export const Recap: React.FC<{ t: number }> = ({ t }) => {
  const L = useLayout();
  const { c, f, rtl } = useLang();
  const s = c.recap;
  const g = 20;
  // two columns of three; 16:9 lays the same six in two rows across the whole page
  const cols = L.wide ? 3 : 2;
  const rows = 6 / cols;
  const W = L.W - 2 * L.m;
  const head = L.pick(196, 52, 70);
  const y0 = head + L.pick(170, 126, 144);
  const H = L.pick(1110, 966, 660);
  const w = (W - (cols - 1) * g) / cols;
  const h = (H - (rows - 1) * g) / rows;
  const at = (i: number) => ({ x: L.W - L.m - w - (i % cols) * (w + g), y: y0 + Math.floor(i / cols) * (h + g), w, h, k: k(i), pad: L.pick(24, 18, 14) });
  const big = L.of(s.big);
  const small = L.of(s.small);
  const k = (i: number) => ramp(t, 0.35 + i * 0.09, 0.7, swift);
  const cw = L.pick(78, 78, 104);
  const step = L.pick(42, 34, 38); // from one launch to the one above it
  const most = Math.max(...year.telegram.circles.map((p) => p.views));
  return (
    <div style={{ position: "absolute", inset: 0, background: lilac.bg }}>
      <div style={f({ position: "absolute", top: head, right: L.m, left: L.m, display: "flex", direction: "rtl", alignItems: "center", justifyContent: "space-between", opacity: ramp(t, 0.15, 0.6) })}>
        <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: L.of(s.titleSize), lineHeight: L.pick(92, 78, 90) * 1.3 + "px", color: lilac.ink }}>
          {s.title[0]} <span style={{ color: lilac.hi }}>{s.title[1]}</span>
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: DISPLAY, fontWeight: 600, fontSize: 34, color: lilac.hi }}>
          {c.name}
          <Mark height={70} color={lilac.hi} />
        </span>
      </div>

      <Tile {...at(0)} th={plum} size={big} note={small} {...s.tiles[0]}>
        {months.map((n, m) =>
          Array.from({ length: n }, (_, i) => (
            <div key={`${m}${i}`} style={f({ position: "absolute", right: 28 + m * (cw + 12), bottom: L.pick(26, 20, 24) + i * step, width: cw, height: step - 8, borderRadius: 8, background: m ? plum.hi : "#a8628f", opacity: ramp(t, 0.8 + m * 0.1 + i * 0.05, 0.3) })} />
          )),
        )}
      </Tile>
      <Tile {...at(1)} th={sand} size={L.of(s.books)} note={small} {...s.tiles[1]}>
        <div style={{ position: "absolute", left: 28, bottom: 22 }}>
          <Shelf w={w - 56} h={L.pick(h - 212, 122, 116)} count={21} n={ramp(t, 0.8, 1.4) * 25} seed={31} />
        </div>
      </Tile>

      <Tile {...at(2)} th={green} size={big} note={small} {...s.tiles[2]}>
        <div style={f({ position: "absolute", right: 28, bottom: L.pick(34, 26, 28), display: "flex", direction: "rtl", gap: 18 })}>
          {(["audio", "scan", "marks"] as const).map((name, i) => {
            const a = ramp(t, 1.0 + i * 0.12, 0.5, swift);
            const box = L.pick(116, 92, 104);
            return (
              <div key={name} style={{ width: box, height: box, borderRadius: 24, background: "#fcfcf9", display: "grid", placeItems: "center", opacity: a, transform: `translateY(${(1 - a) * 30}px)` }}>
                <ToolIcon name={name} size={box * 0.58} color="#155e47" />
              </div>
            );
          })}
        </div>
      </Tile>
      <Tile {...at(3)} th={teal} size={big} note={small} {...s.tiles[3]}>
        <div style={{ position: "absolute", left: 28, bottom: 22 }}>
          <Cells w={w - 56} rowH={L.pick(11.2, 8.8, 9)} total={136.9} n={ramp(t, 0.8, 1.6) * 136.9} fill="#57c3b9" head={teal.hi} empty="#0c6a69" gap={L.pick(4, 3, 3)} />
        </div>
      </Tile>

      <Tile {...at(4)} th={red} size={big} note={small} {...s.tiles[4]}>
        {/* a book here is two of the big slide's, or they would be too thin to read as books */}
        {[21, 14, 6].map((n, i) => (
          <div key={i} style={f({ position: "absolute", right: 28 + i * L.pick(133, 133, 168), bottom: L.pick(24, 20, 22) })}>
            <Books w={L.pick(124, 124, 156)} count={n} n={ramp(t, 0.9, 1.2) * (n + 5)} pitch={L.pick(6.3, 5, 5)} colors={[["#ffdf9e", "#ffd07a"], ["#f39a78", "#ee8a65"], ["#f7d9c9", "#efc7b3"]][i]} seed={5 + i} fall={60} />
          </div>
        ))}
      </Tile>
      <Tile {...at(5)} th={sky} size={big} note={L.of(s.views)} {...s.tiles[5]}>
        <svg width={w - 50} viewBox="0 0 396 156" style={{ position: "absolute", left: 25, bottom: L.pick(18, 14, 14), height: L.pick(156, 116, 122), overflow: "visible" }}>
          {year.telegram.circles.map((p, i) => (
            <circle key={i} cx={p.tx} cy={p.ty} r={p.tr * ramp(t, 1.0 + i * 0.025, 0.4)} fill={p.views === most ? sky.hi : p.tr > 20 ? "#2b6fa6" : "#4f9fd6"} />
          ))}
        </svg>
      </Tile>

      <div style={{ position: "absolute", top: y0 + H + L.pick(44, 24, 30), left: L.m, right: L.m, textAlign: "center", fontFamily: DISPLAY, color: lilac.ink, opacity: ramp(t, 1.5, 0.7), direction: rtl ? "rtl" : "ltr" }}>
        <div style={{ fontWeight: 700, fontSize: L.of(s.praiseSize), lineHeight: s.praiseSize[0] > 45 ? 1.5 : 1.36, textWrap: "balance" }}>{s.praise}</div>
        <div style={{ fontWeight: 600, fontSize: L.pick(38, 32, 34), lineHeight: 1.5, color: lilac.hi, direction: "ltr" }}>ieasybooks.com</div>
      </div>
    </div>
  );
};
