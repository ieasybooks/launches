import React from "react";
import homeShot from "../../data/shots/home-night-continue.json";
import lessonShot from "../../data/shots/lesson-night.json";
import savedShot from "../../data/shots/lesson-night-saved.json";
import searchEmptyShot from "../../data/shots/search-night-empty.json";
import searchShot from "../../data/shots/search-night.json";
import { ease, ramp, useStage } from "../../lib/motion";
import { useFilm } from "../context";
import { find, findAll, Shot, within, type AnyNode, type ShotData, type TextNode } from "../parts/Shot";
import { Touch } from "../parts/Phone";

// The new app at night, as the narration names what it does: download the lesson (its ring fills, airplane mode
// comes on), save it, search the questions and answers, and pick up where you stopped on the home screen. Every
// screen is the live app as recorded (capture/capture.mjs); the download button and its states follow
// features/downloads (the website has no downloads).

const LESSON = lessonShot as unknown as ShotData;
const SAVED = savedShot as unknown as ShotData;
const SEARCH_EMPTY = searchEmptyShot as unknown as ShotData;
const SEARCH = searchShot as unknown as ShotData;
const HOME = homeShot as unknown as ShotData;

// apps/app/src/lib/palette.ts (night)
const P = { bg: "#131110", ink2: "#A2978B", acc: "#D5AC75", track: "rgba(255,255,255,0.14)" };

const boxOf = (shot: ShotData, label: string) => {
  const hit = find(shot.root, (n) => n.t === "box" && n.label === label);
  if (!hit) throw new Error(`no "${label}" in the recording`);
  return hit;
};
const DL = boxOf(LESSON, "تنزيل").n;
const SAVE = boxOf(SAVED, "إزالة من المحفوظات");
const PLAY = boxOf(HOME, "تشغيل").n;

// the search: the query as typed, the clear button, and the results under it
const QUERY = find(SEARCH.root, (n) => n.t === "text" && n.y < 120 && n.h > 30)!;
const CLEAR = boxOf(SEARCH, "مسح");
const texts = findAll(SEARCH.root, (n) => n.t === "text" && n.y > 120);
const common = (a: string, b: string) => {
  const x = a.split("."), y = b.split(".");
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  return x.slice(0, i).join(".");
};
const RESULTS = common(texts[0]!.path, texts.at(-1)!.path);

