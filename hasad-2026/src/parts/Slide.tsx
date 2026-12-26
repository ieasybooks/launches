import React from "react";
import { useLang } from "./lang";
import { useLayout } from "./layout";

export type Scene = React.FC<{ t: number }>;

export const Slide: React.FC<{ bg: string; children: React.ReactNode }> = ({ bg, children }) => <div style={{ position: "absolute", inset: 0, background: bg }}>{children}</div>;

/** The place of the headline: the top of the page, or in 16:9 the middle of the half the reading starts from. */
export const Top: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const L = useLayout();
  const { f } = useLang();
  if (L.wide)
    return (
      <div style={f({ position: "absolute", top: 0, bottom: 0, left: L.text, right: L.m, display: "flex", flexDirection: "column", justifyContent: "center" })}>
        <div>{children}</div>
      </div>
    );
  return <div style={{ position: "absolute", top: L.top, left: L.m, right: L.m }}>{children}</div>;
};
