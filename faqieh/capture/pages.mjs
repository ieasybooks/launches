import fs from "node:fs";

// Pages snapshotted by snapshot.mjs for the films to render live. `tag` marks elements the film animates:
// name → selector, [selector, text] (first match containing text) or [selector, null, true] (every match).

export const HERO_QUERY = "بر الوالدين بعد موتهما";

// The film renders pages without a scrollbar; measured without one too, the boxes are where the film shows them.
const NO_SCROLLBAR = "html{scrollbar-width:none}";
// the passage being said (transcript_controller marks it so)
const PLAYING = '[data-transcript-target="segment"][aria-current="time"]';

const searchResults = {
  path: "/ar/search/page",
  waitFor: "#search-page input",
  prepare: async (page) => {
    await page.fill("#search-page input", HERO_QUERY);
    await page.keyboard.press("Enter");
  },
  preparedWaitFor: "#search-page article.global-search-result-row",
  tag: {
    input: "#search-page input",
    row: ["#search-page article.global-search-result-row", null, true],
    hit: ["#search-page article.global-search-result-row", "47:48"],
  },
};

export const PAGES = [
  { id: "search-results-dark", theme: "dark", ...searchResults },
  {
    id: "search-results",
    path: "/ar/search/page",
    // in portrait the camera sees below a laptop's 900 px (Room clips 16:9 to 900): the saved page holds all 10 results
    viewport: { width: 1440, height: 1600 },
    waitFor: "#search-page input",
    prepare: async (page) => {
      await page.fill("#search-page input", HERO_QUERY);
      await page.keyboard.press("Enter");
    },
    preparedWaitFor: "#search-page article.global-search-result-row",
    tag: {
      input: "#search-page input",
      row: ["#search-page article.global-search-result-row", null, true],
      hit: ["#search-page article.global-search-result-row", "47:48"],
    },
  },
  // ── The main film on the interface of 2026-12 (faqieh-web-app #555/#558): a lesson's page has two modes, watching
  // (the player, the series beside it under «ابدأ الدراسة», the comments) and studying (`?panel=<tool>`: the player and
  // the tools share the width, the study bar above the tools, «تمييز كمُشاهَد» under them). A search hit opens studying,
  // on the transcript, at its minute.
  {
    id: "media-4748",
    path: "/ar/media/149745?t=2868&panel=transcript",
    waitFor: '[data-transcript-target="segment"]',
    prepare: async (page) => {
      await page.addStyleTag({ content: NO_SCROLLBAR });
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("media-player:time-update", { detail: { currentTime: 2869 } })));
      await page.waitForSelector(`${PLAYING}`);
      await page.waitForTimeout(1200);
      await page.evaluate((sel) => {
        const active = document.querySelector(sel);
        const box = document.querySelector('[data-transcript-target="segmentsContainer"]');
        box.scrollTop += active.getBoundingClientRect().top - box.getBoundingClientRect().top - 12;
      }, PLAYING);
      await page.waitForTimeout(600);
    },
    // lists first: an element keeps the last tag it gets, so the specific tags below win
    tag: {
      segment: ['[data-transcript-target="segment"]', null, true],
      segments: '[data-transcript-target="segmentsContainer"]',
      active: PLAYING,
      activeText: `${PLAYING} [data-transcript-segment-content]`,
      player: "#player-video",
      tools: "[data-media-study-bar]",
    },
  },

  // the devices shot: سعيد الكملي's «سيرة الحبيب 23 - امرأة عجوز بدوية تصف رسول الله كأنك تراه» (media 1597; a lesson of
  // its own: the study section has the other), studying at 3:58, Umm Ma'bad's description: «…فقالت رأيت رجلا ظاهر
  // الوضاءة… أبلج الوجه حسن الخلق», the passage where the app keeps it. (Until 2026-11-14: صالح العصيمي's 52588; the
  // owner asked for scholars from more than one country: البدر (السعودية), العدوي (مصر), الكملي (المغرب).)
  {
    id: "media-devices",
    path: "/ar/media/1597?t=238&panel=transcript",
    waitFor: '[data-transcript-target="segment"]',
    prepare: async (page) => {
      await page.addStyleTag({ content: NO_SCROLLBAR });
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("media-player:time-update", { detail: { currentTime: 238 } })));
      await page.waitForSelector(PLAYING);
      await page.waitForTimeout(1500);
    },
    tag: {
      segment: ['[data-transcript-target="segment"]', null, true],
      segments: '[data-transcript-target="segmentsContainer"]',
      active: PLAYING,
      player: "#player-video",
    },
  },

  // مساحتي, as the demo account left it (capture/setup_study.mjs): «تابع التعلّم» on 199044 at 6:44
  {
    id: "study",
    path: "/ar/study",
    waitFor: "section.study-resume",
    prepare: async (page) => {
      await page.addStyleTag({ content: NO_SCROLLBAR });
      await page.waitForTimeout(500);
    },
    tag: {
      resume: "section.study-resume", heading: "main h1", resumeButton: ["section.study-resume a, section.study-resume button", "متابعة"],
      progress: "section.study-resume [role=progressbar], section.study-resume progress",
    },
  },
];


