import React from "react";
import { clamp, ease } from "../lib/motion";

/** Words that appear as they are spoken: each rises and sharpens in at its own time. */
export const SpokenWords: React.FC<{
  words: { word: string; at: number }[];
  t: number;
  rtl: boolean;
  style?: React.CSSProperties;
  /** words to colour differently (by index) */
  accent?: (i: number) => string | undefined;
  lead?: number;
  /** seconds each word takes to settle; larger type needs longer to read as smooth */
  dur?: number;
  /** wrap as text with lines of even length (no word left alone on a line); words still appear one by one */
  balance?: boolean;
  /** with `balance`: start a new line after this word (index), where the sentence itself breaks */
  breakAfter?: number;
}> = ({ words, t, rtl, style, accent, lead = 0.06, dur = 0.32, balance = false, breakAfter }) => {
  const spans = words.map((w, i) => {
    const k = ease.out(clamp((t - (w.at - lead)) / dur));
    const o = k * k * (3 - 2 * k);
    return (
      <span key={i} style={{ opacity: o, transform: `translateY(${(1 - k) * 0.16}em)`, filter: `blur(${(1 - k) * 5}px)`, color: accent?.(i), display: "inline-block" }}>
        {w.word}
      </span>
    );
  });
  // every word is laid out from the start (unspoken ones are transparent), so the lines never reflow as words arrive
  if (balance) {
    return (
      <div dir={rtl ? "rtl" : "ltr"} style={{ textAlign: "center", textWrap: "balance", ...style }}>
        {spans.map((s, i) => (
          <React.Fragment key={i}>
            {i > 0 && (i === (breakAfter ?? -1) + 1 ? <br /> : " ")}
            {s}
          </React.Fragment>
        ))}
      </div>
    );
  }
  return (
    <div dir={rtl ? "rtl" : "ltr"} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: "0.28em", rowGap: "0.05em", ...style }}>
      {spans}
    </div>
  );
};

/** Removes the trailing punctuation the narration script carries (for display). */
export const clean = (w: string) => w.replace(/[.،,…؟?!:]+$/u, "");
