import React from "react";
import { Img, staticFile } from "remotion";

// The app's mark, an arch with a question mark, as each version drew it: 2022 in brown (the mark alone, from
// the 2022 logo), 2026 in lamplight on night (the 2026 app icon). Both are placed by the mark itself (its box in
// the image), so one can turn into the other in place.
const MARKS = {
  y2022: { file: "old/icon-2022.png", size: 1081, box: [277, 58, 805, 1030] },
  y2026: { file: "old/icon-2026.png", size: 1024, box: [341, 201, 683, 828] },
} as const;

/** The mark `h` tall, centred on (x, y). */
export const Mark: React.FC<{ which: keyof typeof MARKS; x: number; y: number; h: number; style?: React.CSSProperties }> = ({ which, x, y, h, style }) => {
  const m = MARKS[which];
  const [x0, y0, x1, y1] = m.box;
  const s = h / (y1 - y0);
  const size = m.size * s;
  return (
    <Img
      src={staticFile(m.file)}
      style={{ position: "absolute", left: x - ((x0 + x1) / 2) * s, top: y - ((y0 + y1) / 2) * s, width: size, height: size, ...style }}
    />
  );
};

/** The app icon, `size` across, centred on (x, y): 2022's (the brown mark on white) or 2026's (on night). */
export const AppIcon: React.FC<{ which: keyof typeof MARKS; x: number; y: number; size: number; style?: React.CSSProperties }> = ({ which, x, y, size, style }) => (
  <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size * 0.225, overflow: "hidden", background: which === "y2022" ? "#fff" : "#131110", boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,0.1)", ...style }}>
    {which === "y2026" ? (
      <Img src={staticFile(MARKS.y2026.file)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
    ) : (
      <Mark which="y2022" x={size / 2} y={size * (514.5 / 1024)} h={size * (627 / 1024)} />
    )}
  </div>
);
