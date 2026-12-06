import type React from "react";
import { useLayoutEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";

// Where a paragraph's words fall, measured in the film's own fonts: the 2022 app's cards are laid out here as
// Flutter laid them out (each word a span followed by a space, justified), and each word's box is read back.

export type Box = { x: number; y: number; w: number; h: number };
export type Word = Box & { text: string };

export type Para = {
  /** the words in order, each set as `style` unless `styles` gives it its own */
  words: string[];
  styles?: (React.CSSProperties | undefined)[];
  style: React.CSSProperties;
  /** the paragraph's box on the screen */
  box: Box;
};

/** React style numbers are pixels; the DOM wants units. */
const css = (style: React.CSSProperties | undefined): Partial<CSSStyleDeclaration> =>
  Object.fromEntries(Object.entries(style ?? {}).map(([k, v]) => [k, typeof v === "number" && k !== "fontWeight" && k !== "opacity" ? `${v}px` : v]));

const measureOne = (p: Para): Word[] => {
  const host = document.createElement("div");
  Object.assign(host.style, {
    position: "absolute", left: "0px", top: "0px", width: `${p.box.w}px`, visibility: "hidden", direction: "rtl",
    whiteSpace: "normal", pointerEvents: "none",
  } satisfies Partial<CSSStyleDeclaration>);
  Object.assign(host.style, css(p.style));
  host.style.position = "absolute";
  host.style.width = `${p.box.w}px`;
  const spans = p.words.map((w, i) => {
    const outer = document.createElement("span");
    const inner = document.createElement("span");
    inner.textContent = w;
    Object.assign(outer.style, css(p.styles?.[i]));
    outer.append(inner, document.createTextNode(" "));
    host.append(outer);
    return inner;
  });
  document.body.append(host);
  const origin = host.getBoundingClientRect();
  const out = spans.map((s, i) => {
    const r = s.getClientRects()[0] ?? s.getBoundingClientRect();
    return { text: p.words[i]!, x: p.box.x + r.left - origin.left, y: p.box.y + r.top - origin.top, w: r.width, h: r.height };
  });
  host.remove();
  return out;
};

/** The words' boxes once the fonts are in (`ready`), else null. */
export const useMeasured = (ready: boolean, paras: Para[]): Word[][] | null => {
  const [out, setOut] = useState<Word[][] | null>(null);
  const [handle] = useState(() => delayRender("measure words"));
  useLayoutEffect(() => {
    if (!ready || out) return;
    setOut(paras.map(measureOne));
    continueRender(handle);
    // the paragraphs are constants
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  return out;
};
