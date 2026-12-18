import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useVideoConfig } from "remotion";
import { DISPLAY, KITAB, LATIN, UI } from "../lib/fonts";
import { clamp, ease, lerp, ramp, soft, useStage } from "../lib/motion";
import { fakeComments } from "../parts/comments";
import { SpokenWords } from "../parts/Kinetic";
import type { Drive } from "../parts/LivePage";
import { type Box, domBox, PagePlane } from "../parts/Panel";
import { C } from "../theme";
import { useFilm } from "../v2/context";
import { ARRIVE, clock, noteDrive, Pointer, shadow, stroke } from "../v2/scenes/Study";
import { Obj, path, type Pose, World } from "../v2/world";
import type { Mashayikh } from "./plan";
import type { LessonSpec, MSpec } from "./spec";

// The lesson's window, told for the مشايخ: the film's lesson (spec.ts; the generic film's is سعد الخثلان's «(147) التعليق
// على كتاب لطائف الفوائد», whose beats are described here), playing the whole time. Since 2026-12 a lesson is watched or
// studied: the search's hit opens it studying (the player beside the tools: the transcript, the series, the notes…),
// and مساحتي's «متابعة» opens it watching (the player, the series beside it, the comments below).
//   «ويشاهدكم تشرحونه في الدقيقة نفسِها.»   the page rises on his video at 3:56; then his own voice, watched in the
//                                          player, his words lighting beneath it;
//   «ويقرأ كلامَكم مفرَّغًا بجواره.»         across to the transcript beside it: the line he just said;
//   «والتفريغ يُنشأ بالذكاء الاصطناعي…»       the transcript running on with the lesson;
//   «ويبحث فيه،»                           «يفقهه» typed into the transcript's search: only the lines that say it are left;
//   «وينتقل إلى أيِّ موضعٍ منه بلمسة.»       a tap on the 2:27 line's time: the list comes back there, the lesson jumps to it;
//   «ويدوّن فوائدَه على مواضعها،»            a tap on the line opens its toolbar: «ملاحظة», the note typed and saved, the
//                                          notes tool;
//   «ويحفظ ما يريد الرجوعَ إليه.»            the transcript again, the toolbar, «حفظ», the line's saved mark, the bookmarks;
//   «ويجد دروسَكم مرتّبةً في سلاسلها…»       the series tool: the book's lessons in order, this one in its place, the next;
//   «ثم يُكمل من حيث توقّف،»                 مساحتي in the same window, «متابعة الاستماع», the lesson again, watching.
// The demo account's own content (capture/setup_mashayikh.mjs); every page driven from `t` alone.

const F = 1800;
const K = 1500 / 1440;
const PAGE_W = 1440 * K;
const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
/** The film's pages (capture/pages.mjs, ids `<prefix>study` …) and the boxes it moves to, measured on them. */
const geometry = (prefix: string) => {
  const PAGE = `${prefix}study`;
  const SEARCH = `${prefix}study-search`;
  const NOTE_PAGE = `${prefix}study-note`;
  /** A tool's tab while `open` is the open tool (the open one shows its name, so the others sit elsewhere). */
  const tab = (tool: string, open: string) => centre(domBox(PAGE, `tab-${tool}@${open}`));
  return {
    PAGE,
    SEARCH,
    NOTE_PAGE,
    WATCH: `${prefix}watch`,
    RESUME: `${prefix}resume`,
    PLAYER: { study: domBox(PAGE, "player"), watch: domBox(`${prefix}watch`, "player") },
    PANEL: domBox(SEARCH, "tabs"), // the tool's panel below its tabs: the search's results drawn over it
    CARD: domBox(NOTE_PAGE, "card"),
    AT: {
      searchInput: centre(domBox(PAGE, "searchInput")),
      result: centre(domBox(SEARCH, "time")), // the note's line among the results: its time, which plays from there
      line: centre(domBox(PAGE, "lineText")), // the line's text: a tap opens its toolbar
      noteItem: centre(domBox(PAGE, "noteItem")),
      markItem: centre(domBox(PAGE, "markItem")),
      save: centre(domBox(NOTE_PAGE, "save")),
      notesFromTranscript: tab("notes", "transcript"),
      transcriptFromNotes: tab("transcript", "notes"),
      bookmarksFromTranscript: tab("bookmarks", "transcript"),
      playlistFromBookmarks: tab("playlist", "bookmarks"),
      study: centre(domBox(PAGE, "studyLink")), // the side menu's مساحتي
      resume: centre(domBox(`${prefix}resume`, "resumeButton")), // «متابعة الاستماع»
    },
  };
};
const GEO = new Map<string, ReturnType<typeof geometry>>();
const geo = (prefix: string) => GEO.get(prefix) ?? GEO.set(prefix, geometry(prefix)).get(prefix)!;

