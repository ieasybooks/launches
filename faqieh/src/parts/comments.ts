// The films never show real viewers' YouTube comments (names, words, private stories). Every comment a page shows
// is rewritten in place with one of these: generic handles, ordinary words a student might leave under a lesson.
// The page keeps its own markup and avatars (generated patterns, not photos), so it still looks exactly like Faqieh.

export const COMMENTS = [
  { author: "@abu_abdullah", date: "منذ ٣ أيام", likes: "214", text: "جزاكم الله خيرًا، شرح واضح ومرتّب، نفع الله به." },
  { author: "@noura.saad", date: "منذ أسبوع", likes: "96", text: "أسلوب الشيخ في تقسيم المسائل يجعلها سهلة الحفظ، بارك الله فيه." },
  { author: "@omar_alsalem", date: "منذ أسبوعين", likes: "41", text: "سمعته مرتين وما زلت أدوّن الفوائد." },
  { author: "@um_maryam", date: "منذ ٣ أسابيع", likes: "38", text: "اللهم انفعنا بما علّمتنا، وعلّمنا ما ينفعنا." },
  { author: "@faisal.q", date: "منذ شهر", likes: "27", text: "من أنفع الدروس التي سمعتها هذا العام." },
  { author: "@y_alharbi", date: "منذ شهر", likes: "19", text: "ننتظر الدرس القادم بشوق، جزاكم الله خيرًا." },
];

/** Rewrites every comment a live page shows (desktop list and the phone layout's preview); safe on every frame. */
export const fakeComments = (doc: Document) => {
  const preview = doc.querySelector<HTMLElement>("[data-media-comments-preview]:not([data-film-fake])");
  if (preview) {
    preview.setAttribute("data-film-fake", "");
    const author = [...preview.querySelectorAll<HTMLElement>("span")].find((s) => s.children.length === 0 && s.textContent?.trim().startsWith("@"));
    if (author) author.textContent = COMMENTS[0].author;
    const text = preview.querySelector<HTMLElement>(".line-clamp-1");
    if (text) text.textContent = COMMENTS[0].text;
  }
  doc.querySelectorAll<HTMLElement>("article[data-media-comment]:not([data-film-fake])").forEach((article, i) => {
    const c = COMMENTS[i % COMMENTS.length];
    article.setAttribute("data-film-fake", "");
    const author = [...article.querySelectorAll<HTMLElement>("span")].find((s) => s.textContent?.trim().startsWith("@"));
    if (author) author.textContent = c.author;
    const time = article.querySelector<HTMLElement>("time");
    if (time) time.textContent = c.date;
    // the likes: the count beside the thumb (since 2026-12 with its spoken label beside it), or (before) a labelled box's
    const likes = article.querySelector<HTMLElement>(".tabular-nums > span[aria-hidden]") ?? article.querySelector<HTMLElement>("[aria-label] > span[aria-hidden]");
    if (likes) likes.textContent = c.likes;
    const spoken = article.querySelector<HTMLElement>(".tabular-nums > .sr-only");
    if (spoken) spoken.textContent = spoken.textContent?.replace(/\d+/, c.likes) ?? "";
    article.querySelectorAll<HTMLElement>("p").forEach((p, j) => { p.textContent = j === 0 ? c.text : ""; });
    // a short comment needs no «اقرأ المزيد» (the site guesses it from the real comment's length)
    article.querySelectorAll<HTMLElement>('[data-text-clamp-target="toggle"]').forEach((b) => { b.hidden = true; });
  });
};
