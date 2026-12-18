# MCP setup film: script (narration approved 2026-12-09)

About 75–90 s. Arabic and English; 16:9; 60 fps. Same narrator as the main film.
Shows how to connect Faqieh to ChatGPT, Claude and Gemini with one link (faqieh.com/mcp), then a real question
answered from a scholar's lesson with a link to the exact moment.

Owner rules (2026-12-09): no chat history, no name and no email anywhere on screen; no scholar already used in the
series or the main film (see ~/faqieh-launch-src/mcp/used-scholars.txt); the connector is removed before each take.
Claude is shown in a normal chat (Claude's incognito frame is out), with the page cleaned in the DOM.

| # | Arabic narration | English narration | Picture |
|---|---|---|---|
| hook | اسأل مساعدك الذكي، فيجيبك من دروس العلماء، ويدلّك على الدقيقة التي قيل فيها الجواب. | Ask your AI assistant, and it answers from scholars' lessons, with a link to the very minute. | Three assistant marks (drawn wordmarks, no logos) settle around the Faqieh mark. |
| link | يكفيك رابط واحد، تجده في صفحة المساعدات الذكية على موقع فقيه. | All it takes is one link, on Faqieh's AI assistants page. | faqieh.com/mcp in the drawn laptop; the camera lands on the link box; «نسخ» is clicked. |
| chatgpt | في ChatGPT، افتح المكونات الإضافية، وأضف خادمًا مخصّصًا، والصق الرابط، ثم اربطه. | In ChatGPT, open Plugins, add a custom MCP server, paste the link, and connect. | ChatGPT take: Plugins → Add → Add custom MCP server → name, link → No authentication → tick → Create → Connect. |
| claude | وفي Claude، أضف موصلًا مخصّصًا من الإضافات، والصق الرابط نفسه. | In Claude, add a custom connector from Plugins, and paste the same link. | Claude take: Plugins → Add → Add custom connector → link → Continue → Add. |
| gemini | وفي Gemini، اختر «مخصص» من التطبيقات المرتبطة، والصق الرابط، ثم اربطه. | In Gemini, choose Custom under Connectors, paste the link, and connect. | Gemini take: Customize → Connectors → + Custom → link → Next → tick → Connect → Connect (email chip hidden). |
| ask | ثم اذكر في سؤالك اسم فقيه: هل في الذهب الملبوس زكاة؟ | Then mention Faqieh in your question: is there zakat on gold jewellery that's worn? | One assistant (best take): the question is typed; the Faqieh tool call shows. |
| answer | فيبحث المساعد في كلام العلماء نفسه، ويعطيك الجواب مع رابط إلى موضعه في الدرس. | It searches what the scholars actually said, and gives you the answer with a link to that moment in the lesson. | The answer streams in; the link is clicked; faqieh.com opens at the moment; the sheikh's own audio plays (subtitled). |
| cta | اربط مساعدك بفقيه الآن، مجانًا، وبلا حساب. | Connect your assistant to Faqieh today. It's free, and no account is needed. | End card: Faqieh mark, faqieh.com/mcp. |

## Takes (owner's Mac Chrome, its work profile, 1440×900 CSS at 2×)

- Connect: ChatGPT ar UI, ChatGPT en UI, Claude (English UI only; shared), Gemini ar (`?hl=ar`), Gemini en.
- Ask: each assistant × «هل في الذهب الملبوس زكاة؟» / gold jewellery zakat (en); «صيام ست من شوال» as the alternate.
  Keep only answers whose link goes to a scholar not yet used (candidates: الفوزان 588545, اللحيدان 534861/535386).
- faqieh.com pages (the /mcp page and the linked media page) are recorded here at 60 fps, not on the Mac.

## Recorded takes (2026-12-09)

Frames: ~/faqieh-launch-src/mcp/takes-raw/<take> (2880×1800 JPEG, timeline.json), marks: mcp/takes/<take>.json.

| Take | Answer links to |
|---|---|
| claude-connect-2 | (setup; shared by both films; Claude names it «Faqieh») |
| claude-ask-ar-4 | الفوزان, 573379 at 0:04 (17 s clip «ما حكم زكاة الذهب الملبوس؟») |
| claude-ask-en-3 | ابن باز 525241 at 0:00 (zakat due) and الفوزان 594191 (not due) |
| chatgpt-connect-ar-1 / -en-6 | (setup; Arabic UI; plugin «فقيه» / «Faqieh») |
| chatgpt-ask-ar-2 | محمد بن مبارك الشرافي, 911004 at 30:43 |
| chatgpt-ask-en-2 | صالح اللحيدان, 401126 at 1:09 (chip logo is a broken image: frame it out) |
| gemini-connect-ar-1 / -en-2 | (setup; `?hl=ar`; account chip hidden) |
| gemini-ask-ar-1 | الفوزان, 588545 at 0:00 |
| gemini-ask-en-2 | الفوزان, 573432 at 0:03 (Gemini mis-orders the mixed Arabic/English line) |

## Build (2026-12-09)

- Narration: data/mcp/script-{ar,en}.json, the main film's narrator (Mazen Lawand, eleven_v4, «[speaking quickly]»),
  one take per language (scripts/gen_take.py; Arabic seed 2024 kept by scripts/try_take.py with data/mcp/checks.json).
  The owner approved the text; the delivery (quick vs normal) is still to pick: samples in
  out/review-2026-12-09/mcp-voice/.
- Wording change: the voice read «اذكر فقيه» as «اذكر فقيهًا» (a proper name on فعيل takes tanween), which sounds like
  "mention a jurist"; the line is now «ثم اذكر في سؤالك اسمَ فقيه: …» (pausal «فقيه» before the colon, checked by phonemes).
- Splits (data/mcp/splits.json): the three setup lines and the answer line are cut at their commas, so each step gets
  its own beat without touching the voice.
- Inserts (data/mcp/inserts.json): the question read out and the sheikh's answer as two clips with the recording's own
  gap between them (his video runs on under both). Arabic film: الفوزان (media 573379, YouTube kd4-JBQ8Hro). English
  film: ابن باز (media 525241, YouTube r-nC5DFNhUU), Arabic words plus an English line under them. Ibn Baz's first and
  sixteenth words are heard three ways (Scribe: «الثواب»/«المصوغ», Faqieh's transcript: «الصواب»); the film shows
  «الصواب» (the sense and Faqieh's transcript): the owner should confirm by ear.
- Picture: src/mcp/McpFilm.tsx (Mcp-ar, Mcp-en, and -debug variants with take times). The takes are public/mcp/*.mp4
  (~/faqieh-launch-src/mcp/assemble.py, 2880 × 1800, CRF 16) with marks in src/data/mcp-takes.json; faqieh.com is
  stills (capture/web/stills_mcp.mjs: /mcp idle, hover, copied; the lesson page) because another job held all six
  cores and real-time 60 fps capture dropped every frame. The lesson's video: public/video/lesson-573379.mp4,
  lesson-525241.mp4 (first 20 s).
- Edit model: each click of a take is pinned to the word that asks for it; between pins the take plays, holds before
  the next action, runs faster (≤ 2.6×, or typing and the assistant's wait, with a speed badge) or cuts with a 0.22 s
  dissolve where a wait is long. Dump the edit: `npx esbuild tmp/mcp/dump.tsx --bundle --platform=node --format=esm
  --loader:.json=json --external:remotion --external:react '--external:@remotion/*' --outfile=tmp/mcp/dump.mjs &&
  node tmp/mcp/dump.mjs ar`.
- Painted out: ChatGPT's English home greeting («Good to see you, .», the name removed by clean.js) until 3.06 s.
- Lengths: Arabic 81.9 s, English 76.8 s.

## v3 (owner feedback 2026-12-09, evening)

- **Both answers agree.** The English film showed ابن باز (zakat due); the Arabic one الفوزان (no zakat). The owner:
  "this could start a discussion … away from the main point". Claude's English answer was re-taken
  (~/faqieh-launch-src/mcp/rec/loop_claude_ask_nozakat.sh, loop_claude_ask_media.sh: kept only when the first link is
  a الفوزان lesson): claude-ask-en-6 cites الفوزان, media 573438 «هل في الحلي المستعمل للزينة زكاة؟» at 0:26 (six tries;
  none landed on 573379). Inserts fawzan438_q (0:07.45–0:14.20, cut before «وخصوصًا هذا الحلي من الفضة») and fawzan438
  (0:21.95–0:33.00); the clip's 7.8 s wait between them is cut on the clip's own cut to the sheikh (SPEC qFrom/aFrom).
  Every English answer Claude gave closed with a "scholars disagree" paragraph; the answer's box covers only the ruling
  and its link, so that paragraph stays in the dimmed part.
- **«مساعِدات», not «مساعَدات».** The voice read the plural with a fatha in «link» and «tips». Both re-recorded with
  «المساعِداتِ» (scripts/patch_line.py; checks.json requires «lmusaːʕi d»); «tips» ends «كلِّ مساعِدْ». The singular
  «المساعِدُ»/«مساعِدُك» in «answer_1» came out «مساعَد» on 20 seeds, so the line is now «يبحثُ في كلامِ العلماءِ نفسِه،».
- **Boxes measured, not eyeballed.** tmp/mcp/lines.py gives each text line's ink bounds on a take frame; tmp/mcp/spots.tsx +
  overlay.py draw every spot on the frame under it. Fixed: Claude's dialog (both boxes were a row low), the answer and
  link boxes (the English link box ran onto the next word), the pointer now clicks where the take's own pointer went to
  the link. The answer box glides to the link line instead of fading out and in. /mcp's requirements: a fresh load (the
  copy toast was still up), scrolled so Gemini's card is whole, and the camera visits each card as the box does.
- PR #597 merged and deployed; the /mcp stills are re-captured with the real Arabic labels.

## v4 (owner feedback 2026-12-10)

- **Step lists: one action per line.** No arrows and no wrapped lines: each line is a verb and, at most, one chip with
  the interface's own label (ChatGPT 9 steps, Claude 6, Gemini 8). A line's second action lights from its own word
  (`at` in STEPS, e.g. «اختر»/"choose"). The panel is 600 px wide so the longest English steps fit on one line.
- **No speed badges.** The recording still runs faster where it waits (typing, the assistants' replies), unmarked.
- **ChatGPT's Authentication menu, shown and clicked.** macOS draws a <select>'s menu outside the page, so the takes
  never had it (the take set the value by script). The film draws it (AuthMenu): the options as the page lists them
  (read from the page in both languages: OAuth / No authentication / OAuth or no authentication; «OAuth / بدون مصادقة /
  OAuth أو بدون مصادقة»), opening over the select with the checked item on it, the item under the pointer lit in the
  system blue, the pick blinking once, then gone; the page takes the new value only after that, as Chrome does.
  Fonts: Inter and Noto Sans Arabic (public/fonts, OFL) stand in for SF Pro and SF Arabic. Screen capture over ssh is
  not allowed on the Mac, so there is no photo of the real menu to match against; its measures are macOS's defaults.
- **Gemini, «+ مخصص» → dialog (Arabic 1:31) and «التالي» → consent page (1:33).** The line «اضغط «مخصص»، والصق الرابط،
  ثم اضغط «التالي»» is cut at its first comma's pause (SPLITS: 1.27 s Arabic, 1.09 s English, the quietest point,
  −69/−68 dB; the voice untouched) with 0.9 s more pause, so the dialog opens and the camera reaches it before the
  pointer moves (0.6 s travel). After «التالي» the consent page comes at real speed and is shown whole (2.1 s more
  before «حدّد مربع الموافقة»). The Arabic take's instant 31 px scroll to the box is eased over 0.5 s (EasedScroll:
  the frame before it moved up, the frame after it filling the foot; nothing outside the dialog changes). The
  English page needs no scroll. Gemini's own dialog animations (the dialog opening, the URL page giving way to the
  consent page) were caught in two or three frames each, so they played as hard jumps (qa_motion: JUMP 26 vs 2.6);
  the film dissolves between the settled frames either side over 0.28 s instead (GEMINI_ANIM, `dissolve` events).
- Lengths: Arabic 162.3 s, English 152.0 s. Rendered on main-pc: out/mcp-v4-{ar,en}.