/** An icon from the apps' set (components/icons.ts), stroked at 1.8 on a 24 grid. */
const Icon: React.FC<{ d: string[]; circle?: boolean; size: number; color: string }> = ({ d, circle, size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
    {circle && <circle cx={12} cy={12} r={9} />}
    {d.map((p) => <path key={p} d={p} />)}
  </svg>
);

/** The lesson's download button: its ring while it downloads (with ✕), then the downloaded mark. */
const Download: React.FC<{ k: number; pop: number }> = ({ k, pop }) => {
  if (k <= 0) return null;
  const r = 50 - 2.6 * 2;
  const c = 2 * Math.PI * r;
  return (
    <div style={{ position: "absolute", left: DL.x, top: DL.y, width: DL.w, height: DL.h, background: P.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {k < 1 ? (
        <>
          <svg width={32} height={32} viewBox="0 0 100 100" style={{ position: "absolute", left: (DL.w - 32) / 2, top: (DL.h - 32) / 2, transform: "rotate(-90deg)" }}>
            <circle cx={50} cy={50} r={r} fill="none" stroke={P.track} strokeWidth={2.6 * 3.4} />
            <circle cx={50} cy={50} r={r} fill="none" stroke={P.acc} strokeWidth={2.6 * 3.4} strokeLinecap="round" strokeDasharray={`${c * k} ${c}`} />
          </svg>
          <Icon d={["M6 6l12 12M18 6L6 18"]} size={12} color={P.acc} />
        </>
      ) : (
        <div style={{ transform: `scale(${1 + 0.22 * Math.sin(Math.min(1, pop) * Math.PI)})` }}>
          <Icon d={["M8 12.3l2.7 2.7L16 9.6"]} circle size={20} color={P.acc} />
        </div>
      )}
    </div>
  );
};

/** The query, typed a letter at a time where the field shows it. */
const Typed: React.FC<{ n: number }> = ({ n }) => {
  const q = QUERY.n as TextNode;
  const f = q.font;
  const text = Array.from(q.text).slice(0, n).join("");
  return (
    <div style={{ position: "absolute", left: q.x, top: q.y, width: q.w, height: q.h, lineHeight: `${q.h}px`, fontFamily: f.fontFamily, fontSize: f.fontSize, color: f.color, direction: "rtl", textAlign: "right", whiteSpace: "pre" }}>
      {text}
      <span style={{ display: "inline-block", width: 1.6, height: 20, marginInlineStart: 1, verticalAlign: "middle", background: P.acc }} />
    </div>
  );
};

export const Tour: React.FC = () => {
  const { T } = useFilm();
  const { t } = useStage();
  // download: tapped on «نزّل», the ring fills, then the mark
  const tapDl = T.download + 0.05;
  const dl = ramp(t, tapDl + 0.2, 1.35, ease.inOut);
  const dlPop = ramp(t, tapDl + 1.55, 0.35, ease.linear);
  // save: tapped on «واحفظ»
  const tapSave = T.save + 0.02;
  const saved = t >= tapSave + 0.06;
  const savePop = ramp(t, tapSave + 0.06, 0.32, ease.linear);
  // search: the page comes in (from the left, as Arabic pages are pushed), the query is typed, results arrive
  const push = ramp(t, T.search - 0.3, 0.5, ease.inOut);
  const query = Array.from((QUERY.n as TextNode).text).length;
  const typed = Math.floor(ramp(t, T.search + 0.3, 0.75, ease.linear) * query + (t > T.search + 0.3 ? 1 : 0));
  // the results arrive once the word is in
  const results = ramp(t, Math.max(T.questions + 0.05, T.search + 1.0), 0.45, ease.out);
  // home: the tab changes; play on the card that keeps your place
  const home = ramp(t, T.resume - 0.2, 0.3, ease.inOut);
  const tapPlay = T.stopped + 0.05;

  const lesson = (
    <div style={{ position: "absolute", inset: 0 }}>
      <Shot
        shot={saved ? SAVED : LESSON}
        mod={(_n: AnyNode, path: string) => (saved && within(path, SAVE.path) && path === SAVE.path ? { transform: `scale(${1 + 0.25 * Math.sin(savePop * Math.PI)})` } : undefined)}
      />
      <Download k={dl} pop={dlPop} />
      <Touch x={DL.x + DL.w / 2} y={DL.y + DL.h / 2} t={t} at={tapDl} dark />
      <Touch x={SAVE.n.x + SAVE.n.w / 2} y={SAVE.n.y + SAVE.n.h / 2} t={t} at={tapSave} dark />
    </div>
  );
  const search = (
    <div style={{ position: "absolute", inset: 0, background: P.bg }}>
      {typed < 1 ? (
        <Shot shot={SEARCH_EMPTY} />
      ) : (
        <>
          <Shot
            shot={SEARCH}
            mod={(_n, path) => {
              if (path === QUERY.path) return null;
              if (path === CLEAR.path) return { opacity: 1 };
              if (path === RESULTS) return { opacity: results, transform: `translateY(${(1 - results) * 14}px)` };
              return undefined;
            }}
          />
          <Typed n={typed} />
        </>
      )}
    </div>
  );
  return (
    <div style={{ position: "absolute", inset: 0, background: P.bg, overflow: "hidden" }}>
      {push < 1 && (
        <div style={{ position: "absolute", inset: 0, transform: `translateX(${push * 110}px)`, filter: push > 0 ? `brightness(${1 - 0.45 * push})` : undefined }}>
          {lesson}
        </div>
      )}
      {push > 0 && home < 1 && (
        <div style={{ position: "absolute", inset: 0, transform: `translateX(${-(1 - push) * 393}px)`, boxShadow: push < 1 ? "0 0 30px rgba(0,0,0,.5)" : undefined }}>
          {search}
        </div>
      )}
      {home > 0 && (
        <div style={{ position: "absolute", inset: 0, opacity: home }}>
          <Shot shot={HOME} />
          <Touch x={PLAY.x + PLAY.w / 2} y={PLAY.y + PLAY.h / 2} t={t} at={tapPlay} dark />
        </div>
      )}
    </div>
  );
};
