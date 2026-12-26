import React from "react";
import { FAQIEH, type Copy } from "../copy";
import { DISPLAY } from "../fonts";
import { clamp, ease, lerp, mix, ramp, rand } from "../motion";
import year from "../data/year.json";
import { useLang } from "../parts/lang";
import { useLayout } from "../parts/layout";
import { Headline, Label, swift, swing } from "../parts/Text";
import { Mark } from "../parts/Mark";
import { Top } from "../parts/Slide";
import { plum as th } from "../theme";

const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const LAUNCHES = year.launches.map((l) => {
  const [, m, d] = l.date.split("-").map(Number);
  return { ...l, m: m - 1, d: d - 1 };
});
const late = LAUNCHES.filter((l) => l.m >= 9);
/** The days until September with work on فقيه, as MMDD. */
const built = new Set(year.faqiehDays.split(" "));

/** When the parts begin (seconds in the scene). */
export const T = { quiet: 3.3, two: 5.35, burst: 8.4, end: 14.5 };
const chipAt = (i: number) => T.burst + 0.5 + i * 0.23;

export const Launches: React.FC<{ t: number }> = ({ t }) => {
  const L = useLayout();
  const { m: M, right: R, W, foot, inner } = L;
  const { c, f, flip, named } = useLang();
  const s = c.launches;
  // the year: a page for each month, a line for each day, read from the right
  const pitchX = inner / 12;
  const lineW = pitchX - 18;
  const pitchY = L.pick(19.6, 15, 24);
  const lineH = L.pick(8, 6, 10);
  const gridTop = foot - 31 * pitchY;
  const dayX = (m: number) => R - pitchX * m - lineW;
  const written = ramp(t, 0.3, 2.2, ease.inOutSine) * 365;

  const quiet = ramp(t, T.quiet, 0.6, swing);
  const burst = ramp(t, T.burst, 0.7, swing);

  // the last three months as stacks of names
  const chipH = L.pick(256, 210, 238);
  const chipGap = 14;
  const firstW = L.of(s.first);
  const colW = (inner - firstW - 3 * 16) / 3;
  const colX = (i: number) => (i === 0 ? R - firstW : R - firstW - i * 16 - i * colW);
  // before the burst April's two launches open in place, one upwards and one downwards, over whole lines from January to June
  const openRows = L.pick(5, 6, 4);
  const openH = openRows * pitchY - (pitchY - lineH);
  const openW = 6 * pitchX - 18;
  const openAt = (row: number) => T.two + 0.15 + row * 0.14;
  const [first] = LAUNCHES;
  const seen: Record<number, number> = {};

  const burstHead = s.burst({ node: <Tally t={t} s={s} digit={c.digits} /> });
  let day = 0;
  return (
    <div style={{ position: "absolute", inset: 0, background: th.bg }}>
      <svg width={W} height={L.H} style={{ position: "absolute", inset: 0, transform: flip }}>
        {DAYS.map((n, m) =>
          Array.from({ length: n }, (_, d) => {
            const i = day++;
            if (LAUNCHES.some((l) => l.m === m && l.d === d)) return null;
            const on = clamp(written - i);
            const isLate = m >= 9;
            const fade = isLate ? lerp(1, 0.25, quiet) : 1;
            const drop = ramp(t, T.burst + rand(i) * 0.25, 0.5, ease.in);
            const work = built.has(String((m + 1) * 100 + d + 1).padStart(4, "0")) ? ramp(t, T.quiet + 0.5 + (i / 273) * 1.6, 0.3) : 0;
            // the lines under the two names go, or their ends would show at the round corners
            const above = first.d - d;
            const under = m < 6 && above < openRows && above >= -openRows ? 1 - ramp(t, openAt(above >= 0 ? 0 : 1) + 0.1, 0.2) : 1;
            const o = under * lerp(0.35, 1, on) * lerp(isLate ? 1 : lerp(1, 0.42, quiet), 1, work) * fade * (1 - drop);
            if (o <= 0.01) return null;
            return <rect key={i} x={dayX(m)} y={gridTop + d * pitchY + drop * 90} width={lineW} height={lineH} rx={lineH / 2} fill={on > 0 && !(isLate && quiet > 0.5) ? mix("#b4709d", FAQIEH, work) : th.dim} opacity={o} />;
          }),
        )}
      </svg>

      {LAUNCHES.map((l, i) => {
        const col = Math.max(0, l.m - 8);
        const row = (seen[col] = (seen[col] ?? -1) + 1);
        const isLate = col > 0;
        const start = isLate ? chipAt(late.indexOf(l)) : openAt(row);
        const k = ramp(t, start, 0.75, swift);
        const dayIndex = DAYS.slice(0, l.m).reduce((a, b) => a + b, 0) + l.d;
        const lit = clamp((written - dayIndex) / 4);
        const x0 = dayX(l.m);
        const y0 = gridTop + l.d * pitchY;
        // April's two take their column when the rest burst out
        const b = isLate ? 1 : ramp(t, T.burst + (1 - row) * 0.1, 0.75, swing);
        // the first one stays the upper one, so they never cross
        const place = isLate ? row : 1 - row;
        const w1 = isLate ? colW : lerp(openW, firstW, b);
        const h1 = lerp(openH, chipH, b);
        const x1 = lerp(dayX(5), colX(col), b);
        const y1 = lerp(row ? y0 : y0 + lineH - openH, foot - (place + 1) * chipH - place * chipGap, b);
        const w = lerp(lineW, w1, k);
        const h = lerp(lineH, h1, k);
        const bump = Math.sin(clamp(lit) * Math.PI) * 5;
        const dimmed = isLate ? lerp(1, 0.28, quiet) + ramp(t, start - 0.05, 0.15) : 1;
        return (
          <div
            key={i}
            style={f({
              position: "absolute",
              left: lerp(x0, x1, k) - (k > 0 ? 0 : bump),
              top: lerp(y0, y1, k) - (k > 0 ? 0 : bump / 2),
              width: w + (k > 0 ? 0 : bump * 2),
              height: h + (k > 0 ? 0 : bump),
              borderRadius: lerp(lineH / 2, 18, k),
              background: isLate ? th.hi : mix(th.hi, "#a8628f", b),
              opacity: lit <= 0 ? 0.35 : clamp(dimmed),
              overflow: "hidden",
              display: "grid",
              placeItems: "center",
              // a later launch rises from behind the ones before it
              zIndex: k > 0 ? 40 - i : 1,
            })}
          >
            <span
              style={f({
                fontFamily: DISPLAY,
                fontWeight: 700,
                fontSize: L.of(isLate ? s.chip : b < 0.5 ? s.chipOpen : s.chipSmall),
                lineHeight: 1.28,
                color: isLate || b < 0.5 ? th.on : th.ink,
                direction: "rtl",
                textAlign: "center",
                textWrap: "balance",
                width: isLate ? colW - 32 : b < 0.5 ? openW - 10 : firstW - 16,
                // April's names change their lines while they cannot be seen
                opacity: ramp(t, start + 0.22, 0.3) * (isLate ? 1 : clamp(Math.abs(1 - 2 * b) * 2.6 - 1.6)),
              })}
            >
              {named(l.name)}
            </span>
          </div>
        );
      })}

      {s.year.map((name, i) => (
        <Label key={name} x={i ? M : R - 200} y={foot + 14} w={200} align={i ? "left" : "right"} color={th.soft} size={34} o={1 - quiet}>{name}</Label>
      ))}
      <Label x={dayX(8)} y={foot + 14} w={R - dayX(8)} align="center" color={th.soft} size={34} o={quiet * (1 - burst)}>{s.until}</Label>
      <Label x={colX(0) - 20} y={foot + 14} w={firstW + 40} color={th.soft} size={L.tall ? 30 : 28} o={ramp(t, T.burst + 0.5, 0.4)}>{s.before}</Label>
      {s.months.map((name, i) => (
        <Label key={name} x={colX(i + 1)} y={foot + 14} w={colW} color={th.ink} size={34} o={ramp(t, T.burst + 0.5 + i * 0.12, 0.4)}>{name}</Label>
      ))}

      <Top>
        <Cover t={t} />
      </Top>
      <Top>
        <Headline t={t} at={T.quiet + 0.25} out={T.burst - 0.1} th={th} size={L.of(s.quiet.size)} gap={1.42} lines={s.quiet.lines} />
        <Headline t={t} at={T.two} out={T.burst} th={th} size={L.of(s.quiet.size)} gap={1.42} lines={[s.two]} />
      </Top>
      <Top>
        <Headline
          t={t}
          at={T.burst + 0.36}
          th={th}
          size={L.of(burstHead.size)}
          lines={burstHead.lines}
        />
      </Top>
    </div>
  );
};

