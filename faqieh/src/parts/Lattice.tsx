import React from "react";

// The eight-point star (khatam) tessellation of a mashrabiya, as in the site's «geometry in stone» hero: stars on a
// square grid with crosses between them. Used as light falling through a lattice, as its shadow, or as a window.

/** One eight-point star (two squares, one turned 45°) centred at (cx, cy) with outer radius r. */
export const starPoints = (cx: number, cy: number, r: number) => {
  const pts: string[] = [];
  const inner = r * 0.7654; // where the two squares' edges cross (cos 22.5° / cos 45° · r · …), gives the classic khatam
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI / 8) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : inner;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
};

/** A cross (the gap shape between four stars) centred at (cx, cy), arm length a, arm width b. */
const crossPath = (cx: number, cy: number, a: number, b: number) =>
  `M${cx - b},${cy - a}H${cx + b}V${cy - b}H${cx + a}V${cy + b}H${cx + b}V${cy + a}H${cx - b}V${cy + b}H${cx - a}V${cy - b}H${cx - b}Z`;

/** A field of openings (stars and crosses) `w`×`h`, cell size `cell`. Filled shapes: the light that passes through. */
export const LatticeLight: React.FC<{ w: number; h: number; cell: number; color?: string; opacity?: number; offset?: number; style?: React.CSSProperties }> = ({
  w, h, cell, color = "#fff", opacity = 1, offset = 0, style,
}) => {
  const shapes: React.ReactNode[] = [];
  const r = cell * 0.36;
  const cols = Math.ceil(w / cell) + 2;
  const rows = Math.ceil(h / cell) + 2;
  const ox = (offset % cell) - cell;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const cx = ox + i * cell + cell / 2;
      const cy = j * cell + cell / 2 - cell;
      shapes.push(<polygon key={`s${i}-${j}`} points={starPoints(cx, cy, r)} />);
      shapes.push(<path key={`c${i}-${j}`} d={crossPath(cx + cell / 2, cy + cell / 2, cell * 0.2, cell * 0.06)} />);
    }
  }
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", left: 0, top: 0, opacity, ...style }}>
      <g fill={color}>{shapes}</g>
    </svg>
  );
};

/** One large star outline, e.g. as a window or frame. */
export const StarOutline: React.FC<{ cx: number; cy: number; r: number; stroke: string; width: number; fill?: string; style?: React.CSSProperties }> = ({ cx, cy, r, stroke, width, fill = "none", style }) => (
  <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible", ...style }} width={1} height={1}>
    <polygon points={starPoints(cx, cy, r)} fill={fill} stroke={stroke} strokeWidth={width} strokeLinejoin="miter" />
  </svg>
);
