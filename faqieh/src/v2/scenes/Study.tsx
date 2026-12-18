import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useVideoConfig } from "remotion";
import { DISPLAY } from "../../lib/fonts";
import { clamp, ease, lerp, ramp, soft, useStage } from "../../lib/motion";
import { fakeComments } from "../../parts/comments";
import { SpokenWords } from "../../parts/Kinetic";
import type { Drive } from "../../parts/LivePage";
import { type Box, domBox, PagePlane } from "../../parts/Panel";
import { C } from "../../theme";
import { useFilm } from "../context";
import { PACE } from "../pace";
import type { Times } from "../times";
import { Obj, path, type Pose, World } from "../world";

// Studying on Faqieh, all of it on one lesson's page, in one window: مصطفى العدوي's Friday sermon «وقل رب زدني علما»
// (media 199044; until 2026-11-14 عبدالسلام الشويعر's «كيفية البدء في طلب العلم»: the owner asked for scholars from
// more than one country), the real video playing in Faqieh's player. Since 2026-12 the page has two modes (faqieh-web-app
// #555/#558): watching (the player, the series beside it under «ابدأ الدراسة», the comments) and studying (the player
// and the tools sharing the width, the study bar above the tools); the film shows the switch (owner, 2026-12-05).
//   «شاهِد الدروس»            the page, watching, the lesson playing; «ابدأ الدراسة» is clicked as the line ends and the
//                             page morphs into studying as the app does: the player glides into its new place while the
//                             rest fades through. The transcript follows the lesson: the 6:31 line («…إن الله أمر
//                             بالاستزادة من العلم فقال: وقل ربي زدني علما، ولم يقل: وقل رب زدني مالا») is the one being
//                             said, centred in its list, for the whole section (to 6:50).
//   «ودوِّن فوائدك»           the camera comes in to the transcript: a tap on the line's text opens its toolbar over it,
//                             «ملاحظة», the app's note dialog over the page, the note typed and saved; the notes tool,
//                             the note kept on its line;
//   «ولخِّص الدرس في كُنّاشتك» the notebook (الكُنَّاشة): a short summary typed into it, and its autosave tick.
//   «واحفظ المواضع المهمة»   the transcript again, the line's toolbar, «حفظ»: the saved mark beside its time; the
//                             bookmarks tool with the line kept;
//   «وتابع من حيث توقفت»     the side menu's مساحتي, in the same window: «تابع التعلّم» at the minute the lesson was left;
//                             «متابعة الاستماع», and the lesson is back, watching, playing on from there.
// What the page shows is the demo account's real content (capture/setup_study.mjs). The cursor moves like a hand that
// knows where it is going: one quick, slightly curved stroke to each target, the click on arrival, stillness between;
// and the camera is still whenever the hand clicks, so nothing moves under it. (The app's toasts are at the page's top,
// out of the shot: the tools show what was kept.)
// Every page is driven from `t` alone (frames render in parallel tabs).

const F = 1800;
const K = 1500 / 1440; // page CSS px → world px
const PAGE_W = 1440 * K;
export const NOTE = "«وقل رب زدني علمًا»، ولم يقل: زدني مالًا."; // the demo account's note (capture/setup_study.mjs)
const NOTEBOOK = {
  // the demo account's notebook for the lesson (capture/setup_study.mjs)
  title: "وقل رب زدني علمًا",
  points: ["لا يستوي الذين يعلمون والذين لا يعلمون.", "العلماء ورثة الأنبياء؛ ورثوا العلم.", "بالعلم يُصحَّح المعتقد، ويُعرف الحلال والحرام."],
};
// The English film's student writes in English: the same note and notebook, in the words an English speaker would use.
// The pages keep the account's markup (dir="auto"), so they lay the English out as the app does.
const NOTE_EN = "“My Lord, increase me in knowledge”, not in wealth.";
const NOTEBOOK_EN = {
  title: "My Lord, increase me in knowledge",
  points: ["Those who know and those who do not are not equal.", "Scholars are the heirs of the prophets: they inherited knowledge.", "Knowledge sets belief right and teaches what is lawful."],
};
// The account's other words, listed among مساحتي's recent items: the مشايخ film's note, the earlier study notebook
const OTHER_EN: [string, string][] = [
  ["من علامات إرادة الله بالعبد الخير: أن يوفّقه للفقه في الدين.", "A sign that Allah wills good for someone: He gives him understanding of the religion."],
  ["آفة العلم التسويف؛ فبادِر ولا تؤجِّل.", "Procrastination is the bane of knowledge: start now."],
  [
    "كيفية البدء في طلب العلم • ابحث عمّن يأخذ بيدك من أهل العلم. • استرشِد بمن سبقك؛ فما خاب من استشار. • بادِر ولا تُسوِّف؛ فآفة العلم التسويف.",
    "How to begin seeking knowledge • Find a scholar to take you by the hand. • Consult those who went before you. • Start now: procrastination is the bane of knowledge.",
  ],
];
const one = (s: string) => s.replace(/\s+/g, " ").trim();
const ENGLISH = new Map<string, string>([
  [NOTE, NOTE_EN],
  ...NOTEBOOK.points.map((p, i) => [p, NOTEBOOK_EN.points[i]] as [string, string]),
  // مساحتي's line for the notebook: its text run together
  [`${NOTEBOOK.title} • ${NOTEBOOK.points.join(" • ")}`, `${NOTEBOOK_EN.title} • ${NOTEBOOK_EN.points.join(" • ")}`],
  ...OTHER_EN,
].map(([a, b]) => [one(a), b]));
/** The account's words on a page in English, once per page: every text in `root` that is one of them, whole. */
const inEnglish = (root: HTMLElement | null, words: Map<string, string> = ENGLISH) => {
  if (!root || root.dataset.filmEnglish) return;
  root.dataset.filmEnglish = "1";
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  texts.forEach((node) => {
    const en = words.get(one(node.data));
    if (en !== undefined) node.data = en;
  });
};

