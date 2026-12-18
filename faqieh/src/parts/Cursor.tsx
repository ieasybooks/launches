import React from "react";

/** A macOS-style arrow pointer, tip at (x, y), `size` px tall. `press` 0→1 shrinks it slightly for a click. */
export const Cursor: React.FC<{ x: number; y: number; size?: number; press?: number; opacity?: number }> = ({ x, y, size = 22, press = 0, opacity = 1 }) => (
  <svg
    viewBox="0 0 17 24"
    width={(size * 17) / 24}
    height={size}
    style={{ position: "absolute", left: x, top: y, opacity, transformOrigin: "0 0", transform: `scale(${1 - 0.14 * press})`, overflow: "visible", filter: "drop-shadow(0 1px 1.5px rgba(0,0,0,0.35))" }}
  >
    <path d="M1 1 L1 19.5 L5.6 15.3 L8.6 22.4 L11.9 21 L8.9 14 L15 14 Z" fill="#111" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);
