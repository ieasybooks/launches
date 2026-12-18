# مشايخ film: script draft 1

About 1:45–2:00. Arabic only, 9:16, on-screen text, 60 fps. Sent privately over WhatsApp/Telegram to scholars
whose lessons are on Faqieh, before the launch.

One timeline renders two kinds of film:

- **Generic:** addressed to «أصحاب الفضيلة», with the speaker wall and the platform's numbers.
- **Personal:** for one speaker id. Their name is spoken in a line generated for them, their photo and their own
  numbers open the film, the search demo lands inside one of their own lessons with their own voice, and their
  Faqieh page closes it. Everything personal is pulled from the public API; the demo search is chosen
  automatically from their clean transcript segments and checked with Scribe.

Narrator: **Hijazi** (`fkqevZRU7Xj52dY1CTkq`, ElevenLabs library, فصحى), the owner's pick from the audition below;
`eleven_v4`, stability 0.55, similarity 0.8, seed 2024.

| # | Narration | Picture |
|---|---|---|
| open | **Personal:** «فضيلة الشيخ {الاسم}، السلام عليكم ورحمة الله وبركاته.» **Generic:** «أصحاب الفضيلة، السلام عليكم ورحمة الله وبركاته.» | Personal: their portrait settles in, name beneath. Generic: the speaker wall, slow. |
| numbers | **Personal:** «في فقيه اليوم {عدد المواد} من دروسكم، في {عدد القوائم}، وأكثر من {الساعات} يمكن البحث في كلامها.» **Generic:** «يجمع فقيه دروس أكثر من مئتي متحدث، وقرابة مليون مادة، في مكان واحد.» | Their speaker page on a phone; the three numbers count up beside it. |
| what | «فقيه منصة مجانية بلا إعلانات، من مبادرة غير ربحية، تقرّب العلم الشرعي إلى طلابه، وتعينهم على فهمه.» | The Faqieh mark; «مجانية» and «بلا إعلانات» land on their words. |
| search | «يكتب الطالب سؤاله، فيصل إلى الموضع الذي تكلمتم فيه عنه، في الدقيقة نفسها.» | The real search, in their lessons; results with highlights; the media page opens at the minute. |
| voice | (their own voice, about 6–10 s, the found passage) | The transcript lights up word by word. |
| transcript | «ويقرأ تفريغ الدرس بجواره، ويبحث فيه، وينتقل إلى أي موضع بلمسة.» | The transcript panel: search inside it, tap a line, the player jumps. |
| study | «ويدوّن فوائده على مواضعها، ويحفظ ما يريد الرجوع إليه، ويتابع من حيث توقف.» | A note on a transcript line, a bookmark, «تابع الاستماع». |
| series | «وتُرتَّب دروسكم في سلاسلها، فيتابع الطالب شرح الكتاب من أوله إلى آخره.» | One of their playlists, items in order, progress marks. |
| audio | «ويستمع إليها في طريقه ولو أغلق شاشة هاتفه، ويقصّ الفائدة صوتًا ليرسلها إلى غيره.» | Lock screen with the lesson playing; then قص الصوت selecting a passage and sharing. |
| apps | «على الويب، وعلى آيفون وأندرويد.» | Laptop, iPhone, Android. |
| ai | «التفريغات تُنشأ بالذكاء الاصطناعي، ونعمل على تحسين دقتها باستمرار، وسنتيح قريبًا لمراجعين أن يدققوها يدويًا.» | A transcript line, calm; no animation that suggests errors. |
| ask | «ويسعدنا أن تدلّوا طلابكم ومتابعيكم على فقيه، لعلّ الله ينفع به.» | Light frame, the mark. |
| page | **Personal:** «وهذه صفحتكم فيه.» **Generic:** (no line) | Personal: their page URL, faqieh.com/ar/speakers/{id}, large and readable. Generic: faqieh.com. |
| close | «وجزاكم الله خيرًا.» | The mark, store badges, faqieh.com. |

## Personal numbers

Counts come from `GET /api/v1/speakers/{id}` and are spoken as words, rounded down to a natural figure
(for example 1,763 media → «أكثر من ألف وسبعمئة مادة»). Small counts are said exactly.

## Voice audition passage

«أصحاب الفضيلة، السلام عليكم ورحمة الله وبركاته. فقيه منصة مجانية بلا إعلانات، تقرّب العلم الشرعي إلى طلابه،
وتعينهم على فهمه. يكتب الطالب سؤاله، فيصل إلى الموضع الذي تكلمتم فيه عنه، في الدقيقة نفسها. ويسعدنا أن تدلّوا
طلابكم ومتابعيكم عليه، لعلّ الله ينفع به. وجزاكم الله خيرًا.»