// The pieces, in page CSS px, measured as the film renders them (capture/pages.mjs measures without a scrollbar)
const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
/** The pieces for the film's language. The English pages are mirror images of the Arabic ones and shown mirrored back
 *  (World mirror, see Room), so in the world everything is placed in the Arabic page's frame: an English box is
 *  turned into that frame (where its labels' widths differ, the cursor still lands on its centre). What is drawn
 *  inside a page (the playing video, a clip) is in the page's own frame. */
const geometry = (en: boolean) => {
  const page = (id: string) => (en ? `${id}-en` : id);
  const own = (id: string, name: string) => domBox(page(id), name);
  const world = (id: string, name: string): Box => {
    const b = own(id, name);
    return en ? { ...b, x: 1440 - b.x - b.w } : b;
  };
  /** A tool's tab while `open` is the open tool (the open one shows its name, so the others sit elsewhere). */
  const tab = (tool: string, open: string) => centre(world("media-study", `tab-${tool}@${open}`));
  const body = world("media-study", "body@notebook");
  // the bar's words sit at its start (the right in Arabic: in the world's Arabic frame, for both languages)
  const atTitle = (b: Box) => ({ x: b.x + b.w * 0.74, y: b.y + b.h / 2 });
  return {
    page,
    PLAYER: { watch: own("media-watch", "player"), study: own("media-study", "player") },
    CARD: world("media-study-note", "card"), // the note dialog's card, where the app centres it
    CARD_CLIP: own("media-study-note", "card"),
    AT: {
      entry: atTitle(world("media-watch", "entry")), // «ابدأ الدراسة», on its words
      line: centre(world("media-study", "lineText")), // the 6:31 line's text: a tap opens its toolbar
      noteItem: centre(world("media-study", "noteItem")),
      markItem: centre(world("media-study", "markItem")),
      save: centre(world("media-study-note", "save")),
      editor: { x: body.x + body.w / 2, y: body.y + 230 }, // the notebook's editor, below the text
      notesFromTranscript: tab("notes", "transcript"),
      notebookFromNotes: tab("notebook", "notes"),
      transcriptFromNotebook: tab("transcript", "notebook"),
      bookmarksFromTranscript: tab("bookmarks", "transcript"),
      study: centre(world("media-study", "studyLink")), // the side menu's مساحتي
      resume: centre(world("study", "resumeButton")), // «متابعة الاستماع»
    },
  };
};
const GEO = { ar: geometry(false), en: geometry(true) };
const CLIP = { file: "video/lesson-199044-375.mp4", from: 375 }; // the sermon from 6:15 to 7:00 (public/video)
const NEXT_LINE = 391.5; // the transcript moves on from the 6:09 line to the 6:31 line
const DURATION = 2240; // the sermon's length (37:20)
// The switch between watching and studying, as the site runs it on desktops (media_study.css): the player moves and
// resizes into its new place over 440 ms on cubic-bezier(0.32, 0.72, 0, 1); around it the page fades out in 120 ms
// and the new view rises in (opacity, 0.75rem) over 300 ms from 80 ms; the site's bar and rail stay. In picture time
// (pace.ts) each of these is PACE times as long.
const MORPH = 0.44 * PACE;
const bezier = (x1: number, y1: number, x2: number, y2: number) => (x: number) => {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const at = (a: number, b: number, u: number) => 3 * a * u * (1 - u) * (1 - u) + 3 * b * u * u * (1 - u) + u * u * u;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (at(x1, x2, mid) < x) lo = mid;
    else hi = mid;
  }
  return at(y1, y2, (lo + hi) / 2);
};
const MODE_EASE = bezier(0.32, 0.72, 0, 1);
/** The site's bar and its side menu (page px): they stay put while the page between them changes. */
const CHROME = [
  { x: 0, y: 0, w: 1440, h: 104 },
  { x: 1284, y: 104, w: 156, h: 796 },
];