// The study section, all on one page: مصطفى العدوي's sermon «وقل رب زدني علما» (media 199044) at its 6:31 line («إن
// الله أمر بالاستزادة من العلم فقال: وقل ربي زدني علما، ولم يقل: وقل رب زدني مالا…»), with the demo account's note,
// bookmark and notebook on it (capture/setup_study.mjs). Watching first (media-watch), then studying (media-study),
// the line centred in its list as the film's follow drive centres it, its toolbar open (the film opens and closes it).
const STUDY_LINE = '[data-transcript-target="segment"][data-start-time="391.5"]';
const toStudyLine = async (page) => {
  await page.addStyleTag({ content: NO_SCROLLBAR });
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("media-player:time-update", { detail: { currentTime: 392 } })));
  await page.waitForSelector(`${STUDY_LINE}[aria-current="time"]`);
  await page.waitForTimeout(1200);
  await page.evaluate((sel) => {
    const box = document.querySelector('[data-transcript-target="segmentsContainer"]');
    const s = document.querySelector(sel);
    box.scrollTop = Math.round(s.offsetTop - box.offsetTop - box.clientHeight / 2 + s.offsetHeight / 2);
  }, STUDY_LINE);
  await page.waitForTimeout(800);
};
// A tap on the passage's text opens its toolbar over it. (Playwright's click scrolls, and the toolbar closes when its
// passage scrolls: the text is clicked in place.)
const openToolbar = async (page) => {
  await page.evaluate((sel) => document.querySelector(`${sel} [data-transcript-segment-content]`).click(), STUDY_LINE);
  await page.waitForSelector("#transcript-segment-actions-menu", { state: "visible" });
  await page.waitForTimeout(600);
};
const TOOLS = ["transcript", "playlist", "notebook", "notes", "bookmarks", "audio-clip"];
const studyLineTags = {
  segment: ['[data-transcript-target="segment"]', null, true],
  segments: '[data-transcript-target="segmentsContainer"]',
  active: STUDY_LINE,
  lineText: `${STUDY_LINE} [data-transcript-segment-content]`,
  trigger: `${STUDY_LINE} [data-transcript-segment-menu-trigger]`,
  saved: `${STUDY_LINE} [data-transcript-segment-bookmark-state]`,
  player: "#player-video",
};
PAGES.push(
  {
    id: "media-watch",
    path: "/ar/media/199044",
    waitFor: "#panel-playlist a[href*='/media/']",
    prepare: async (page) => {
      await page.addStyleTag({ content: NO_SCROLLBAR });
      await page.waitForTimeout(1500);
    },
    tag: {
      entry: "[data-media-study-entry]",
      series: "#panel-playlist",
      current: '#panel-playlist a[data-current="true"]',
      player: "#player-video",
      comments: "[data-media-comments-desktop]",
      title: "main h1",
      studyLink: 'nav a[href$="/study"]',
    },
  },
  {
    id: "media-study",
    path: "/ar/media/199044?panel=transcript",
    waitFor: '[data-transcript-target="segment"]',
    prepare: async (page) => {
      // the notes', the notebook's and the bookmarks' content, loaded once; where each tool's tab is while that tool
      // is open (the open one shows its name, so the others move); then the transcript again
      await page.addStyleTag({ content: NO_SCROLLBAR });
      const tabs = {};
      // every tab, and the open tool's own pieces (`parts`: name → selector), as they are with `tool` open
      const at = async (tool, parts = {}) =>
        Object.assign(tabs, await page.evaluate(([tool, parts]) => {
          const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
          return Object.fromEntries([
            ...[...document.querySelectorAll("[id^=media-tool-tab-]")].map((el) => [`tab-${el.dataset.tabsId}@${tool}`, box(el)]),
            ...Object.entries(parts).filter(([, sel]) => document.querySelector(sel)).map(([name, sel]) => [`${name}@${tool}`, box(document.querySelector(sel))]),
          ]);
        }, [tool, parts]));
      const CARD = '[data-controller~="note-card"]';
      for (const [tool, ready, parts] of [
        ["notes", `#panel-notes ${CARD}`, { card: `#panel-notes ${CARD}`, panel: "#panel-notes" }],
        ["notebook", '#panel-notebook [contenteditable="true"]', { body: '#panel-notebook [contenteditable="true"]', panel: "#panel-notebook" }],
        ["bookmarks", `#panel-bookmarks ${CARD}`, { card: `#panel-bookmarks ${CARD}`, panel: "#panel-bookmarks" }],
      ]) {
        await page.click(`#media-tool-tab-${tool}`);
        await page.waitForSelector(ready, { timeout: 20_000 });
        await page.waitForTimeout(800);
        await at(tool, parts);
      }
      await page.waitForFunction(() => document.querySelector('#panel-notebook [contenteditable="true"]')?.textContent.includes("وقل رب زدني"), null, { timeout: 20_000 });
      await page.click("#media-tool-tab-transcript");
      await page.waitForTimeout(800);
      await at("transcript");
      await toStudyLine(page);
      await openToolbar(page);
      return tabs;
    },
    tag: {
      ...studyLineTags,
      toolbar: "#transcript-segment-actions-menu",
      noteItem: '#transcript-segment-actions-menu [data-transcript-segment-menu-action="note"]',
      markItem: '#transcript-segment-actions-menu [data-transcript-segment-menu-action="bookmark"]',
      studyBar: "[data-media-study-bar]",
      back: '[data-action~="media-mode#watch"]',
      tabs: "[data-media-tool-content]",
      ...Object.fromEntries(TOOLS.map((tool) => [`tab-${tool}`, `#media-tool-tab-${tool}`])),
      noteCard: '#panel-notes [data-controller~="note-card"]',
      notebookBody: '#panel-notebook [contenteditable="true"]',
      notebookStatus: "#notebook-save-status",
      notebookMessage: "#notebook-save-message",
      markCard: '#panel-bookmarks [data-controller~="note-card"]',
      watched: "[data-media-watched-action]",
      title: "main h1",
      studyLink: 'nav a[href$="/study"]',
      toasts: "#toast-container",
    },
  },
  {
    id: "media-study-note",
    path: "/ar/media/199044?panel=transcript",
    waitFor: '[data-transcript-target="segment"]',
    prepare: async (page) => {
      await toStudyLine(page);
      await openToolbar(page);
      await page.click('#transcript-segment-actions-menu [data-transcript-segment-menu-action="note"]');
      await page.waitForSelector("#segment-note-modal textarea", { state: "visible", timeout: 20_000 });
      await page.waitForTimeout(800);
    },
    tag: { ...studyLineTags, editor: "#segment-note-modal textarea", save: '#segment-note-modal [type="submit"]', modal: "#segment-note-modal dialog", card: "#segment-note-modal dialog > *" },
  },
);

