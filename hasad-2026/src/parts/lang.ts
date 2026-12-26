import React from "react";
import { COPY, type Lang } from "../copy";

const Context = React.createContext<Lang>("ar");
export const LangProvider = Context.Provider;

const SWAP: Record<string, string> = {};
for (const [a, b] of [["left", "right"], ["marginLeft", "marginRight"], ["paddingLeft", "paddingRight"], ["borderTopLeftRadius", "borderTopRightRadius"]]) {
  SWAP[a] = b;
  SWAP[b] = a;
}
const sides = (s: string) => s.replace(/left|right/g, (x) => SWAP[x]);

/** The same box as a mirror shows it. The slides are laid out for Arabic, from the right; English is their reflection. */
const mirror = (style: React.CSSProperties): React.CSSProperties => {
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(style)) {
    let to: unknown = v;
    if (typeof v === "string") {
      if (key === "direction") to = v === "rtl" ? "ltr" : v;
      else if (key === "textAlign" || key === "background") to = sides(v);
      else if (key === "transformOrigin") to = sides(v).replace(/^([\d.]+)%/, (_, x) => `${100 - Number(x)}%`);
      else if (key === "transform") to = v.replace(/(translateX|translate|rotateY|rotate)\((-?[\d.]+(?:e-?\d+)?)/g, (_, fn, x) => `${fn}(${-Number(x)}`);
      else if (key === "clipPath") to = v.replace(/inset\((\S+) (\S+) (\S+) ([^\s)]+)\)/, "inset($1 $4 $3 $2)");
      else if (key === "borderRadius") to = v.replace(/^(\S+) (\S+) (\S+) (\S+)$/, "$2 $1 $4 $3");
    }
    out[SWAP[key] ?? key] = to;
  }
  return out as React.CSSProperties;
};

/** The words of the film's language, and `f`, which every box that has a side goes through; `flip` mirrors a drawing without words. */
export const useLang = () => {
  const lang = React.useContext(Context);
  const c = COPY[lang];
  const rtl = lang === "ar";
  return {
    c,
    rtl,
    f: rtl ? (s: React.CSSProperties) => s : mirror,
    flip: rtl ? undefined : "scaleX(-1)",
    /** a name the data keeps in Arabic */
    named: (s: string) => {
      const to = c.names ? c.names[s] : s;
      if (!to) throw new Error(`no English name for ${s}`);
      return to;
    },
  };
};