// the window in the world (its centre); a point on it, from page CSS px
const WIN = { x: 0, y: 40, z: 0 };
const pt = (p: { x: number; y: number }) => ({ x: WIN.x + (p.x - 720) * K, y: WIN.y + (p.y - 450) * K, z: WIN.z });
const look = (at: { x: number; y: number; z: number }, s: number, extra: Partial<Pose> = {}): Partial<Pose> => ({ x: at.x, y: at.y, z: at.z, s, focus: at.z, rx: 0, ry: 0, rz: 0, ...extra });

/** Every beat, from the five narration parts. */
export const studyBeats = (T: Times) => {
  const S0 = T.watch;
  const S1 = T.study;
  const SN = T.notebook;
  const S2 = T.study2;
  const S3 = T.study3;
  const entry = T.watchEnd + 0.15; // «ابدأ الدراسة», as «شاهِد الدروس» ends
  return {
    from: S0 - 1.3, // the speakers have gone: nothing is ever seen through anything else
    // the lesson plays, watching; its transcript reaches the 6:31 line just after «شاهِد الدروس» (seen once studying)
    W: { next: S0 + 0.75, cursorIn: entry - 0.9, entry, morph: entry + 0.06, morphEnd: entry + 0.06 + MORPH },
    A: {
      line: S1 - 1.0, bar: S1 - 0.93, item: S1 - 0.5, barClose: S1 - 0.42, modal: S1 - 0.36,
      typeFrom: S1 + 0.05, typeTo: S1 + 1.35, save: S1 + 1.7, modalClose: S1 + 1.8, notesClick: S1 + 2.45, notes: S1 + 2.52,
    },
    // the notebook, opened as «ولخِّص» is said: a click in the editor, the summary typed, then saved
    N: { tabClick: SN - 0.15, tab: SN - 0.08, focus: SN + 0.25, typeFrom: SN + 0.35, typeTo: S2 - 2.75, saving: S2 - 2.65, saved: S2 - 2.3 },
    // the transcript again; the toolbar closes as «حفظ» is pressed, and the saved mark appears beside the line's time
    B: {
      backClick: S2 - 1.65, back: S2 - 1.58, line: S2 - 1.05, bar: S2 - 0.98, item: S2 - 0.45, barClose: S2 - 0.4, saved: S2 - 0.25,
      marksClick: S2 + 0.75, marks: S2 + 0.82,
    },
    // مساحتي in the same window, then the lesson again, watching
    C: { navClick: S2 + 2.5, nav: S2 + 2.57, click: S3 + 0.12, back: S3 + 0.3 },
    to: T.devices - 0.45,
  };
};
type Beats = ReturnType<typeof studyBeats>;

/** Where the lesson is at `t`: playing on from 6:31.5, held while مساحتي is shown, then playing on from there. It
 *  plays at its real speed on screen while the film runs at its pace (pace.ts): the 29.97 fps clip sped up would
 *  land its frames unevenly on the film's 60 (2, 2, 1, 2, 1…) and judder. */