const WIN = { x: 0, y: 40, z: 0 };
const pt = (p: { x: number; y: number }) => ({ x: WIN.x + (p.x - 720) * K, y: WIN.y + (p.y - 450) * K, z: WIN.z });

type Lesson = Mashayikh["lesson"];

/** The lesson's video in a player box (output px), at the lesson time `clock` gives: one stretch of the film's copy
 *  per continuous run (`runs`: when each starts), so a jump in the lesson is a cut in the picture. */
export const LessonVideo: React.FC<{ lesson: LessonSpec; clock: (t: number) => number; runs: number[]; t: number; style?: React.CSSProperties }> = ({ lesson, clock: at, runs, t, style }) => {
  const { fps } = useVideoConfig();
  const from = runs.filter((r) => r <= t).pop() ?? runs[0];
  const file = at(from) + lesson.videoLead - lesson.video.from; // where in the file this run starts
  return (
    <Sequence key={from} from={Math.round(from * fps)} layout="none">
      <OffthreadVideo
        src={staticFile(lesson.video.file)}
        muted
        trimBefore={Math.max(0, Math.round(file * fps))}
        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", ...style }}
      />
    </Sequence>
  );
};

/** When the line is kept: «حفظ» pressed, its saved mark beside its time. */
const savedAt = (L: Lesson) => L.B.item + 0.2;

/** Which tool is open at `t`. */
const toolAt = (L: Lesson, t: number) =>
  t >= L.P.open ? "playlist" : t >= L.B.marks ? "bookmarks" : t >= L.B.back ? "transcript" : t >= L.A.notes ? "notes" : "transcript";

/** The transcript as the app keeps it while the lesson plays: the line being said marked (aria-current="time") and
 *  centred in its list, gliding (0.45 s) to the next as it begins. From the tap on (`pin`), the list stays on the
 *  tapped line while the mark moves on with the lesson: the hand works on that line. */
const follow = (box: HTMLElement | null, lessonTime: number, pin?: HTMLElement | null) => {
  if (!box || box.offsetParent === null) return;
  const segs = [...box.querySelectorAll<HTMLElement>('[data-transcript-target="segment"]')];
  let at = -1;
  segs.forEach((s, i) => { if (Number(s.dataset.startTime) <= lessonTime) at = i; });
  if (at < 0) return;
  segs.forEach((s, i) => {
    if (i === at) s.setAttribute("aria-current", "time");
    else s.removeAttribute("aria-current");
    s.style.transition = "none";
  });
  const middle = (s: HTMLElement) => s.offsetTop - box.offsetTop - box.clientHeight / 2 + s.offsetHeight / 2;
  box.style.scrollBehavior = "auto";
  if (pin) {
    box.scrollTop = Math.round(middle(pin));
    return;
  }
  const glide = at > 0 ? ease.inOut(clamp((lessonTime - Number(segs[at].dataset.startTime)) / 0.45)) : 1;
  box.scrollTop = Math.round(at > 0 ? lerp(middle(segs[at - 1]), middle(segs[at]), glide) : middle(segs[at]));
};

