import React from "react";
import { MARK } from "./markPaths";

/** The EasyBooks mark (the website's one-colour version), in any colour. Drawn in place: a CSS mask could miss a frame, as the renderer does not wait for it. */
export const Mark: React.FC<{ height: number; color: string }> = ({ height, color }) => (
  <svg viewBox="0 0 801.5 913.6" height={height} width={(height * 801.5) / 913.6} fill={color} style={{ display: "inline-block", flex: "none" }}>
    {MARK.map(([d, evenOdd], i) => (
      <path key={i} d={d} fillRule={evenOdd ? "evenodd" : undefined} />
    ))}
  </svg>
);