const lessonClock = (b: Beats, t: number) => {
  const left = NEXT_LINE + (b.C.nav - b.W.next) / PACE;
  if (t < b.C.nav) return NEXT_LINE + (t - b.W.next) / PACE;
  if (t < b.C.back) return left;
  return left + (t - b.C.back) / PACE;
};
/** A lesson time as the site writes it: m:ss, or h:mm:ss from an hour. */
export const clock = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`);

/** The transcript as the app keeps it while a lesson plays: the line being said marked (aria-current="time": the
 *  site tints it and draws a line on its start side) and centred in its list; when the next line begins, the mark
 *  moves to it and the list glides (0.45 s) to centre it. */
export const follow = (box: HTMLElement | null, lessonTime: number) => {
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
  const glide = at > 0 ? ease.inOut(clamp((lessonTime - Number(segs[at].dataset.startTime)) / 0.45)) : 1;
  const top = at > 0 ? lerp(middle(segs[at - 1]), middle(segs[at]), glide) : middle(segs[at]);
  box.style.scrollBehavior = "auto";
  box.scrollTop = Math.round(top);
};
export const followDrive = (lessonTime: number): Drive => ({ doc, q }) => {
  fakeComments(doc);
  follow(q("segments"), lessonTime);
};

/** Text typed so far: the first n characters of `root`'s text, in order; list items appear as their text begins. */
const typeOut = (root: HTMLElement, n: number) => {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  let left = n;
  texts.forEach((node) => {
    const chars = Array.from(node.data);
    if (left >= chars.length) left -= chars.length;
    else {
      node.data = chars.slice(0, left).join("");
      left = 0;
    }
  });
  root.querySelectorAll("li").forEach((li) => { if (!li.textContent) li.remove(); });
  root.querySelectorAll("ul, ol").forEach((list) => { if (!list.children.length) list.remove(); });
};

type Kept = HTMLElement & { filmHTML?: string; filmChars?: number; filmN?: number; filmText?: string };

/** Which tool is open at `t`. */
const toolAt = (b: Beats, t: number) =>
  t >= b.B.marks ? "bookmarks" : t >= b.B.back ? "transcript" : t >= b.N.tab ? "notebook" : t >= b.A.notes ? "notes" : "transcript";

/** The lesson's page while watching: the comments rewritten (the films never show real viewers' words). */
const watchDrive = (en: boolean): Drive => ({ doc }) => {
  fakeComments(doc);
  if (en) inEnglish(doc.body);
};

/** The lesson's page while studying: its tools, the line's toolbar and the notebook, as the app shows them at `t`. */
const lessonDrive = (b: Beats, t: number, en: boolean): Drive => ({ doc, q }) => {
  fakeComments(doc);
  if (en) {
    // the notebook's title too, but only there (the lesson's own title says the same words)
    inEnglish(q("notebookBody"), new Map([...ENGLISH, [NOTEBOOK.title, NOTEBOOK_EN.title]]));
    inEnglish(doc.body);
  }

  // the tools, switched as the app switches them, and the open one named in the study bar
  const tool = toolAt(b, t);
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
  follow(q("segments"), lessonClock(b, t));
  // focus is a property of the render tab, not of the frame (some tabs have it, some not): nothing on the page is
  // focused, and what should look focused is drawn so
  (doc.activeElement as HTMLElement | null)?.blur?.();

  // the line's toolbar, opened over it as the app opens it (a modal, transparent on desktops), offering the note,
  // then the bookmark; its line keeps a soft fill while it is open
  const bar = doc.getElementById("transcript-segment-actions-dialog") as HTMLDialogElement | null;
  const second = t >= b.B.back;
  const open = (t >= b.A.bar && t < b.A.barClose + 0.12) || (t >= b.B.bar && t < b.B.barClose + 0.12);
  if (bar) {
    if (bar.open && !bar.matches(":modal")) bar.close(); // the snapshot keeps it open in place
    if (open && !bar.open) bar.showModal();
    if (!open && bar.open) bar.close();
    const k = ramp(t, second ? b.B.bar : b.A.bar, 0.16) * (1 - ramp(t, second ? b.B.barClose : b.A.barClose, 0.12));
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
    bar.querySelector<HTMLElement>('[data-transcript-segment-menu-action="note"]')?.classList.toggle("bg-muted", t > b.A.item - 0.25 && t < b.A.barClose + 0.12);
    mark?.classList.toggle("bg-muted", t > b.B.item - 0.25 && t < b.B.barClose + 0.12);
  }
  q("trigger")?.setAttribute("aria-expanded", String(open));
  // the saved mark beside the line's time, once it is kept
  const saved = q("saved");
  if (saved) saved.hidden = t < b.B.saved;

  // the notebook: empty, then the summary typed into it, then saved
  const body = q("notebookBody") as Kept | null;
  if (body) {
    if (body.filmHTML === undefined) {
      body.filmHTML = body.innerHTML;
      body.filmChars = Array.from(body.textContent ?? "").length;
    }
    const n = Math.round((body.filmChars ?? 0) * ramp(t, b.N.typeFrom, b.N.typeTo - b.N.typeFrom, ease.linear));
    if (body.filmN !== n) {
      body.filmN = n;
      body.innerHTML = body.filmHTML;
      if (n > 0) typeOut(body, n);
      else body.innerHTML = '<p dir="auto"><br></p>';
      body.closest("lexxy-editor")?.classList.toggle("lexxy-editor--empty", n === 0);
    }
  }
  const status = q("notebookStatus");
  if (status) {
    status.classList.remove("opacity-0");
    status.style.opacity = t >= b.N.saving ? "1" : "0";
    status.dataset.state = t >= b.N.saved ? "b" : "a";
  }
  const message = q("notebookMessage") as Kept | null;
  if (message) {
    message.filmText ??= message.textContent ?? "";
    message.textContent = t >= b.N.saved ? (message.dataset.saved ?? "") : t >= b.N.saving ? (message.dataset.saving ?? "") : message.filmText;
  }
};

/** The note dialog's card on its own (it is drawn over the page where the app centres it): the note typed, «حفظ». */
export const noteDrive = (b: { A: { typeFrom: number; typeTo: number; save: number } }, t: number, note = NOTE): Drive => ({ doc, q }) => {
  const modal = doc.getElementById("note-modal") as HTMLDialogElement | null;
  if (modal && modal.open && !modal.matches(":modal")) modal.close();
  if (modal && !modal.open) modal.showModal();
  if (!doc.getElementById("film-editor")) {
    const style = doc.createElement("style");
    style.id = "film-editor";
    style.textContent = "dialog::backdrop{opacity:0!important;transition:none!important}";
    doc.head.appendChild(style);
  }
  const editor = q("editor") as HTMLTextAreaElement | null;
  if (editor) {
    const n = Math.round(Array.from(note).length * ramp(t, b.A.typeFrom, b.A.typeTo - b.A.typeFrom, ease.linear));
    editor.value = Array.from(note).slice(0, n).join("");
    // focused as it is while typing, drawn rather than given (focus depends on the render tab; see lessonDrive)
    if (doc.activeElement === editor) editor.blur();
    editor.style.outline = "none";
    editor.style.borderColor = "var(--color-primary)";
    editor.style.boxShadow = "0 0 0 2px color-mix(in oklab, var(--color-primary) 20%, transparent)";
  }
  const save = q("save");
  if (save) save.style.transform = `scale(${1 - 0.06 * clamp(1 - Math.abs(t - b.A.save) / 0.09)})`;
};

/** مساحتي: «تابع التعلّم» at the minute the lesson was left; «متابعة الاستماع» pressed. */
const studyDrive = (b: Beats, t: number, en: boolean): Drive => ({ doc, q }) => {
  if (en) inEnglish(doc.body);
  const left = lessonClock(b, b.C.nav);
  const button = q("resumeButton");
  if (button) button.style.transform = `scale(${1 - 0.06 * clamp(1 - Math.abs(t - b.C.click) / 0.09)})`;
  const resume = q("resume");
  const label = resume && [...resume.querySelectorAll<HTMLElement>("span")].find((s) => s.children.length === 0 && /من| of /.test(s.textContent ?? "") && /\d+:\d+/.test(s.textContent ?? ""));
  if (label) label.textContent = (label.textContent ?? "").replace(/\d+:\d+(:\d+)?/, clock(left));
  const bar = q("progress");
  if (bar instanceof HTMLProgressElement) bar.value = (left / DURATION) * 100;
  else {
    const fill = bar?.firstElementChild as HTMLElement | null;
    if (fill) fill.style.width = `${((left / DURATION) * 100).toFixed(3)}%`;
  }
};

export const Pointer: React.FC = () => (
  <svg viewBox="0 0 17 24" width={17} height={24} style={{ overflow: "visible", filter: "drop-shadow(0 1.5px 2px rgba(0,0,0,0.35))" }}>
    <path d="M1 1 L1 19.5 L5.6 15.3 L8.6 22.4 L11.9 21 L8.9 14 L15 14 Z" fill="#111" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);

export const shadow = "0 0 0 1px rgba(0,82,83,0.08), 0 40px 90px rgba(20,60,50,0.22), 0 10px 26px rgba(20,60,50,0.12)";

type P3 = { x: number; y: number; z: number };
/** The cursor: still until it has somewhere to go, then one quick stroke there (a minimum-jerk profile, slightly
 *  curved, as a wrist moves), arriving just before its click. */
export const stroke = (start: P3, moves: { at: number; to: P3 }[], t: number): P3 => {
  let p = start;
  for (const m of moves) {
    const d = Math.hypot(m.to.x - p.x, m.to.y - p.y);
    const dur = clamp(0.22 + d / 1600, 0.26, 0.48);
    const t0 = m.at - dur;
    if (t <= t0) return p;
    if (t < m.at) {
      const x = (t - t0) / dur;
      const k = x * x * x * (10 - 15 * x + 6 * x * x);
      const bow = Math.sin(Math.PI * k) * Math.min(26, d * 0.07);
      const nx = d ? -(m.to.y - p.y) / d : 0;
      const ny = d ? (m.to.x - p.x) / d : 0;
      return { x: lerp(p.x, m.to.x, k) + nx * bow, y: lerp(p.y, m.to.y, k) + ny * bow, z: lerp(p.z, m.to.z, k) };
    }
    p = m.to;
  }
  return p;
};
export const ARRIVE = 0.07; // the click lands this long after the cursor does

const lerpBox = (a: Box, c: Box, k: number): Box => ({ x: lerp(a.x, c.x, k), y: lerp(a.y, c.y, k), w: lerp(a.w, c.w, k), h: lerp(a.h, c.h, k) });

export const Study: React.FC = () => {
  const { t } = useStage();
  const { fps } = useVideoConfig();
  const { T, W, H, u, P, shape, lang, tl, text, rtl, warp } = useFilm();
  const { page, PLAYER, CARD, CARD_CLIP, AT } = GEO[lang];
  const b = studyBeats(T);
  if (t < b.from || t > b.to + 0.45) return null;
  // The lesson plays in step with its transcript (lessonClock), at its real speed: the clip starts (media time 0) at
  // picture time `start`. `at` is any moment it is on screen (the film's pace is constant through this section).
  const videoFrom = (at: number, start: number) => Math.round((warp.out(at) - (at - start) / PACE) * fps);

  // headroom for the words at the top, when they are shown: the camera looks a little higher, so the page sits lower
  // (in portrait, centred in the room below the words and their fade: 150 px)
  const head = text ? (P ? 150 : 56) : 0;
  // Portrait frames are 1080 px wide: the camera frames one thing at a time, whole: the player while the lesson plays,
  // «ابدأ الدراسة» as it is clicked, the tools while the hand works in them, the note dialog, and the side menu with
  // مساحتي beside it.
  const pick = <V,>(wide: V, tall: V) => (P ? tall : wide);
  // the tools, from the study bar (the open tool's name, «العودة إلى المشاهدة») down: the tabs and the transcript
  // around the 6:31 line (page y 120–600), the bar just below the words. In portrait, below the words too; in 4:5,
  // which has the least height, smaller. `y` and `s` are 16:9's, whose small drifts are kept.
  const tight = shape === "4x5";
  // Portrait: as wide as the tools column allows (1.7: its 596 px fill the 1080 px frame), the study bar just below the
  // words (9:16: page y 500 at the centre; 4:5, the least height: 320, the transcript to the 6:31 line's end).
  const tools = (y: number, s: number, extra: Partial<Pose>) =>
    P ? view(358, (tight ? 320 : 500) + (y - 318) * 0.5, 1.7 + (s - 1.62) * 0.5, extra) : view(430, y, s, extra);
  const view = (x: number, y: number, s: number, extra: Partial<Pose> = {}) => {
    const p = pt({ x, y });
    return look({ ...p, y: p.y - head / s }, s, extra);
  };
  // Everything the hand works on sits below the words: screen y = 540 + head + (page y − cy)·K·s. The camera holds
  // still through every click and moves only between them.
  const cam = path([
    // the lesson's page, watching, playing, whole and below the words: the player and the series beside it
    { t: b.from, pose: view(pick(720, 918), 330, pick(1.0, 1.2), { ry: -4, rx: 1.5 }) },
    { t: T.watch + 0.3, pose: view(pick(712, 918), pick(300, 320), pick(1.18, 1.36), { ry: -1.2, rx: 0.5 }) },
    // still while «ابدأ الدراسة» is clicked and the page morphs into studying (in portrait the camera comes across to it
    // first: the bar, the series under it, and the player's edge, which glides away as studying comes in)
    { t: b.W.entry - 0.12, pose: view(pick(706, 400), pick(302, 300), pick(1.2, 1.3), { ry: -0.6 }), hold: true },
    { t: b.W.morphEnd + 0.05, pose: view(pick(706, 400), pick(302, 300), pick(1.2, 1.3), { ry: -0.6 }) },
    { t: b.A.line - 0.15, pose: tools(318, 1.62, { ry: 1 }) }, // the transcript, the 6:31 line, where its toolbar opens
    { t: b.A.item + 0.05, pose: tools(318, 1.62, { ry: 1 }), hold: true }, // still while the line and «ملاحظة» are clicked
    // the dialog over the page, the line beside it; in portrait the dialog is across the frame from the tools, so the
    // camera takes longer to get there (arriving while the note is typed) rather than whipping across
    { t: b.A.modal + pick(0.6, 1.0), pose: view(pick(620, 720), pick(440, 450), pick(1.5, 1.75), { ry: 0 }) },
    { t: b.A.save + 0.08, pose: view(pick(616, 718), pick(438, 448), pick(1.52, 1.77), { ry: 0 }), hold: true }, // until «حفظ الملاحظة» is pressed
    { t: b.A.notesClick - 0.12, pose: tools(316, 1.64, { ry: 1 }), hold: true }, // the tools again, before the notes tab is clicked
    { t: b.A.notes + 0.6, pose: tools(300, 1.74, { ry: 1 }) }, // the note, kept on its line
    { t: b.N.tabClick - 0.08, pose: tools(301, 1.74, { ry: 1 }), hold: true },
    { t: b.N.saved + 0.2, pose: tools(303, 1.77, { ry: 1 }) }, // the notebook, its summary typed and saved
    { t: b.B.backClick - 0.1, pose: tools(310, 1.68, { ry: 1 }), hold: true }, // the transcript again
    { t: b.B.item + 0.1, pose: tools(317, 1.63, { ry: 1 }), hold: true }, // still while the line and «حفظ» are clicked
    { t: b.B.marksClick + 0.05, pose: tools(317, 1.64, { ry: 1 }), hold: true }, // and while the bookmarks tab is
    { t: b.B.marks + 0.7, pose: tools(298, 1.8, { ry: 1 }) }, // the bookmark, kept
    { t: b.C.navClick - 0.12, pose: view(pick(880, 1040), 296, pick(1.28, 1.5), { ry: -0.5 }), hold: true }, // across the page to the side menu's مساحتي
    { t: b.C.click - 0.1, pose: view(pick(840, 1040), 300, pick(1.3, 1.52), { ry: -1 }) }, // مساحتي: «تابع التعلّم»
    { t: b.C.back + 0.9, pose: view(pick(840, 918), pick(296, 318), pick(1.26, 1.36), { ry: -1 }) }, // the lesson again, watching, playing on
    { t: b.to + 0.45, pose: view(pick(860, 918), pick(290, 314), pick(1.31, 1.4), { ry: -1.5 }) },
  ])(t);

  // the cursor, on the window
  const moves = [
    { at: b.W.entry, to: AT.entry },
    { at: b.A.line, to: AT.line },
    { at: b.A.item, to: AT.noteItem }, // then still while the dialog opens and the note is typed
    { at: b.A.save, to: AT.save },
    { at: b.A.notesClick, to: AT.notesFromTranscript },
    { at: b.N.tabClick, to: AT.notebookFromNotes },
    { at: b.N.focus, to: AT.editor }, // below the text, out of its way while it is typed
    { at: b.B.backClick, to: AT.transcriptFromNotebook },
    { at: b.B.line, to: AT.line },
    { at: b.B.item, to: AT.markItem },
    { at: b.B.marksClick, to: AT.bookmarksFromTranscript },
    { at: b.C.navClick, to: AT.study },
    { at: b.C.click, to: AT.resume },
  ];
  const clicks = moves.map((m) => m.at);
  const cursor = stroke(pt({ x: 380, y: 600 }), moves.map((m) => ({ at: m.at - ARRIVE, to: pt(m.to) })), t);
  const cursorOpacity = ramp(t, b.W.cursorIn, 0.2) * (1 - ramp(t, b.C.click + 0.55, 0.3));
  const press = (at: number) => clamp(1 - Math.abs(t - at) / 0.09);
  const cursorPress = Math.max(...clicks.map(press));
  const lastClick = clicks.filter((c) => c <= t).pop();
  const ripple = lastClick === undefined ? 1 : clamp((t - lastClick) / 0.45);

  // the window rises in, watching; the switch to studying; the note dialog (and its backdrop) over the page; مساحتي
  // in the same window; the lesson again, watching
  const rise = ease.outQuint(ramp(t, b.from, 0.9, ease.linear));
  const out = ramp(t, b.to - 0.1, 0.45);
  const dim = ramp(t, b.A.modal, 0.2) * (1 - ramp(t, b.A.modalClose, 0.18));
  const card = ease.out(ramp(t, b.A.modal, 0.25, ease.linear)) * (1 - ease.inOut(ramp(t, b.A.modalClose, 0.18, ease.linear)));
  const away = ramp(t, b.C.nav, 0.3) * (1 - ramp(t, b.C.back, 0.3));
  const lift = { y: (1 - rise) * 120, z: -(1 - rise) * 160 };
  const cardAt = pt(centre(CARD));
  const left = lessonClock(b, b.C.nav);
  // the switch: the old view out, the new one rising in (and back to watching once مساحتي has resumed the lesson)
  const m0 = b.W.morph;
  const watchK = t < b.C.nav ? 1 - ramp(t, m0, 0.12 * PACE, ease.out) : 1;
  // (studying stays whole under مساحتي as it comes in; the watching page under both is seen only once it has resumed)
  const studyK = ramp(t, m0 + 0.08 * PACE, 0.3 * PACE, MODE_EASE);
  const morphing = t >= m0 && t < m0 + MORPH;
  const watching = t < m0 + 0.12 * PACE || t >= b.C.nav;
  const studying = t >= m0 && t < b.C.nav + 0.3;
  // (back in its watching place only once مساحتي covers the window: it fades out with the studying page, where it was)
  const playerBox = t >= b.C.nav + 0.3 ? PLAYER.watch : lerpBox(PLAYER.watch, PLAYER.study, MODE_EASE(clamp((t - m0) / MORPH)));
  const video = (
    <div style={{ position: "absolute", left: playerBox.x * K, top: playerBox.y * K, width: playerBox.w * K, height: playerBox.h * K, borderRadius: 12 * K, overflow: "hidden", background: "#000" }}>
      {t < b.C.back ? (
        <Sequence from={videoFrom(b.from, b.W.next - (NEXT_LINE - CLIP.from) * PACE)} layout="none">
          <OffthreadVideo src={staticFile(CLIP.file)} muted style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </Sequence>
      ) : (
        <Sequence from={videoFrom(b.C.back, b.C.back - (left - CLIP.from) * PACE)} layout="none">
          <OffthreadVideo src={staticFile(CLIP.file)} muted style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </Sequence>
      )}
    </div>
  );

  const words = (id: string) => tl.words(id);
  const heads = [
    { id: "study_1", from: T.watch, to: T.study - 0.1 },
    { id: "study_2", from: T.study, to: T.notebook },
    { id: "study_3", from: T.notebook, to: T.study2 },
    { id: "study_4", from: T.study2, to: T.study3 },
    { id: "study_5", from: T.study3, to: Infinity },
  ];
  const cur = heads.filter((h) => t >= h.from - 0.25).pop();
  const scrim = ramp(t, T.watch - 0.4, 0.3) * (1 - out);
  // the English lines run to two in portrait (the Arabic ones fit on one): in 9:16 the fade reaches further down, as in
  // 4:5, so the site's bar is hidden behind the second line rather than showing through it
  const tall = P && !rtl;
  const heading = text && cur ? { id: cur.id, k: ramp(t, cur.from - 0.15, 0.3) * (1 - ramp(t, cur.to - 0.55, 0.3)) * (1 - out) } : null;

  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <World cam={cam} W={W} H={H} f={F} mirror={!rtl}>
        <Obj x={WIN.x} y={WIN.y + lift.y} z={WIN.z + lift.z} w={PAGE_W} h={900 * K} opacity={soft(rise)} flat>
          <div style={{ position: "relative", width: PAGE_W, height: 900 * K, borderRadius: 22, overflow: "hidden", boxShadow: shadow, background: "#fff" }}>
            {watching && (
              <div style={{ position: "absolute", inset: 0, opacity: watchK }}>
                <PagePlane id={page("media-watch")} width={PAGE_W} drive={watchDrive(!rtl)} />
              </div>
            )}
            {studying && (
              <div style={{ position: "absolute", inset: 0, opacity: studyK, transform: `translateY(${((1 - studyK) * 12 * K).toFixed(3)}px)` }}>
                <PagePlane id={page("media-study")} width={PAGE_W} drive={lessonDrive(b, t, !rtl)} />
              </div>
            )}
            {/* the site's bar and side menu stay put while the page between them changes */}
            {morphing &&
              CHROME.map((r, i) => (
                <div key={i} style={{ position: "absolute", left: r.x * K, top: r.y * K }}>
                  <PagePlane id={page("media-study")} width={PAGE_W} clip={rtl ? r : { ...r, x: 1440 - r.x - r.w }} />
                </div>
              ))}
            {/* the lesson playing: the real video where the player is (the app hides its controls while it plays); one
                piece through the switch, gliding into its new place; under مساحتي, which covers it whole (the page's own
                cover would show through a fading video) */}
            {video}
            {away > 0.001 && (
              <div style={{ position: "absolute", inset: 0, opacity: away }}>
                <PagePlane id={page("study")} width={PAGE_W} drive={studyDrive(b, t, !rtl)} />
              </div>
            )}
            {dim > 0.001 && <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${(0.4 * dim).toFixed(3)})` }} />}
          </div>
        </Obj>
        {card > 0.001 && (
          <Obj x={cardAt.x} y={cardAt.y + lift.y} z={cardAt.z + lift.z} w={CARD.w * K} h={CARD.h * K} s={lerp(0.96, 1, card)} opacity={card} flat>
            <PagePlane id={page("media-study-note")} width={PAGE_W} clip={CARD_CLIP} radius={24 * K} drive={noteDrive(b, t, rtl ? NOTE : NOTE_EN)} style={{ boxShadow: "0 30px 80px rgba(0,0,0,0.25), 0 10px 24px rgba(0,0,0,0.12)" }} />
          </Obj>
        )}
        {cursorOpacity > 0.001 && (
          <>
            {lastClick !== undefined && ripple < 1 && (
              <Obj x={cursor.x} y={cursor.y} z={cursor.z + 3} w={60} h={60} opacity={(1 - ripple) * 0.55 * cursorOpacity} flat>
                <div style={{ width: 60, height: 60, borderRadius: "50%", border: `2.5px solid ${C.accent}`, transform: `scale(${lerp(0.2, 1, ease.out(ripple))})` }} />
              </Obj>
            )}
            {/* placed so the arrow's tip (its top left) is on the point; in a mirrored world the arrow is drawn the right
                way round, so its tip is on the other side of its box */}
            <Obj x={cursor.x + (rtl ? 1 : -1) * 8.5 * 1.3} y={cursor.y + 12 * 1.3} z={cursor.z + 5} w={17} h={24} s={1.3 * (1 - 0.14 * cursorPress)} opacity={cursorOpacity} flat>
              <Pointer />
            </Obj>
          </>
        )}
      </World>
      {text && scrim > 0.001 && (
        // the page runs on behind the words when the camera is in close: its header fades into the wall there, for the
        // whole section (between two lines too, or the header would show for a moment where the words were)
        <div
          style={{
            position: "absolute", left: 0, right: 0, top: 0, height: (tight ? 460 : tall ? 430 : P ? 330 : 250) * u, opacity: scrim,
            background: `linear-gradient(to bottom, rgba(237,243,239,0.95) 0%, rgba(237,243,239,${tight || tall ? 0.93 : 0.9}) ${tight || tall ? 85 : 58}%, rgba(237,243,239,0) 100%)`,
          }}
        />
      )}
      {heading && heading.k > 0.001 && (
        <div
          style={{
            position: "absolute", left: W * 0.08, right: W * 0.08, top: (P ? 150 : 74) * u, textAlign: "center", fontFamily: DISPLAY, fontSize: (P ? 76 : 70) * u,
            color: C.ink, opacity: heading.k, lineHeight: 1.3,
          }}
        >
          <SpokenWords words={words(heading.id)} t={t} rtl={rtl} balance={!rtl} />
        </div>
      )}
    </AbsoluteFill>
  );
};