/** The tools, switched as the app switches them, and the open one named in the study bar. */
const showTool = (doc: Document, tool: string) => {
  const tabs = doc.getElementById("media-tool-tab-transcript")?.closest<HTMLElement>('[data-controller~="tabs"]');
  if (tabs) {
    const on = (tabs.dataset.tabsActiveTabClass ?? "").split(" ").filter(Boolean);
    const off = (tabs.dataset.tabsInactiveTabClass ?? "").split(" ").filter(Boolean);
    tabs.querySelectorAll<HTMLElement>('[data-tabs-target="tab"]').forEach((el) => {
      const is = el.dataset.tabsId === tool;
      on.forEach((c) => el.classList.toggle(c, is));
      off.forEach((c) => el.classList.toggle(c, !is));
      el.setAttribute("aria-selected", String(is));
    });
    tabs.querySelectorAll<HTMLElement>('[data-tabs-target="panel"]').forEach((el) => {
      const is = el.dataset.tabsId === tool;
      el.classList.toggle("hidden", !is);
      el.hidden = !is;
    });
  }
  const title = doc.querySelector<HTMLElement>('[data-media-mode-target="toolTitle"]');
  const label = doc.getElementById(`media-tool-tab-${tool}`)?.getAttribute("aria-label");
  if (title && label && title.textContent?.trim() !== label) title.textContent = label;
  const synced = doc.querySelector<HTMLElement>('[data-media-mode-target="synced"]');
  if (synced) synced.hidden = tool !== "transcript";
};

/** The series tool: the book's lessons in order, the list moving on from this lesson toward the next (`k`, 0→1):
 *  this lesson low in what the camera sees of the list (page y 700), then above its middle (520), the next below it. */
const seriesScroll = (current: HTMLElement | null, k: number) => {
  let box = current?.parentElement ?? null;
  while (box && box.scrollHeight <= box.clientHeight + 4) box = box.parentElement;
  if (!box || !current) return;
  box.style.scrollBehavior = "auto";
  const top = box.getBoundingClientRect().top;
  const at = current.getBoundingClientRect().top - top + box.scrollTop; // in the list
  box.scrollTop = Math.round(at + top + current.offsetHeight / 2 - lerp(700, 520, k));
};