// The English film shows the English interface: the same pages at /en/, saved as <id>-en. The lessons, their
// transcripts and the demo account's notes stay in Arabic, as they are on the English site.
const EN_PAGES = ["search-results", "media-4748", "media-devices", "media-watch", "media-study", "media-study-note", "study"];
const EN_TEXT = { "متابعة": "Resume" }; // tags found by their label (study.en.yml: «Resume media»)
PAGES.push(
  ...PAGES.filter((p) => EN_PAGES.includes(p.id)).map((p) => ({
    ...p,
    id: `${p.id}-en`,
    path: p.path.replace(/^\/ar\//, "/en/"),
    tag: Object.fromEntries(Object.entries(p.tag).map(([k, v]) => [k, Array.isArray(v) && EN_TEXT[v[1]] ? [v[0], EN_TEXT[v[1]], ...v.slice(2)] : v])),
  })),
);

// ── The مشايخ film (src/mashayikh) ─────────────────────────────────────────────────────────────────────────
// The study window's transcript searched for «التسويف»: the panel lists only the lines that say it (5:20, 5:36, 6:34).
PAGES.push(
  {
    id: "media-study-search",
    path: "/ar/media/132528",
    waitFor: '[data-transcript-target="segment"]',
    prepare: async (page) => {
      await page.addStyleTag({ content: NO_SCROLLBAR });
      await page.fill('[data-transcript-target="searchInput"]', "التسويف");
      await page.waitForFunction(() => document.querySelectorAll('[data-transcript-target="segment"] mark').length > 0, null, { timeout: 20_000 });
      await page.waitForTimeout(1200);
    },
    tag: {
      tabs: "[data-media-tool-content]",
      searchInput: '[data-transcript-target="searchInput"]',
      segments: '[data-transcript-target="segmentsContainer"]',
      result: ['[data-transcript-target="segment"]', null, true],
      result520: '[data-transcript-target="segment"][data-start-time="320.65"]',
      player: "#player-video",
    },
  },
  // the series «شرح الأدب المفرد» in its own lesson's tab (006, the lesson the search lands in), from its first lesson
  {
    id: "media-series",
    path: "/ar/media/149745",
    waitFor: "#media-tool-tab-playlist",
    prepare: async (page) => {
      await page.addStyleTag({ content: NO_SCROLLBAR });
      await page.click("#media-tool-tab-playlist");
      await page.waitForSelector('#panel-playlist a[href*="/media/"]', { timeout: 20_000 });
      await page.waitForTimeout(1500);
    },
    tag: {
      tabs: "[data-media-tool-content]",
      tabPlaylist: "#media-tool-tab-playlist",
      item: ['#panel-playlist a[href*="/media/"]', null, true],
      current: '#panel-playlist a[href*="/media/149745"]',
      player: "#player-video",
    },
  },
  // (first cut) the same lesson's قص الصوت: a passage of his own words, cut and saved to send
  {
    id: "media-clip",
    path: "/ar/media/149745",
    waitFor: "#media-tool-tab-audio-clip",
    prepare: async (page) => {
      await page.addStyleTag({ content: NO_SCROLLBAR });
      await page.click("#media-tool-tab-audio-clip");
      await page.waitForTimeout(2000);
    },
    tag: {
      tabs: "[data-media-tool-content]",
      tabClip: "#media-tool-tab-audio-clip",
      panel: "#panel-audio-clip",
      input: ["#panel-audio-clip input", null, true],
      button: ["#panel-audio-clip button", null, true],
      player: "#player-video",
    },
  },
);

// ── The مشايخ films, draft 2: one lesson the whole way ─────────────────────────────────────────────────────────
// The generic film follows سعد الخثلان, «(147) التعليق على كتاب لطائف الفوائد (من الفائدة 890)» (media 352762), a filmed
// lesson in its series (playlist 9792, 203 lessons): the question «كيف يكون الإخلاص في طلب العلم» lands on its 3:57 line,
// where he gives Imam Ahmad's answer; inside the lesson the student searches «يفقهه» and keeps a note and a bookmark on
// the 2:27 line («من يرد الله به خيرًا يفقهه في الدين»), made by capture/setup_mashayikh.mjs, which also left the
// lesson at 2:51. Each personal film (src/data/personal/<id>.json) has the same pages on its own lesson, ids
// m<id>-…, and its speaker's page (m<id>-speaker). The demo account must be set up for that film first
// (setup_mashayikh.mjs <id>): its note, bookmark and progress are what مساحتي and the lesson's tabs show.
export const M_QUERY = "كيف يكون الإخلاص في طلب العلم";
const SEGMENT = '[data-transcript-target="segment"]';
// this lesson in its series' list
const SERIES_CURRENT = '#panel-playlist a[data-current="true"]';
/** Marks the transcript's line that starts nearest `seconds` (its data-start-time is the stored float, 237.199 or 237.2). */
const markLine = async (page, seconds, mark) =>
  page.evaluate(([s, m]) => {
    const all = [...document.querySelectorAll('[data-transcript-target="segment"]')];
    const best = all.reduce((a, el) => (Math.abs(Number(el.dataset.startTime) - s) < Math.abs(Number(a.dataset.startTime) - s) ? el : a), all[0]);
    if (Math.abs(Number(best.dataset.startTime) - s) > 0.6) throw new Error(`no transcript line at ${s}`);
    best.setAttribute("data-film-mark", m);
  }, [seconds, mark]);
/** The lesson at `seconds`, its line (or the playing one) centred in the list as the film's follow drive centres it. */
const mAt = async (page, seconds, line) => {
  await page.addStyleTag({ content: NO_SCROLLBAR });
  await page.evaluate((s) => window.dispatchEvent(new CustomEvent("media-player:time-update", { detail: { currentTime: s } })), seconds);
  await page.waitForSelector(PLAYING);
  await page.waitForTimeout(1200);
  await page.evaluate(([sel, playing]) => {
    const box = document.querySelector('[data-transcript-target="segmentsContainer"]');
    const s = document.querySelector(sel ?? playing);
    box.scrollTop = Math.round(s.offsetTop - box.offsetTop - box.clientHeight / 2 + s.offsetHeight / 2);
  }, [line ?? null, PLAYING]);
  await page.waitForTimeout(800);
};

/** One film's pages. `c`: prefix, media, noteLine and voiceLine (seconds), hitLabel ("3:57"), query, find, speaker.
 *  Since 2026-12 a lesson is watched or studied: the search's hit opens it studying (?panel=transcript), the tools
 *  beside the player; مساحتي's «متابعة» opens it watching. */
const mPages = (c) => {
  const MEDIA = `/ar/media/${c.media}`;
  const STUDY = `${MEDIA}?panel=transcript`;
  const LINE = '[data-film-mark="note"]';
  const mark = (page) => markLine(page, c.noteLine, "note");
  // a tap on the line's text opens its toolbar over it (clicked in place: the toolbar closes when its line scrolls)
  const toolbar = async (page) => {
    await page.evaluate((sel) => document.querySelector(`${sel} [data-transcript-segment-content]`).click(), LINE);
    await page.waitForSelector("#transcript-segment-actions-menu", { state: "visible" });
    await page.waitForTimeout(600);
  };
  const tags = {
    segment: [SEGMENT, null, true],
    segments: '[data-transcript-target="segmentsContainer"]',
    active: PLAYING,
    line: LINE,
    lineText: `${LINE} [data-transcript-segment-content]`,
    time: `${LINE} .transcript-segment-time`, // its time: a tap plays the lesson from there
    saved: `${LINE} [data-transcript-segment-bookmark-state]`,
    player: "#player-video",
    tabs: "[data-media-tool-content]",
    ...Object.fromEntries(TOOLS.map((tool) => [`tab-${tool}`, `#media-tool-tab-${tool}`])),
    studyBar: "[data-media-study-bar]",
    searchInput: '[data-transcript-target="searchInput"]',
    studyLink: 'nav a[href$="/study"]',
    title: "main h1",
  };
  const id = (name) => `${c.prefix}${name}`;
  // a tall window: in portrait the camera sees the lesson's window below its first 900 px
  const TALL = { width: 1440, height: 1300 };
  const pages = [
    {
      id: id("search"),
      path: "/ar/search/page",
      // taller than a laptop's screen: in portrait the camera rests below the hit, where a 900 px page would have ended
      viewport: { width: 1440, height: 1800 },
      waitFor: "#search-page input",
      prepare: async (page) => {
        await page.fill("#search-page input", c.query);
        await page.keyboard.press("Enter");
      },
      preparedWaitFor: "#search-page article.global-search-result-row",
      tag: {
        input: "#search-page input",
        row: ["#search-page article.global-search-result-row", null, true],
        hit: ["#search-page article.global-search-result-row", c.hitLabel],
      },
    },
    // studying: the notes', the bookmarks' and the series' content loaded once, where each tool's tab is while that
    // tool is open (the open one shows its name, so the others move); then the transcript, the note's line centred,
    // its toolbar open (the film opens and closes it)
    {
      id: id("study"),
      viewport: TALL,
      path: STUDY,
      waitFor: SEGMENT,
      prepare: async (page) => {
        await page.addStyleTag({ content: NO_SCROLLBAR });
        const boxes = {};
        const at = async (tool, parts = {}) =>
          Object.assign(boxes, await page.evaluate(([tool, parts]) => {
            const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
            return Object.fromEntries([
              ...[...document.querySelectorAll("[id^=media-tool-tab-]")].map((el) => [`tab-${el.dataset.tabsId}@${tool}`, box(el)]),
              ...Object.entries(parts).filter(([, sel]) => document.querySelector(sel)).map(([name, sel]) => [`${name}@${tool}`, box(document.querySelector(sel))]),
            ]);
          }, [tool, parts]));
        const CARD = '[data-controller~="note-card"]';
        for (const [tool, ready, parts] of [
          ["notes", `#panel-notes ${CARD}`, { card: `#panel-notes ${CARD}`, panel: "#panel-notes" }],
          ["bookmarks", `#panel-bookmarks ${CARD}`, { card: `#panel-bookmarks ${CARD}`, panel: "#panel-bookmarks" }],
          ["playlist", '#panel-playlist a[href*="/media/"]', { current: SERIES_CURRENT, panel: "#panel-playlist" }],
        ]) {
          await page.click(`#media-tool-tab-${tool}`);
          await page.waitForSelector(ready, { timeout: 20_000 });
          await page.waitForTimeout(1000);
          await at(tool, parts);
        }
        await page.click("#media-tool-tab-transcript");
        await page.waitForTimeout(800);
        await at("transcript");
        await mark(page);
        await mAt(page, c.noteLine + 1, LINE);
        await toolbar(page);
        return boxes;
      },
      tag: {
        ...tags,
        toolbar: "#transcript-segment-actions-menu",
        noteItem: '#transcript-segment-actions-menu [data-transcript-segment-menu-action="note"]',
        markItem: '#transcript-segment-actions-menu [data-transcript-segment-menu-action="bookmark"]',
        back: '[data-action~="media-mode#watch"]',
        noteCard: '#panel-notes [data-controller~="note-card"]',
        markCard: '#panel-bookmarks [data-controller~="note-card"]',
        current: SERIES_CURRENT,
        watched: "[data-media-watched-action]",
        toasts: "#toast-container",
      },
    },
    {
      id: id("study-note"),
      viewport: TALL,
      path: STUDY,
      waitFor: SEGMENT,
      prepare: async (page) => {
        await mark(page);
        await mAt(page, c.noteLine + 1, LINE);
        await toolbar(page);
        await page.click('#transcript-segment-actions-menu [data-transcript-segment-menu-action="note"]');
        await page.waitForSelector("#segment-note-modal textarea", { state: "visible", timeout: 20_000 });
        await page.waitForTimeout(800);
      },
      tag: { ...tags, editor: "#segment-note-modal textarea", save: '#segment-note-modal [type="submit"]', modal: "#segment-note-modal dialog", card: "#segment-note-modal dialog > *" },
    },
    // the transcript searched for the find word: only the lines that say it are left
    {
      id: id("study-search"),
      viewport: TALL,
      path: STUDY,
      waitFor: SEGMENT,
      prepare: async (page) => {
        await page.addStyleTag({ content: NO_SCROLLBAR });
        await page.fill('[data-transcript-target="searchInput"]', c.find);
        await page.waitForFunction(() => document.querySelectorAll('[data-transcript-target="segment"] mark').length > 0, null, { timeout: 20_000 });
        await page.waitForTimeout(1200);
        await mark(page); // the search replaces the list: its line is marked among the results
      },
      tag: { ...tags, result: [SEGMENT, null, true], hitLine: LINE },
    },
    // watching, as مساحتي's «متابعة» opens it: the player, «ابدأ الدراسة» and the series beside it, the comments below
    {
      id: id("watch"),
      viewport: TALL,
      path: MEDIA,
      waitFor: "#panel-playlist a[href*='/media/']",
      prepare: async (page) => {
        await page.addStyleTag({ content: NO_SCROLLBAR });
        await page.waitForTimeout(1500);
      },
      tag: {
        entry: "[data-media-study-entry]",
        series: "#panel-playlist",
        current: SERIES_CURRENT,
        player: "#player-video",
        comments: "[data-media-comments-desktop]",
        title: "main h1",
        studyLink: 'nav a[href$="/study"]',
      },
    },
    // مساحتي: «تابع التعلم» on this lesson where it was left
    {
      id: id("resume"),
      viewport: TALL,
      path: "/ar/study",
      waitFor: "section.study-resume",
      prepare: async (page) => {
        await page.addStyleTag({ content: NO_SCROLLBAR });
        await page.waitForTimeout(500);
      },
      tag: {
        resume: "section.study-resume", heading: "main h1", resumeButton: ["section.study-resume a, section.study-resume button", "متابعة"],
        progress: "section.study-resume [role=progressbar], section.study-resume progress",
      },
    },
    // the same minute on the web, for the devices: studying, as on the phones
    {
      id: id("devices"),
      path: STUDY,
      waitFor: SEGMENT,
      prepare: async (page) => {
        await mark(page);
        await mAt(page, c.noteLine + 24);
        await page.waitForTimeout(700);
      },
      tag: tags,
    },
  ];
  // his page on Faqieh, which a personal film ends on
  if (c.speaker)
    pages.push({
      id: id("speaker"),
      path: `/ar/speakers/${c.speaker}`,
      viewport: { width: 1440, height: 1400 }, // a tall window: his page fills the portrait frame
      waitFor: "main h1",
      prepare: async (page) => {
        await page.addStyleTag({ content: NO_SCROLLBAR });
        await page.waitForTimeout(1500);
      },
      tag: { heading: "main h1" },
    });
  return pages;
};

PAGES.push(...mPages({ prefix: "m-", media: 352762, noteLine: 147.15, voiceLine: 237.2, hitLabel: "3:57", query: M_QUERY, find: "يفقهه" }));
// the personal films
const PERSONAL_DIR = new URL("../src/data/personal/", import.meta.url);
if (fs.existsSync(PERSONAL_DIR))
  for (const file of fs.readdirSync(PERSONAL_DIR).filter((f) => f.endsWith(".json")).sort()) {
    const d = JSON.parse(fs.readFileSync(new URL(file, PERSONAL_DIR), "utf8"));
    PAGES.push(...mPages({ prefix: `m${d.speaker.id}-`, media: d.lesson.id, noteLine: d.lesson.noteLine, voiceLine: d.lesson.hitLine, hitLabel: d.lesson.hitLabel, query: d.query, find: d.find, speaker: d.speaker.id }));
  }
