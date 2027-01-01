import React from "react";
import { rand } from "../../lib/motion";

/** The video in the player: an original illustration (a night sky, a warm star and a planet drifting slowly), drawn
 *  by the film so that no one's video or music is shown. 16:9, sized by width. */
export const Picture: React.FC<{ w: number; t: number }> = ({ w, t }) => {
  const h = (w * 9) / 16;
  const drift = t * 6; // viewBox units a second: the camera pans slowly, as a documentary's would
  return (
    <svg viewBox="0 0 1600 900" width={w} height={h} style={{ position: "absolute", inset: 0, display: "block" }} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="pic-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0c1733" />
          <stop offset="0.6" stopColor="#1b3566" />
          <stop offset="1" stopColor="#2c4f86" />
        </linearGradient>
        <radialGradient id="pic-star" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff4d6" />
          <stop offset="0.32" stopColor="#ffd37a" />
          <stop offset="0.62" stopColor="#ff9f45" />
          <stop offset="1" stopColor="#ff7a2f" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pic-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffb660" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffb660" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pic-planet" cx="0.35" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#9cc7ee" />
          <stop offset="0.55" stopColor="#4f86c2" />
          <stop offset="1" stopColor="#1d3c6e" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#pic-sky)" />
      {Array.from({ length: 46 }, (_, i) => {
        const x = ((rand(i * 3.1) * 1800 - drift * (0.3 + rand(i) * 0.4)) % 1800 + 1800) % 1800 - 100;
        const y = rand(i * 5.7) * 900;
        const r = 1.2 + rand(i * 9.2) * 2.6;
        const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * (0.8 + rand(i * 2.2)) + i));
        return <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.35 + 0.5 * tw * rand(i * 4.4)} />;
      })}
      <g transform={`translate(${-drift} 0)`}>
        <circle cx="1120" cy="400" r="520" fill="url(#pic-glow)" />
        <circle cx="1120" cy="400" r="300" fill="url(#pic-star)" />
        <circle cx="1120" cy="400" r="170" fill="#ffe7b0" opacity="0.5" />
      </g>
      <g transform={`translate(${-drift * 1.8} 0)`}>
        {/* the ring: its far half behind the planet, its near half in front */}
        <ellipse cx="420" cy="600" rx="205" ry="34" fill="none" stroke="#cfe3f7" strokeOpacity="0.4" strokeWidth="10" transform="rotate(-14 420 600)" />
        <circle cx="420" cy="600" r="120" fill="url(#pic-planet)" />
        <path d="M 215 600 A 205 34 0 0 0 625 600" fill="none" stroke="#cfe3f7" strokeOpacity="0.6" strokeWidth="10" transform="rotate(-14 420 600)" />
      </g>
    </svg>
  );
};