/** The lesson's page, studying: its transcript following the lesson, the search typed, its tools, the line's toolbar. */
const lessonDrive = (L: Lesson, at: (t: number) => number, t: number, QUERY: string): Drive => ({ doc, q }) => {
  fakeComments(doc);
  const tool = toolAt(L, t);
  showTool(doc, tool);
  // from the tap on, the list stays on the note's line
  follow(q("segments"), at(t), t >= L.X.jump ? q("line") : null);
  // focus is a property of the render tab, not of the frame: nothing on the page is focused, and what should look
  // focused is drawn so
  (doc.activeElement as HTMLElement | null)?.blur?.();

  // the transcript's search field: the word typed into it, cleared by the tap
  const input = doc.querySelector<HTMLInputElement>('[data-transcript-target="searchInput"]');
  if (input) {
    const n = Math.round(Array.from(QUERY).length * ramp(t, L.X.typeFrom, L.X.typeTo - L.X.typeFrom, ease.linear));
    const typing = t >= L.X.focus && t < L.X.tap;
    input.value = typing ? Array.from(QUERY).slice(0, n).join("") : "";
    input.style.outline = "none";
    input.style.borderColor = typing ? "var(--color-primary)" : "";
    input.style.boxShadow = typing ? "0 0 0 2px color-mix(in oklab, var(--color-primary) 20%, transparent)" : "";
  }

  // the line's toolbar, opened over it as the app opens it (a modal, transparent on desktops), offering the note,
  // then the bookmark
  const bar = doc.getElementById("transcript-segment-actions-dialog") as HTMLDialogElement | null;
  const second = t >= L.B.back;
  const open = (t >= L.A.menu && t < L.A.menuClose + 0.12) || (t >= L.B.menu && t < L.B.menuClose + 0.12);
  if (bar) {
    if (bar.open && !bar.matches(":modal")) bar.close(); // the snapshot keeps it open in place
    if (open && !bar.open) bar.showModal();
    if (!open && bar.open) bar.close();
    const k = ramp(t, second ? L.B.menu : L.A.menu, 0.16) * (1 - ramp(t, second ? L.B.menuClose : L.A.menuClose, 0.12));
    bar.style.opacity = String(k);
    bar.style.transform = `scale(${lerp(0.94, 1, k)})`;
    bar.style.transformOrigin = "bottom center";
    // the line is not kept yet: the toolbar offers «حفظ», with the empty icon (the demo account's bookmark is already
    // there, so the snapshot says «محفوظ»)
    const mark = bar.querySelector<HTMLElement>('[data-transcript-segment-menu-action="bookmark"]');
    const markLabel = bar.querySelector<HTMLElement>('[data-transcript-segment-menu-target="bookmarkLabel"]');
    if (mark && markLabel) markLabel.textContent = mark.dataset.addShortLabel ?? markLabel.textContent;
    mark?.setAttribute("aria-checked", "false");
    bar.querySelector('[data-transcript-segment-menu-target="bookmarkAddIcon"]')?.classList.remove("hidden");
    bar.querySelector('[data-transcript-segment-menu-target="bookmarkRemoveIcon"]')?.classList.add("hidden");
    bar.querySelector<HTMLElement>('[data-transcript-segment-menu-action="note"]')?.classList.toggle("bg-muted", t > L.A.item - 0.25 && t < L.A.menuClose + 0.12);
    mark?.classList.toggle("bg-muted", t > L.B.item - 0.25 && t < L.B.menuClose + 0.12);
  }
  q("line")?.querySelector("[data-transcript-segment-menu-trigger]")?.setAttribute("aria-expanded", String(open));
  // the saved mark beside the line's time, once it is kept
  const saved = q("saved");
  if (saved) saved.hidden = t < savedAt(L);
  // the series, moving on from this lesson to the next
  if (tool === "playlist") seriesScroll(q("current"), ease.inOut(ramp(t, L.P.scrollFrom, L.P.scrollTo - L.P.scrollFrom, ease.linear)));
};

/** The search's results in the transcript's panel: the lines that say «يفقهه»; the 2:27 line's time pressed. */
const searchDrive = (L: Lesson, t: number, QUERY: string): Drive => ({ doc, q }) => {
  const input = q("searchInput") as HTMLInputElement | null;
  if (input) {
    input.value = QUERY;
    input.style.outline = "none";
    input.style.borderColor = "var(--color-primary)";
    input.style.boxShadow = "0 0 0 2px color-mix(in oklab, var(--color-primary) 20%, transparent)";
  }
  (doc.activeElement as HTMLElement | null)?.blur?.();
  const saved = q("saved"); // not kept yet
  if (saved) saved.hidden = true;
  const time = q("time");
  if (time) time.style.transform = `scale(${1 - 0.08 * clamp(1 - Math.abs(t - L.X.tap) / 0.09)})`;
};

/** The lesson's page, watching, as «متابعة» opens it: the comments rewritten (the films never show real viewers' words). */
const watchDrive: Drive = ({ doc }) => fakeComments(doc);

/** مساحتي: «تابع التعلم» at the minute the lesson was left; «متابعة الاستماع» pressed. */
const studyDrive = (L: Lesson, left: number, t: number, duration: number): Drive => ({ q }) => {
  const button = q("resumeButton");
  if (button) button.style.transform = `scale(${1 - 0.06 * clamp(1 - Math.abs(t - L.C.click) / 0.09)})`;
  const resume = q("resume");
  const label = resume && [...resume.querySelectorAll<HTMLElement>("span")].find((s) => s.children.length === 0 && /من/.test(s.textContent ?? "") && /\d+:\d+/.test(s.textContent ?? ""));
  if (label) label.textContent = (label.textContent ?? "").replace(/\d+:\d+(:\d+)?/, clock(left));
  const bar = q("progress");
  if (bar instanceof HTMLProgressElement) bar.value = (left / duration) * 100;
  else {
    const fill = bar?.firstElementChild as HTMLElement | null;
    if (fill) fill.style.width = `${((left / duration) * 100).toFixed(3)}%`;
  }
};

