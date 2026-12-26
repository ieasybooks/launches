import React from "react";
import { clamp, ease, rand } from "../motion";
import { useLang } from "./lang";

/** Months of non-stop listening, twelve to a row, read from the right. `n` cells are filled. */
export const Cells: React.FC<{ w: number; rowH: number; total: number; n: number; fill: string; head: string; empty: string; gap?: number }> = ({ w, rowH, total, n, fill, head, empty, gap = 9 }) => {
  const cw = (w - 11 * gap) / 12;
  const rows = Math.ceil(total / 12);
  const rx = Math.min(8, cw / 5, (rowH - gap) * 0.24);
  return (
    <svg width={w} height={rows * rowH} style={{ overflow: "visible", transform: useLang().flip }}>
      {Array.from({ length: Math.ceil(total) }, (_, i) => {
        const c = i % 12;
        const r = Math.floor(i / 12);
        const k = clamp(n - i);
        const part = i === Math.floor(total) ? total - i : 1;
        const x = w - (c + 1) * cw - c * gap;
        const lead = clamp(1 - Math.abs(n - i - 1) / 9) * clamp((total - n) / 5); // the glow goes out as the last months arrive
        return (
          <g key={i}>
            <rect x={x} y={r * rowH} width={cw} height={rowH - gap} rx={rx} fill={empty} />
            {k > 0 ? <rect x={x + cw * (1 - k * part)} y={r * rowH} width={cw * k * part} height={rowH - gap} rx={rx} fill={fill} /> : null}
            {lead > 0 && k > 0 ? <rect x={x + cw * (1 - k)} y={r * rowH} width={cw * k} height={rowH - gap} rx={rx} fill={head} opacity={lead} /> : null}
          </g>
        );
      })}
    </svg>
  );
};

/** A stack of books seen from the side; each book falls onto the one below it. `n` books have been let go. */
export const Books: React.FC<{ w: number; count: number; n: number; pitch: number; colors: string[]; seed: number; fall?: number }> = ({ w, count, n, pitch, colors, seed, fall = 130 }) => (
  <svg width={w} height={count * pitch} style={{ overflow: "visible", transform: useLang().flip }}>
    {Array.from({ length: count }, (_, i) => {
      const k = clamp((n - i) / 5);
      if (k <= 0) return null;
      const bw = w * (0.86 + rand(seed + i) * 0.12);
      const x = (w - bw) * (0.2 + rand(seed + i * 3.1) * 0.6);
      const y = (count - 1 - i) * pitch - (1 - ease.outQuad(k)) * fall;
      const color = colors[Math.floor(rand(seed + i * 7.7) * colors.length)];
      const h = pitch - Math.max(1.5, pitch * 0.14);
      return (
        <g key={i} opacity={clamp(k * 3)}>
          <rect x={x} y={y} width={bw} height={h} rx={Math.min(4, h / 3)} fill={color} />
          <rect x={x + bw * 0.8} y={y} width={bw * 0.035} height={h} fill="#000" opacity={0.16} />
          <rect x={x + bw * 0.12} y={y} width={bw * 0.035} height={h} fill="#000" opacity={0.16} />
        </g>
      );
    })}
  </svg>
);

const SPINES = ["#ae4721", "#c9693f", "#7a3118", "#e4b04f", "#d99a3a", "#2f6b5c", "#214a52", "#8d6a4a", "#ddc09a"];
/** A row of books on a shelf, filled from the right. `n` books have been let go. */
export const Shelf: React.FC<{ w: number; h: number; count: number; n: number; seed: number; board?: string }> = ({ w, h, count, n, seed, board = "#dcbf97" }) => {
  const slot = w / count;
  const plank = Math.max(4, h * 0.05);
  return (
    <svg width={w} height={h} style={{ overflow: "visible", display: "block", transform: useLang().flip }}>
      <rect x={-10} y={h - plank} width={w + 20} height={plank} rx={plank / 3} fill={board} />
      {Array.from({ length: count }, (_, i) => {
        const k = clamp((n - i) / 4);
        if (k <= 0) return null;
        const bw = slot * (0.84 + rand(seed + i) * 0.12);
        const bh = (h - plank) * (0.66 + rand(seed + i * 2.3) * 0.26);
        const x = w - (i + 0.5) * slot - bw / 2;
        const y = h - plank - bh - (1 - ease.outQuad(k)) * h * 0.55;
        // never the same colour twice in a row
        const c = (Math.floor(rand(seed + i * 5.1) * 4) * 2 + (i % 2)) % SPINES.length;
        const band = c > 2 && c < 5 ? "#5c2411" : "#ffe9c4";
        return (
          <g key={i} opacity={clamp(k * 3)}>
            <rect x={x} y={y} width={bw} height={bh} rx={Math.min(4, bw * 0.14)} fill={SPINES[c]} />
            <rect x={x + bw * 0.16} y={y + bh * 0.13} width={bw * 0.68} height={bh * 0.03} fill={band} opacity={0.75} />
            <rect x={x + bw * 0.16} y={y + bh * 0.2} width={bw * 0.68} height={bh * (0.16 + rand(seed + i * 9) * 0.1)} fill={band} opacity={0.3} />
            <rect x={x + bw * 0.16} y={y + bh * 0.84} width={bw * 0.68} height={bh * 0.03} fill={band} opacity={0.75} />
          </g>
        );
      })}
    </svg>
  );
};