const Tally: React.FC<{ t: number; s: Copy["launches"]; digit: Copy["digits"] }> = ({ t, s, digit }) => {
  const n = late.filter((_, i) => t >= chipAt(i) + 0.12).length;
  return (
    <span style={{ display: "inline-grid", color: th.hi }}>
      <span style={{ gridArea: "1 / 1", visibility: "hidden" }}>{digit(late.length)}</span>
      <span style={{ gridArea: "1 / 1", textAlign: "center" }}>{digit(Math.max(s.least, n))}</span>
    </span>
  );
};

const Cover: React.FC<{ t: number }> = ({ t }) => {
  const L = useLayout();
  const out = ramp(t, T.quiet - 0.12, 0.42, ease.in);
  const { c, f } = useLang();
  if (out >= 1) return null;
  const line = (s: React.ReactNode, i: number, size: number, high: number) => (
    <div style={{ fontSize: size, height: size * high, lineHeight: `${size * high}px`, overflow: "hidden", margin: "0 -30px", padding: "0 30px" }}>
      <div style={{ transform: `translateY(${-out * (104 + i * 6)}%)` }}>{s}</div>
    </div>
  );
  return (
    <div style={f({ direction: "rtl", fontFamily: DISPLAY, color: th.ink, marginTop: L.tall ? -10 : 0 })}>
      <div style={{ display: "flex", alignItems: "center", gap: 26, marginBottom: L.pick(34, 10, 24), opacity: 1 - out, transform: `translateY(${-out * 40}px)` }}>
        <Mark height={L.tall ? 104 : 80} color={th.hi} />
        <span style={{ fontSize: L.tall ? 54 : 44, fontWeight: 600 }}>{c.name}</span>
      </div>
      <div style={{ fontWeight: 800 }}>
        {c.cover.lines.map((l, i) => line(i ? <span style={{ color: th.hi }}>{l}</span> : l, i, L.of(c.cover.sizes[i]), c.cover.high[i]))}
      </div>
    </div>
  );
};