/** His answer under the player: the transcript's line as a card, its words lighting up as he says them. */
const VoiceCard: React.FC<{ t: number; k: number; spec: MSpec }> = ({ t, k, spec }) => {
  const { W, u, tl } = useFilm();
  if (k <= 0.001) return null;
  const words = tl.words("@sheikh");
  const shown = spec.vo["@sheikh"].caption.split(" ");
  return (
    <div
      style={{
        position: "absolute", left: W / 2 - 480 * u, width: 960 * u, top: 1120 * u, boxSizing: "border-box", padding: `${32 * u}px ${44 * u}px ${38 * u}px`,
        borderRadius: 30 * u, background: "#fff", opacity: soft(k), transform: `translateY(${(1 - k) * 40 * u}px)`,
        boxShadow: `0 0 0 ${2 * u}px rgba(50,185,180,0.45), 0 0 ${40 * u}px rgba(50,185,180,0.22), 0 ${30 * u}px ${70 * u}px rgba(20,60,50,0.22)`,
      }}
    >
      <div dir="rtl" style={{ display: "flex", alignItems: "center", gap: 14 * u, marginBottom: 14 * u, whiteSpace: "nowrap" }}>
        <span style={{ fontFamily: LATIN, fontWeight: 700, fontSize: 30 * u, color: C.primary, padding: `${2 * u}px ${12 * u}px`, borderRadius: 10 * u, background: "rgba(50,185,180,0.15)" }}>{spec.lesson.hitLabel}</span>
        <span style={{ fontFamily: UI, fontWeight: 600, fontSize: 28 * u, color: C.ink }}>{spec.lesson.speaker}</span>
        <span style={{ fontFamily: UI, fontSize: 25 * u, color: C.sub, overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>· {spec.lesson.title}</span>
      </div>
      <div dir="rtl" style={{ fontFamily: KITAB, fontSize: 46 * u, lineHeight: 1.72, display: "flex", flexWrap: "wrap", columnGap: "0.27em" }}>
        {words.map((w, i) => {
          const now = t >= w.at - 0.03 && t < w.end + 0.12;
          const said = t >= w.at - 0.03;
          return (
            <span key={i} style={{ color: now ? C.primary : said ? C.ink : "#a9b8b5", background: now ? "rgba(50,185,180,0.17)" : "transparent", borderRadius: 8 * u, padding: `0 ${4 * u}px`, margin: `0 ${-4 * u}px` }}>
              {shown.length === words.length ? shown[i] : w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const LessonM: React.FC<{ m: Mashayikh }> = ({ m }) => {
  const { t } = useStage();
  const { W, H, u, tl, text } = useFilm();
  const L = m.lesson;
  if (t < L.from || t > L.to + 0.45) return null;
  const left = m.clock(L.C.nav);
  const { PAGE, SEARCH, NOTE_PAGE, WATCH, RESUME, PANEL, CARD, PLAYER, AT } = geo(m.spec.prefix);

  /** The camera with page point (px, py) at the frame's middle across and `sy` (px from the top) down, seen at `s`. */
  const put = (px: number, py: number, s: number, sy: number, extra: Partial<Pose> = {}): Partial<Pose> => {
    const p = pt({ x: px, y: py });
    return { x: p.x, y: p.y - (sy * u - H / 2) / s, z: p.z, s, focus: p.z, rx: 0, ry: 0, rz: 0, ...extra };
  };
  const centreOf = (b: Box) => centre(b);
  const studyPlayer = centreOf(PLAYER.study);
  const watchPlayer = centreOf(PLAYER.watch);
  // the player while studying (596 px wide: 1.7 fills the frame's width), and while watching (715 px)
  const player = (s: number, sy: number, extra: Partial<Pose> = {}) => put(studyPlayer.x, studyPlayer.y, s, sy, extra);
  const watching = (s: number, sy: number, extra: Partial<Pose> = {}) => put(watchPlayer.x, watchPlayer.y, s, sy, extra);
  // the tools' column (page x 61–655): `py` at screen y 1110, below the words at the top
  const tools = (s: number, py: number, extra: Partial<Pose> = { ry: 1 }) => put(358, py, s, 1110, extra);
  const cam = path([
    { t: L.from, pose: player(1.49, 840, { ry: -4, rx: 1.5 }) },
    // his video at the frame's full width, room for his words beneath it
    { t: L.sheikh - 0.4, pose: player(1.7, 760, { ry: -0.5 }) },
    { t: L.sheikhEnd + 0.15, pose: player(1.76, 760, { ry: 0 }) },
    // «بجواره»: across to the transcript, the line he just said in the middle of its list
    { t: L.read + 0.9, pose: tools(1.7, 600, { ry: 1.5 }) },
    { t: L.X.cursorIn - 0.1, pose: tools(1.72, 420), hold: true }, // the search field, the list below it
    { t: L.X.results + 0.5, pose: tools(1.74, 415) }, // the lines that say it
    { t: L.X.tap + 0.08, pose: tools(1.74, 415), hold: true }, // still while the 2:27 line's time is tapped
    // back out: the line marked, the lesson jumped to it
    { t: L.X.tap + 0.9, pose: put(668, 420, 1.0, 1110, { ry: -0.5 }) },
    { t: Math.max(L.X.tap + 1.15, L.A.trig - 0.7), pose: put(665, 420, 1.02, 1110, { ry: -0.5 }), hold: true },
    { t: L.A.trig - 0.15, pose: tools(1.7, 520) }, // the line, where its toolbar opens above it
    { t: L.A.item + 0.05, pose: tools(1.7, 520), hold: true },
    { t: L.A.modal + 0.9, pose: put(CARD.x + CARD.w / 2, CARD.y + CARD.h / 2, 1.75, 1110, { ry: 0 }) }, // the note's dialog
    { t: L.A.save + 0.08, pose: put(CARD.x + CARD.w / 2 - 2, CARD.y + CARD.h / 2 - 2, 1.77, 1110, { ry: 0 }), hold: true },
    { t: L.A.notesClick - 0.12, pose: tools(1.72, 420), hold: true }, // the tabs
    { t: L.A.notes + 0.6, pose: tools(1.8, 380) }, // the note, kept on its line
    { t: L.B.backClick - 0.1, pose: tools(1.74, 420), hold: true },
    { t: L.B.trig - 0.15, pose: tools(1.7, 520) },
    { t: L.B.item + 0.1, pose: tools(1.7, 520), hold: true }, // still while the line and «حفظ» are tapped
    { t: L.B.marksClick + 0.05, pose: tools(1.72, 420), hold: true },
    { t: L.B.marks + 0.7, pose: tools(1.8, 380) }, // the bookmark, kept
    { t: L.P.click + 0.05, pose: tools(1.75, 400), hold: true },
    { t: L.P.scrollTo + 0.1, pose: tools(1.8, 450, { ry: 0.5 }) }, // the series, this lesson and the next
    { t: L.C.navClick - 0.12, pose: put(1150, 340, 1.5, 1110, { ry: -0.5 }), hold: true }, // the side menu's مساحتي
    { t: L.C.click - 0.1, pose: put(1060, 400, 1.45, 1110, { ry: -1 }) }, // «تابع التعلم», «متابعة الاستماع»
    { t: L.C.back + 0.8, pose: watching(1.3, 980, { ry: -1 }) }, // the lesson again, watching
    { t: L.to + 0.45, pose: watching(1.26, 980, { ry: -1.5 }) },
  ])(t);

  const moves = [
    { at: L.X.focus, to: AT.searchInput },
    { at: L.X.tap, to: AT.result },
    { at: L.A.trig, to: AT.line },
    { at: L.A.item, to: AT.noteItem },
    { at: L.A.save, to: AT.save },
    { at: L.A.notesClick, to: AT.notesFromTranscript },
    { at: L.B.backClick, to: AT.transcriptFromNotes },
    { at: L.B.trig, to: AT.line },
    { at: L.B.item, to: AT.markItem },
    { at: L.B.marksClick, to: AT.bookmarksFromTranscript },
    { at: L.P.click, to: AT.playlistFromBookmarks },
    { at: L.C.navClick, to: AT.study },
    { at: L.C.click, to: AT.resume },
  ];
  const clicks = moves.map((mv) => mv.at);
  const cursor = stroke(pt({ x: 330, y: 300 }), moves.map((mv) => ({ at: mv.at - ARRIVE, to: pt(mv.to) })), t);
  const cursorOpacity = ramp(t, L.X.cursorIn, 0.2) * (1 - ramp(t, L.C.click + 0.55, 0.3));
  const press = (at: number) => clamp(1 - Math.abs(t - at) / 0.09);
  const cursorPress = Math.max(...clicks.map(press));
  const lastClick = clicks.filter((c) => c <= t).pop();
  const ripple = lastClick === undefined ? 1 : clamp((t - lastClick) / 0.45);

  const rise = ease.outQuint(ramp(t, L.from, 0.9, ease.linear));
  const out = ramp(t, L.to - 0.1, 0.45);
  const dim = ramp(t, L.A.modal, 0.2) * (1 - ramp(t, L.A.modalClose, 0.18));
  const card = ease.out(ramp(t, L.A.modal, 0.25, ease.linear)) * (1 - ease.inOut(ramp(t, L.A.modalClose, 0.18, ease.linear)));
  const away = ramp(t, L.C.nav, 0.3) * (1 - ramp(t, L.C.back, 0.3));
  // under مساحتي, once it covers the window, the lesson's page is watching: «متابعة» opens it so
  const watchingNow = t >= L.C.nav + 0.3;
  const results = ramp(t, L.X.results, 0.18) * (1 - ramp(t, L.X.back, 0.22));
  const voice = ramp(t, L.sheikh - 0.45, 0.5, ease.outQuint) * (1 - ramp(t, L.read - 0.35, 0.4));
  const lift = { y: (1 - rise) * 120, z: -(1 - rise) * 160 };
  const cardAt = pt(centre(CARD));
  const panelAt = pt(centre(PANEL));

  // the words at the top: each line as it is said (his own words are under the player instead)
  const heads = [
    { id: "search_3", from: tl.S("search_3"), to: L.sheikh, size: 64 },
    { id: "read", from: tl.S("read"), to: L.ai, size: 66 },
    { id: "ai", from: L.ai, to: tl.S("find_1"), size: 54 },
    { id: "find_1", from: tl.S("find_1"), to: tl.S("find_2"), size: 70 },
    { id: "find_2", from: tl.S("find_2"), to: tl.S("study_1"), size: 66 },
    { id: "study_1", from: tl.S("study_1"), to: tl.S("study_2"), size: 66 },
    { id: "study_2", from: tl.S("study_2"), to: tl.S("series"), size: 66 },
    { id: "series", from: tl.S("series"), to: tl.S("resume_1"), size: 60 },
    { id: "resume_1", from: tl.S("resume_1"), to: Infinity, size: 66 },
  ];
  const cur = heads.filter((h) => t >= h.from - 0.25).pop();
  const scrim = ramp(t, L.from + 0.1, 0.4) * (1 - out);
  const heading = text && cur ? { ...cur, k: ramp(t, cur.from - 0.15, 0.3) * (1 - ramp(t, cur.to - 0.55, 0.3)) * (1 - out) } : null;
  const runs = [L.from, L.X.jump, L.C.back];
  // the AI line runs to four lines: the fade behind the words reaches further down while it is up
  const aiLines = ramp(t, L.ai - 0.4, 0.4) * (1 - ramp(t, tl.S("find_1") - 0.5, 0.4));
  const video = (box: Box) => (
    <div style={{ position: "absolute", left: box.x * K, top: box.y * K, width: box.w * K, height: box.h * K, borderRadius: 12 * K, overflow: "hidden", background: "#000" }}>
      <LessonVideo lesson={m.spec.lesson} clock={m.clock} runs={runs} t={t} />
    </div>
  );

  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <World cam={cam} W={W} H={H} f={F}>
        <Obj x={WIN.x} y={WIN.y + lift.y} z={WIN.z + lift.z} w={PAGE_W} h={900 * K} opacity={soft(rise)} flat>
          <div style={{ position: "relative", borderRadius: 22, overflow: "hidden", boxShadow: shadow, background: "#fff" }}>
            {watchingNow ? (
              <PagePlane id={WATCH} width={PAGE_W} drive={watchDrive}>
                {video(PLAYER.watch)}
              </PagePlane>
            ) : (
              <PagePlane id={PAGE} width={PAGE_W} drive={lessonDrive(L, m.clock, t, m.spec.find)}>
                {video(PLAYER.study)}
                {dim > 0.001 && <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${(0.4 * dim).toFixed(3)})` }} />}
              </PagePlane>
            )}
            {away > 0.001 && (
              <div style={{ position: "absolute", inset: 0, opacity: away }}>
                <PagePlane id={RESUME} width={PAGE_W} drive={studyDrive(L, left, t, m.spec.lesson.duration)} />
              </div>
            )}
          </div>
        </Obj>
        {results > 0.001 && (
          // the search's results, over the panel where the app shows them
          <Obj x={panelAt.x} y={panelAt.y + lift.y} z={panelAt.z + lift.z + 1} w={PANEL.w * K} h={PANEL.h * K} opacity={results} flat>
            <PagePlane id={SEARCH} width={PAGE_W} clip={PANEL} drive={searchDrive(L, t, m.spec.find)} />
          </Obj>
        )}
        {card > 0.001 && (
          <Obj x={cardAt.x} y={cardAt.y + lift.y} z={cardAt.z + lift.z} w={CARD.w * K} h={CARD.h * K} s={lerp(0.96, 1, card)} opacity={card} flat>
            <PagePlane id={NOTE_PAGE} width={PAGE_W} clip={CARD} radius={24 * K} drive={noteDrive(L, t, m.spec.note)} style={{ boxShadow: "0 30px 80px rgba(0,0,0,0.25), 0 10px 24px rgba(0,0,0,0.12)" }} />
          </Obj>
        )}
        {cursorOpacity > 0.001 && (
          <>
            {lastClick !== undefined && ripple < 1 && (
              <Obj x={cursor.x} y={cursor.y} z={cursor.z + 3} w={60} h={60} opacity={(1 - ripple) * 0.55 * cursorOpacity} flat>
                <div style={{ width: 60, height: 60, borderRadius: "50%", border: `2.5px solid ${C.accent}`, transform: `scale(${lerp(0.2, 1, ease.out(ripple))})` }} />
              </Obj>
            )}
            <Obj x={cursor.x + 8.5 * 1.3} y={cursor.y + 12 * 1.3} z={cursor.z + 5} w={17} h={24} s={1.3 * (1 - 0.14 * cursorPress)} opacity={cursorOpacity} flat>
              <Pointer />
            </Obj>
          </>
        )}
      </World>
      <VoiceCard t={t} k={voice} spec={m.spec} />
      {text && scrim > 0.001 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: lerp(360, 470, aiLines) * u, opacity: scrim, background: "linear-gradient(to bottom, rgba(237,243,239,0.95) 0%, rgba(237,243,239,0.9) 62%, rgba(237,243,239,0) 100%)" }} />
      )}
      {heading && heading.k > 0.001 && (
        <div style={{ position: "absolute", left: W * 0.07, right: W * 0.07, top: 140 * u, textAlign: "center", fontFamily: DISPLAY, fontSize: heading.size * u, color: C.ink, opacity: heading.k, lineHeight: 1.32 }}>
          <SpokenWords words={tl.words(heading.id)} t={t} rtl />
        </div>
      )}
    </AbsoluteFill>
  );
};
