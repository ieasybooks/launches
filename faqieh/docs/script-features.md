# Feature films: plan (draft 1, 2026-11-17; owner answers the same day)

Seven films (film 8, MCP, dropped by the owner 2026-11-17), Arabic, 9:16 and 4:5, with on-screen text, 60 fps, 30–45 s each. Narrator Mazen Lawand at the main
film's pace. Every film opens on the logo and the feature's name over its first shot (≈1.5 s, so the picture moves from
the first frame) and ends on the main film's last card with its recorded «حمِّله الآن، وأنشئ حسابك المجاني.».

How these go past the main film:
- Composed for 9:16 first, then 4:5 (the main film was 16:9 first, then recomposed).
- Sound off first: feeds autoplay muted, so the picture and the on-screen words tell each film without audio.
- One scholar and one real lesson per film, his real voice heard; no scholar repeated across the series or from the
  main film; scholars from several countries; real searches, verified on faqieh.com.
- Real motion where it matters: phone flows (the Shorts swipe, the lock screen, share sheets) from screen recordings of
  the real apps, not stills.
- The camera goes close on the details that carry each feature (the matched word, the progress ring, the autosave
  check) and stays still while the cursor clicks.
- Frame checks on every render (motion, flicker), and the demo account restored and checked after every capture.

Product facts these rely on (checked on main, 2026-11-17): search opens from any page (button, «/» or Ctrl/⌘+K) with
results as you type; misspelled names still match («العسيمين» finds صالح العصيمي on the live API); filters by speaker,
channel, playlist, date and duration, five sorts. Transcript search is the «ابحث في التفريغ…» box; lines have «نسخ»,
and the transcript downloads as PDF, SRT or TXT. Notes and bookmarks sit on a transcript line; the notebook autosaves
(«حُفظت التغييرات»). «قص الصوت»: start/end from the playing time, preview, MP3 download (≤30 min); on phones «الملف
جاهز» → save or share; the share button offers «مشاركة من 12:34». Background playback on both phones (iOS Now Playing
with 15 s skips; Android media notification). Shorts: full-screen swipe feed, «افتح صفحة المادة», a «تذكرة» card (a
verse or hadith) every 7–10 shorts, «حان وقت التوقّف» after 20 minutes. No "series" on main (playlists only). MCP:
https://faqieh.com/mcp, no Faqieh account needed; Claude (custom connector, free plan allows one) and ChatGPT (Plus,
developer mode).

## 1. البحث في فقيه (≈40 s)
Story: a question → answers from inside the lessons as you type → narrowed to one scholar (typed with a spelling
mistake) → the lesson opens on the minute and the sheikh answers.

| Narration | Picture |
|---|---|
| اكتب سؤالك من أيّ صفحةٍ في فقيه… | A lesson page; the search opens over it; the question is typed. |
| فتظهر الإجابات وأنت تكتب، من كلام العلماء أنفسهم. | Transcript hits arrive under the typing, matched words lighting up, each with its minute. |
| ضيِّق النتائج بالمتحدث، ولو أخطأتَ في كتابة اسمه… | «تصفية»; the speaker filter; the name typed with a wrong letter; the right scholar comes up anyway. |
| …وبالمدة وتاريخ النشر، ورتِّبها كما تريد. | Date and duration chips, then «ترتيب النتائج»; the list settles. |
| ثم اضغط على النتيجة، فيبدأ الدرس من اللحظة نفسها. | Click; the lesson opens at the hit, the line glowing. |
| (the sheikh, ≈5 s) | His words light up in the transcript as he says them. |
| ابحث في التفريغات، والمواد، وقوائم التشغيل، والمتحدثين، والقنوات. | The five tabs flick by, each with real results. |

New UI (2026-12-06, owner: the first cut had a loading placeholder and taps too quick to follow): the iPhone in its
four-tab layout (الرئيسية، تصفّح، مساحتي، البحث); every tap shown as a fingertip and given time; loading states cut;
the lesson opens studying, on its video, the 22:57 line lit. Picture per line: search tab, field, the question typed in
two bursts with its answers arriving; the first answer lifted above the keyboard; filter (keyboard goes down), speakers,
«الشنكيطي» typed, the right man picked; «وبالمدّة وتاريخ النشر،» lights those two sections, «ورتّبها كما تريد» opens
the order; his answer tapped, the page pushed in; back; a dissolve to «الشنقيطي» searched; each tab tapped as it is
named («ابحث في التفريغات… والقنوات» re-recorded with short pauses, same voice and seed). ≈48 s.

Second cut (2026-12-06, owner: the jump from home to search, key sounds off the letters, the hint and the answers
swapping in one frame, a flicker in the speakers list, duration and date unreadable at the bottom, «متعدد» for
«متعدٍّ», the answers changing on the way back with no reason shown; one film, 9:16): the question typed a letter at a
time with a key sound on each letter's frame; the keyboard's rise drawn (the simulator's own pops in at once); every
change of the page's content dissolved over its own area, loading never shown; the duration's and the date's sections
opened in the middle of the frame, each lit as it is named; one tap closes the filters and opens the order; on the way
back the field is tapped at the question's end, the question deleted and «الشنقيطي» typed, his answers dissolving in on
«التفريغات»; the words on screen as written (the sheikh's own: «… لأنّ نفعَ طلب العلم متعدٍّ»). ≈52 s.

Result kinds (2026-12-06, owner: the speakers' and channels' taps were at the screen's edge, on chips half off it, and
the row jumped): «المواد» tapped where it is; the row of kinds then swiped to its end, the fingertip riding on it, and
«قوائم التشغيل», «المتحدثون», «القنوات» tapped whole on screen. The swipe is a second take (test10FeatureSearchTabs, the
same search set up again off camera) joined after the first (scripts/features/join_takes.py); the film draws the row's
motion from the frames before and after it (the simulator records a swipe unevenly). Each kind's results go to the blank
page and come in from it (two lists dissolved into each other read as a ghosted page).

Owner's second list (2026-12-07): every tab tap is seen close: the camera goes in on the floating tab bar (an unhurried
1.4 s), the search tab is tapped there, and it comes back out to the search page (the first line now starts at 3.0 s);
the date section's ring runs down round the filters' panel's own bottom edge (it had cut off the panel's last strip).

## 2. البحث داخل التفريغ (≈38 s)
Story: one sentence somewhere in a two-hour lesson; found in seconds.

| Narration | Picture |
|---|---|
| درسٌ طوله ساعتان، وتبحث فيه عن جملةٍ واحدة. | A two-hour timeline; the playhead hunts back and forth. |
| افتح التفريغ، واكتب كلمةً منها، | «التفريغ»; «ابحث في التفريغ…»; one word typed. |
| فيُظهر لك فقيه كلَّ موضعٍ قيلت فيه. | The transcript collapses to the matching lines, the word highlighted in each. |
| اضغط على الوقت، واسمعها من الشيخ نفسه. | A tap on the time; the player jumps. |
| (the sheikh, ≈6 s) | The line lit as he speaks; the transcript follows him. |
| انسخ منه ما تشاء، أو نزِّله كاملًا. | «نسخ» on a line; «تحميل التفريغ»: PDF, SRT, TXT. |

New UI (2026-12-06, the owner's order: a single 9:16 film each of 2, 3 and 4 for review first): سعيد الكملي (Morocco),
«الجزء الأول - شرح منظومة الألبيري في الأدب» (media 2098, 2:01:33, filmed), on the iPhone (capture/ios test12F2Take).
The lesson watched (his video in the player), its length drawn under the first line (0:00 … 2:01:33, the playhead
looking); «ابدأ الدراسة» opens the transcript; «البحث في التفريغ», «الكنز» typed a letter at a time; ✓ puts the keyboard
away: the lines that hold the word (ranked, «الكنز» lit in each); the list nudged up; 1:03:29's time tapped: «الكنز
الوحيد الذي إذا أنفقت منه زاد، هو العلم.» (his voice, 1:03:44); the line's «نسخ» («نُسخ نص التفريغ»); «أدوات الدرس»,
«تنزيل التفريغ»: PDF, SRT, TXT. Lines s2 and s5 cut at their pauses (data/f2/splits.json). ≈35 s.

Owner's fixes (2026-12-07): every sheet's opening is named in the line («اضغط «ابدأ الدراسة» لتفتح التفريغ، واكتب كلمة
منها،» and «انسخ منه ما تشاء، أو افتح «أدوات الدرس» ونزّله كاملًا.»), each tapped as it is said; «درسٌ» with its tanween;
«فيُظهِر» became «فيُريك» (the voice read «فيَظهَر» in twelve tries whatever its vowels); the drawn timeline's track ends
clear of «2:01:33». The narration is checked by phoneme recognition (scripts/try_take.py, scripts/patch_line.py with
data/<film>/checks.json: ~/faqieh-launch-src/asr/phones.py, wav2vec2 XLSR-53 espeak), which hears the short vowels and
tanween Scribe drops. ≈38 s.

Owner's second list (2026-12-07): «واكتب كلمة منها» became «واكتب كلمة من الجملة»; «فيُريك» is spelled out
(«فَيُرِيكَ فَقِيهٌ»: it had come out «فيُرِك», Scribe heard «فيرك»); the timeline is laid out as a row, the track with the
same gap before «2:01:33» as after «0:00»; the list's drag is a fling (the finger lifts mid-list; it had lifted over the
header, on its search button), drawn from the take's own frames at their measured offsets (924 px, more than the list's
band: with only the frames before and after, the lines between were the wrong ones and changed when the drag ended) in
whole pixels, and it runs down to the tab bar's pill; the tools' sheet rises down to the pill too (the page's lines
between had stayed lit under it). ≈39 s.

## 3. أدوات المدارسة (≈42 s)
Story: one student, one lesson, studied properly, then picked up again days later.

| Narration | Picture |
|---|---|
| طالبُ العلم لا يكتفي بالسماع. | A lesson playing; the transcript following. |
| دوِّن فائدتك على السطر الذي قيلت فيه، | «إضافة ملاحظة» on the line; the note typed; it settles on the line. |
| واحفظ الموضع لترجع إليه، | «إضافة إشارة مرجعية»; the bookmark fills. |
| ولخِّص الدرس في كُنّاشتك، فتُحفَظ وأنت تكتب. | «الكُنَّاشة»; a summary and three points typed; «جارٍ الحفظ…» → «حُفظت التغييرات». |
| وتجد ذلك كلَّه في «مساحتي»، | مساحتي: the note, the bookmark, the notebook, «تابع التعلّم» with its progress bar. |
| وتتابع من حيث توقفت. | «متابعة الاستماع»; the lesson resumes on the minute; the sheikh (≈4 s). |

New UI (2026-12-06): سامي الصقير (Saudi Arabia), «اللقاء الشهري… كتاب منهج السالكين (17)» (media 272560, filmed in the
Prophet's Mosque), on the iPhone (capture/ios test13F3Take; capture/clean_f3.mjs empties the lesson's notes, bookmarks
and notebook first). The sheikh's own «ولهذا قيل: العلم صيد، والكتابة قيده» comes right after the first line, on the 48:17
line; the note «قيّد الفوائد أوّلًا بأوّل.» is written on that line and saved; «حفظ» keeps the line; الكُنَّاشة from «أدوات
الدرس»: «الحفظ مع التقييد، والمراجعة كل أسبوع.», «حُفظت التغييرات» lifted; مساحتي («تابع التعلم», the tools' counts);
«متابعة الاستماع» pushes the lesson back in and he goes on: «قيّد صيودك بالحبال الواثقة.» (his video waits, paused, while
the student writes). ≈46 s.

Owner's fixes (2026-12-07): «دَوِّن» (read «دُونَ» in every try) became «اكتب فائدتك على السطر نفسه،» (which also drops
«قيلتْ فيه», read «قيلتَ»); the notebook line names its sheet: «ومن «أدوات الدرس» افتح كُنّاشتك، ولخّص فيها الدرس، فتُحفظ وأنت
تكتب.» (recorded spelled «كُونْنَاشتَك»: «كُنّاشتك» came out «كِناشتك»); the jump to مساحتي goes old → blank → new without
the player's YouTube cover; «متابعة الاستماع» lets the finger lift before the lesson is pushed in (its ring had sat on
«ابدأ الدراسة» on the page coming in, read as a tap that did nothing), and the page pushed in is the one the app opens from
مساحتي (second take, capture/ios test20F3Resume: on its audio, his video drawn). ≈45 s.

Owner's second list (2026-12-07): «فتُحفظ» was read «فتَحفظ» in all 22 tries, whatever its vowels, so the end became
«فيحفظها فقيه وأنت تكتب.», spliced onto the line's own approved beginning at its pause (scripts/patch_tail.py: the
«كُنّاشتك» there took many tries); «حُفظت التغييرات» is no longer lifted; the camera goes in on the tab bar for مساحتي and
back out to its page; the sheets rise down to the tab bar's pill. ≈46 s.

## 4. الاستماع في الخلفية (≈35 s)
Story: the lesson leaves the screen and goes with you.

| Narration | Picture |
|---|---|
| الدرسُ لا يحتاج أن تبقى أمام الشاشة. | iPhone: a lesson playing as video. |
| اختر «صوتيات»، | The switch to «صوتيات»; the waveform. |
| وأغلق الشاشة، والشيخُ يُكمل درسه. | The screen goes dark; the lock screen lights with the lesson; his voice carries on (≈5 s). |
| وتحكَّم فيه من شاشة القفل. | iOS Now Playing: 15 s back, 15 s on; Android: the media notification. |
| في طريقك، وفي عملك، الدرسُ معك، على آيفون وأندرويد. | Both phones, the same lesson, the clock running on. |

New UI (2026-12-06): عثمان الخميس (Kuwait), «40 من 50 | كن في الدنيا كأنك غريب | الأربعون النووية» (media 24823, 4K
studio). The iPhone simulator's lock screen cannot be shown (its Now Playing card draws no artwork and no buttons, and
the system's words are English), so the film runs on the Android phone (capture/android capture_f4, a recorded take at
9:41): the lesson on its video; «صوتيات»; the screen off while he goes on: «اغتنم فراغك قبل شغلك. كونك فارغًا الآن، احرص
على طلب العلم.»; the lock screen's card, pause and play; then both phones, the iPhone on its «صوتيات» page.

Owner's fixes (2026-12-07): «صوتيات» shows only while the lesson is paused, so the line became «أوقف الفيديو، واختر
«صوتيات»،» and the opening was re-recorded (capture_f4b): his video playing, a tap for YouTube's controls, its pause,
the switch back, «صوتيات»; the iPhone's page is held before its take locks the screen (it went dim at 0:24). ≈32 s.

Owner's second list (2026-12-07): the pause no longer stutters. The emulator played YouTube unevenly under its controls
(and the take was held still for the finger), so his video stays drawn until it stops, with YouTube's controls laid over
it (public/features/f4b/yt-controls.png: taken from the take's frame 11.2 s over the clip's 20.04 s), and it arrives at the
frame the take stopped on (clip 20.32 s) as the take's own paused frames take over. ≈32 s.

## 5. قص الصوت ومشاركة الموضع (≈40 s)
Story: a sentence worth sending; sent as a clip, then as a link that opens on its minute.

| Narration | Picture |
|---|---|
| سمعتَ كلمةً تودّ لو يسمعها غيرك؟ | A lesson playing; a sentence lands. |
| حدِّد بدايتها ونهايتها، | «قص الصوت»: «ضبط البداية هنا», «ضبط النهاية هنا»; «مدة الاختيار». |
| واستمع إليها… | «معاينة الاختيار»: the clip itself, the sheikh (≈6 s). |
| ثم نزِّلها مقطعًا صوتيًّا، وأرسلها من هاتفك. | Android: «تنزيل الاختيار» → «جارٍ إنشاء المقطع (…٪)» → «الملف جاهز» → «مشاركة» → the share sheet. |
| أو أرسل رابط الدرس، يبدأ من الدقيقة نفسها. | iPhone: «مشاركة من 12:34»; the link opens the lesson on 12:34. |

New UI (2026-12-07, after the owner's "they are good, start on the rest of them"; 9:16 for review first): خالد إسماعيل
(UAE), «شرح رياض الصالحين ٢٧١ - باب الكرم والجود» (media 279342, filmed in a mosque), on the Android app (capture/android
capture_f5, one recorded take): the lesson studied on its video; «أدوات الدرس» → «قص الصوت»; «ضبط البداية هنا» as he
begins and «ضبط النهاية هنا» as he ends (18:47–18:59); «معاينة الاختيار»: «إن كنت تحفر بئرًا حتى يشرب الناس من الماء،
فأنت عندما تكفل داعيًا أو معلّمًا، فأنت تسقي قلوب هؤلاء الناس من العلم النافع» (his clip, 11.4 s, three captions);
«تنزيل الاختيار» → «الملف جاهز» → «مشاركة» → the system's sheet («مشاركة ملف واحد»); the lesson's share button → «مشاركة
من 18:47» → the sheet with the link (…?t=1127); the iPhone (capture/ios test16F5Phone) opens the lesson on 18:47. ≈36 s.

Owner's fixes (2026-12-07): the start and end are written, not set with «ضبط … هنا» (re-recorded, capture_f5b: the
start field tapped, 00:18:47 typed a digit at a time, the end's 00:18:59, the keyboard put away by its ⌄ key; the
keyboard's rise drawn: the app redraws the page small for a frame); the line names each step: «افتح «أدوات الدرس»،
واختر «قص الصوت»، واكتب بدايتها ونهايتها،»; the opening reads «سمعتَ كلمةً، وتمنّيتَ لو يسمعها غيرك؟» («تودّ» came out
«تُود» and «سمعتَ» «سمعتُ» with it); the taps whose answer covers the finger (the tools' sheet, «قص الصوت») lift before it;
both shares go from the dialog straight into the sheet's backdrop (the app shows the bare page for half a second
between: cut). ≈43 s.

Owner's second list (2026-12-07): both system share sheets rise, and the file's goes back down, drawn from their settled
frames (the emulator recorded each slide in a few uneven steps); the camera has 0.9 s to go up to the lesson's bar after
the file's sheet (it had raced there while the share button was tapped). ≈43 s.

## 6. المقاطع القصيرة (≈38 s)
Story: short benefits that lead to the full lesson, and a feed that knows when to stop.

| Narration | Picture |
|---|---|
| فوائد قصيرة، من دروس أهل العلم. | Home: «فوائد من دروس أهل العلم» → «شاهد»; the feed goes full screen. |
| (one short, ≈5 s) | Real swipes between real shorts; one plays with sound. |
| وكلُّ مقطعٍ يدلّك على درسه كاملًا. | «افتح صفحة المادة»; the full lesson opens. |
| وبين المقاطع، تذكرةٌ تقرؤها على مهل. | The «تذكرة» card and its countdown. |
| وبعد عشرين دقيقة، ينبّهك فقيه أن تتوقف. | «حان وقت التوقّف», with a suggested lesson. |
| مقاطعُ قصيرة، تحترم وقتك. | The feed fades; the line holds. |

New UI (2026-12-07): on the Android app (capture/android capture_f6a, capture_f6b). Faqieh's shorts are their own media
(there is no link from a short to a full lesson), so the second line became «ومن كلِّ مقطعٍ، تصلُ إلى دروسِ الشيخِ كاملةً»:
the short's title opens its page, whose «شاهد أيضًا» starts with the speaker's lessons. Home's «مقاطع قصيرة» («فوائد من
دروس أهل العلم»), عبدالقادر العثمان's (Syria) «آية من كتاب الله تعالى أقعدت عمر رضي الله عنه شهرا» (media 214043) tapped:
its first 6.5 s with its sound («عمر رضي الله عنه كان يعس في سكك المدينة في الليل، فسمع قارئًا يقرأ…»); its page; then a
real 20-minute session from «شاهد»: the swipe onto its first «تذكرة» (الأعراف 205, with its countdown) and, at 22 minutes,
«حان وقت التوقّف» («أمضيت هنا 22 دقيقة»). The rail's own swipes are cut (they passed a football clip on production,
reported to the owner). ≈34 s.

Owner's fixes (2026-12-07): the short before «تذكرة» stalls in the take for 0.4 s (jumped); after «تذكرة», the feed moves
on (drawn, as its deck moves: page under page, the bars fixed) to the session's 22nd short while it still plays, then to
«حان وقت التوقّف» (no dip through black, no ended short on YouTube's grey end card, no black band in the move); the
end screen's lift has room round the hourglass. ≈34 s.

## 7. المتحدثون وقوائم التشغيل (≈38 s)
Story: follow one scholar's course from its first lesson to its last.

| Narration | Picture |
|---|---|
| أكثر من مئتي متحدث، لكلِّ واحدٍ منهم صفحته. | «تصفّح» → the speakers → one page: photo, hours, lessons. |
| فيها دروسُه، مرتّبةً في قوائم التشغيل. | «قوائم التشغيل» → a playlist, its lessons numbered. |
| تابِع القائمة درسًا بعد درس، ويحفظ فقيه أين وصلت. | The progress ring: «شاهدت 12 من أصل 40». |
| وابحث في دروس متحدثٍ واحد، أو قائمةٍ واحدة. | The search opens scoped: «البحث ضمن: …». |
| وأضِف من تتابعه إلى المفضّلة. | «تفضيل». |

New UI (2026-12-07): the native apps have no way to search inside one playlist's lessons (the web's «البحث ضمن» lives in
the site's navbar, which the apps replace; a playlist's own field matches lesson titles only), so the search line became
«وابحث في قوائم تشغيله» (the speaker page's own playlist search). لبيب نجيب عبدالله (Yemen) and his «شرح بداية الهداية
للإمام الغزالي رحمه الله تعالى (مكتمل)» (playlist 408, 28 filmed lessons), on the iPhone (capture/ios test17F7Take; the
demo account has lessons 1–24 watched and lesson 25 left at 1:10, capture/setup_f7.mjs): تصفّح, «لبيب» typed in the
speakers' search, his page; «تفضيل» (his heart filled); «بداية» typed in his playlists' search, the course with its ring
(86%); its page; the ring lifted; lesson 25 opened where it was left: «والآن يشرع رحمه الله تعالى في الكلام على آداب
المتعلم. ونحن جميعًا متعلمون، نحتاج إلى هذه الآداب.» Lines: «أكثرُ من مئتي متحدّث، لكلِّ واحدٍ منهم صفحتُه.» «أضِفْه إلى
مفضّلتك،» «وابحثْ في قوائمِ تشغيلِه،» «وتابِعْ دروسَها درسًا بعد درس،» «ويحفظُ فقيه أين وصلتَ.» ≈37 s.

Reworked (owner 2026-12-07: "explain to the watcher that they can search for a speaker, a channel, or a playlist from
the browse tab in the app … You went deep"): «المتحدثون والقنوات وقوائم التشغيل», nothing opened, one iPhone take
(capture/ios test19F7Browse): the app's home; تصفّح, its three lists lifted as the first line counts them; «لبيب» in the
speakers' search: his card; «القنوات», «لبيب» again: his channel («د. لبيب نجيب عبدالله»); «قوائم التشغيل», «شرح بداية
الهداية» typed: his course first. Lines: «أكثرُ من مئتي متحدّث، ومئتي قناة، وعشرين ألفَ قائمةِ تشغيل،» «ابحثْ فيها من
«تصفّح»:» «عن الشيخِ باسمِه،» «أو عن قناتِه،» «أو عن قائمةِ تشغيلٍ بعنوانِها.» The demo account's state for the first
version was put back (lessons unmarked, لبيب نجيب not a favourite, lesson 25 off «تابع التعلم»). ≈27 s.

Owner's second list (2026-12-07): the opening goes in on the tab bar (1.35 s, not 0.1 s) for تصفّح and comes back out
to its page before the first line; «تصفّح» is read with a fatha (it had come out «تَصَفُّح»); the three lists are lifted by
one lens of the selected pill's own shape that glides from one to the next as they are counted (the square rings had cut
into their neighbours), the tab by a ring round its own bubble, the cards by rings round their own corners. ≈29 s.

Owner's third pass (2026-12-07): the fatha take still said «تَصَفُّحْ» (its phonemes «t a s a f ɔ h»: the check only
refused a long «uː»). Written «تَصَفْفَحْ» (the doubled ف spelled out) the voice reads the verb in all of 11 seeds: «…f a ħ»,
the last vowel's F2 ≈ 1400–1600 Hz against ≈ 850–900 for the noun (tmp/r4/v3.py; references: «قال لي: تَصَفَّحْ.» against
«نصيحتي: تَصَفُّحْ.»). data/f7/checks.json now wants «f+[aɑæɛ][hħ]» and refuses «f+[uoʊɔ]». Seed 2030, 2.20 s.
Owner, after hearing it (2026-12-07): "it is not working" — the tab is not named: the line is «ابحثْ فيها:» (seed 2030,
0.99 s, solo; phonemes «eː b h a θ f iː h a», the takes that lost the «ث» left out), and the ring on the tab that went
with the word is gone (the opening's close-up still shows the tap on تصفّح). ≈28 s.

All films (2026-12-07): the end card's line is «فقيه… حمِّله الآن، وأنشئ حسابك المجاني.» (data/cta), film 1 included.

All films, 4:5 (2026-12-07): the feature's name must never lie over the phone. In 4:5 the phone sits close under it
and its top passes under the name as the camera moves; the wall's band (TopVeil) is in before the camera moves and reaches
below the name's last line while it is up: films 2–6 from 0.8 s, 90 px taller until s1 (4:5 only: in 9:16 the name has
gone first); films 1 and 7 (the opening closes on the tab bar from 0.65 s) from 0.25 s in both shapes, 4:5 taller by
90 px (film 1) and 200 px (film 7: its name takes two lines), back only once the name has gone. Films 1 and 7's 9:16
were made again for it (film 1 v6, film 7 v8). Film 7's 4:5 opening phone also starts lower (its top at 440 px, below
the name's second line) for the 0.65 s before the camera closes on the tab bar, and its name leaves 0.4 s after the tab
is tapped (not at the first line): the browse page's photos came up under it as the camera went back out (in v5 too).

All films (owner's second list, 2026-12-07): a keyboard put away showed the page without it for one frame before its
drawn slide (the cut to the page after lands 0.01 s before the slide starts; films 2, 3, 5 and 7, and film 1's own
drop): every drawn drop now starts 0.012 s early. Film 6 passed as it was.

## Owner answers (2026-11-17)
1. Film 7 shows playlists (no series): «المتحدثون وقوائم التشغيل».
2. Film 6 may show the «تذكرة» card (a verse preferred).
3. Film 8 (ChatGPT/Claude) is skipped.
The rest of the plan was agreed; film 1 is built first.

# Films 8–11 (owner 2026-12-07: "I agree on 8 and 9 … build the 9:16 version of each of them, show it to me and let me decide")
Four more, picked from two rounds of proposals: «مشايخك في مكان واحد», «من الحاسوب إلى الهاتف», «ما الدرس الذي سمعته
أمس؟», «حسابك في ثانية». Same rules as 1–7 (one new scholar and one real lesson each, his own words, the real apps), 9:16
first. Scholars and lines found by search over the transcripts (~/faqieh-launch-src/f8-11/picks.md); narration checked by
phonemes (data/f<n>/checks.json).

## 8. مشايخك في مكان واحد
ماهر ياسين الفحل (Iraq): 4,313 hours, 280 playlists. iPhone take capture/ios test26F8Take: تصفّح; «الفحل» typed; his
card's heart; the name erased: the list again, his card first; his page; «المواد», «مقاطع قصيرة»; his hours; «المواد»,
«كتاب الاستئذان» typed in its search; the lesson 905552 on its video: «فهذا العلم دين، وانظروا عمّن تأخذون دينكم، كما قال
محمد بن سيرين» (1:04:52, hosted audio). Lines: «لكلٍّ منّا مشايخُ يتابعُ دروسَهم.» «ابحثْ عن شيخِك، واضغطِ القلبَ على
بطاقتِه،» «فيتقدَّمُ على غيرِه في القائمة.» «وافتحْ صفحتَه: قوائمُ تشغيلِه، ودروسُه، ومقاطعُه القصيرة،» «وساعاتُ علمِه
كلُّها، في مكانٍ واحد.» «وابحثْ في دروسِه عمّا تريد.» His newest lessons are vertical (1080×1920) and show pillarboxed
in the app's player, so the film opens a landscape one. The demo account's favourite is cleared after each take
(capture/setup_f7.mjs unfav 30). v1: 38.5 s, −14.9 LUFS → out/review-2026-12-08/feature8-scholars-9x16-v1.mp4. The
simulator's recorder stalled in one take (letters bunched, later steps 22 s early) and started 10 s late in another:
re-recorded; the lessons' search scrolls the page up 228 px with the keyboard and back at the 10th letter (the film holds
it up and draws the field's later letters there).
Owner review of v1 (2026-12-08): the hours' lens reached the social links under them (now the stats row only, 499–571);
a video's frame in the search field from the 10th letter (the field was read at a film time as a take time) and the two
pages dissolved into each other after typing. v2: the field's letters from their own frames, the results updated in
place, and the page drawn going back down 227 px as the keyboard goes.
Owner review of v2 (2026-12-08): still a glitch at 0:23 — the results changed with the keyboard up, the list under the
keyboard's glass (and in the gap above its ^ ˅ ✓ bar) changing out of step with the list above it. v3 (38.5 s) does it
as film 1: the list kept while typing, ✓ 0.35 s after the last letter, the keyboard going over the page's blank (the
take's own keyboard over the app's blank list at 98.77 s, the hint behind the bar's edge painted out), a clean tab bar
(the take at 30 s) while the page is blank, the results fading in once the keyboard is down; the lesson's tap unchanged.

## 9. من الحاسوب إلى الهاتف
أحمد النقيب (Egypt), «3 | تفسير سورة الإنسان» (316495): on faqieh.com (capture/web/record.mjs f9: a 60 fps recording of a
real Chromium on a virtual screen, 1440 × 900 at 1.5×, studying, so the source's comments are never on screen) a note
«القليل الدائم خير من الكثير المنقطع» is written on the 1:37 line and the lesson paused at 2:01; on the iPhone مساحتي
offers the lesson and the note. PRODUCT FLAW found and reported (2026-12-08): the web player saves the position every
30 s and on in-site navigation only, not on pause or when the tab closes: the phone showed 1:47. Film waits for the
owner's choice (fix the site, or film the computer leaving the lesson through the site).

## 10. ما الدرس الذي سمعته أمس؟
مشهور حسن آل سلمان (Jordan), «فتاوى الجمعة 1-5-2015» (294253): «وآفة العلم، كما يقول الإمام الزهري: النسيان. آفة العلم
النسيان.» (23:36). السجل groups by day («اليوم», «أمس», then weekdays, the device's time zone: Amman): the lesson is
played one day and filmed the next, so it sits under «أمس». Lines: «ما اسمُ درسِ الأمس؟» «افتحْ «مساحتي»، ثم «السجل»:»
«تجدُ فيه دروسَك كلَّها، باليومِ والساعة، وأين توقَّفت.» «احذفْ منه ما شئت،» «واضغطْ درسَك، فيُكمِلُ من حيثُ توقَّفت.»
(«سمعتَه» was read «سمعتُه» in every take: reworded.) A trial take (2026-12-08) found two PRODUCT FLAWS, reported:
السجل groups by the server's UTC day but names the group in the phone's time zone (two «اليوم» headings for an Amman
user after midnight), and the delete confirmation's buttons read «Cancel»/«OK» on the English-language capture iPhone.
On hold for the owner.

## 11. حسابك في ثانية
مطلق الجاسر (Kuwait), «شرح صفوة أصول الفقه للسعدي | المجلس الأول» (99219): «من سلك طريقًا يلتمس فيه علمًا سهّل الله له
به طريقًا إلى الجنة» (1:27:09). Two iPhone takes joined (scripts/features/join_takes.py f11 f11a): a visitor (a second
web store, never signed in: test22F11Visitor) saves the 1:27:05 line → the sign-in sheet (Google, Apple, email); the
demo account (test23F11Account) saves it, then مساحتي, the settings, «إدارة الحساب», «حذف الحساب» (never tapped). Apple's
own sheet is not filmed (no Apple account may sign in to the demo): the finger lands on Apple's button and the sheet goes
down on the signed-in lesson. The demo account's email on the settings screens is painted over with
«abdullah@example.com» (scripts/features/patch_email.py). Lines: «فائدةٌ تريدُ أن تحفظَها؟» «سجِّلْ دخولَك بجوجل أو
آبل، بلمسةٍ واحدة،» «فيحفظُها لك فقيه،» «وتجدُها في «مساحتي»، مع ملاحظاتِك وسجلِّك.» «الحسابُ مجانيّ، ولا نبيعُ
بياناتِك، ومن الإعداداتِ تحذفُه متى شئت.» v1: 35.1 s, −14.4 LUFS. The demo account's bookmark on 99219's line is removed
after takes (capture/setup_f811.mjs unmark 99219 5225.1).
Owner review of v1 (2026-12-08), fixed in v2 (36.8 s): take2.py had matched the visitor take's marks to the transcript's
own scroll (shift −6.92 s; truly +0.63 like the second take's): v1 showed the 1:26:45 line, then 1:27:05 at the ⋮, and
the finger on «حفظ» over an empty header (the actions bar never shown). Marks of the first take +7.55 s; the sheet now
rises 0.22 s after «حفظ» (its ring gone). The tab bar: its own pill animation from the take, then a clean bar held to
the end (the page under its glass, and a button there during the scroll, read as glitches; the drawn scroll now reaches
the screen's foot under it). s4 now «وتجدُها في «مساحتي»، مع كُنّاشاتِك وملاحظاتِك وسجلِّك.», split at its comma: the
camera goes down to the four cards, the saved line's lifted in the pause, then each card whole as it is named. The voice
read «كَنّاشاتك» with every seed: written «كُونَّاشاتِك» for it (seed 2026; phonemes k o n a ʃ aː t i k). The delete lens
covers its whole card.
Owner review of v2 (2026-12-08): «كُونَّاشاتِك» sounds very weird (the diacritising recogniser writes it «كوناشاتك»: a long
vowel). 38 readings of eleven spellings (tmp/f11r/variants.py → audio/vo/f11/ar/variants/): with the take's «[speaking
quickly]» every spelling came out «kənna»/«kanna»; without the tag every one read «kunna». Sent for the owner's ear
(out/review-2026-12-08/f11-kunnashat/): 0 the v2 line; 1 «كُنَّاشاتِك», 2 «كُنَّاشَاتِكَ», 3 «كُنْنَاشَاتِك» (no tag, 4.9–5.0 s,
all of checks.json passing); 4 «كُنّاشاتك» quick (as the rest of the film, read «kanna»).
Owner (2026-12-08): 1–3 good, 0 and 4 not; film 8 v3 approved. v3 uses reading 2 (the owner's spelling, seed 2024, no
tag), spliced by tmp/f11r/use_take.py as patch_line.py would (v2's line kept in tmp/f11r/v2-backup/): s4 4.64 → 4.91 s,
the split at «مع» (1.69 + 3.22 s), the notebooks' lens on «كناشاتك»; the film 37.04 s. A re-run of gen_take.py or
patch_line.py on s4 would undo it (both read with the tag): run use_take.py again.

## All iOS films: the island (owner, 2026-12-08)
"Why the notch looks like this?": every simulator take carries the simulator's own Dynamic Island (1206 px screen:
x 460.25–745.25, y 41.25–152.25), and the drawn iPhone (src/parts/devices.tsx IPhone) painted a wider, higher pill over
it (left w/2 − 0.155w, top 0.027w, 0.31w × 0.092w): the recorded one showed 8 px below the drawn one, both greyed under
the caption's veil. The drawn island is now the recorded one's size and place (half a pixel larger all round). Films 1–5
and 7 (both shapes), 8 and 11 (9:16) re-rendered (~/faqieh-launch-src/render-island.sh), each compared frame by frame
with its approved render (tmp/island/compare.py: 16×16 block means; only island-sized changes allowed). Film 6 draws no
iPhone; the main and مشايخ films' iPhone screenshots carry no island (src/parts/screens.tsx IPhoneScreen unchanged).
Deliverable set after the fix: out/final-2026-12-08/ (all 16 files, film 6 copied unchanged; 8 and 11 in 9:16 only); report tmp/island/report.txt.

## Films 8 and 11 in 4:5 (owner 2026-12-08: "render 4:5 for 8 and 11")
Checked first as stills every 1.2 s (tmp/f45b). Film 8 needed nothing: its openings follow the 4:5 rule above (the band
in from 0.8 s, 90 px taller until s1) and its captions sit over the veiled status bar as in films 1–7. Film 11's 4:5
put page text under the narration's words in held shots, where 9:16 has room above the page: the sheet's «تم» /
«تسجيل الدخول» bar behind «فائدة تريد أن تحفظها؟»; the transcript's text behind «وتجدها» at the tab bar; the resume
card's time and «متابعة الاستماع» behind «وتجدها في «مساحتي»، مع / كُنّاشاتك…» for the whole cards shot (its tab bar
cut by the frame); the island under «ومن الإعدادات…». 4:5 only (9:16 compared: no changed blocks): the sheet framed
from row 270 under a 120 px top (its bar just under the line); the tab bar reached by a pan at the lesson's scale, bar
at 1240 (the video under the line); the cards at 0.86 with row 1210 at y 80 (the resume card's blank foot and the
space above «أدوات الدراسة» under the line, the tab bar whole), the band down 105 px while there (cards' tops clear),
and s4 shown as its two parts, each one line; مساحتي and the settings framed rows 183–2173 (60 px lower). Moves
still pass page under the words, as in 9:16 (the resume card on the way down, the settings' scroll).
Renders: out/features/f8/feature8-4x5-v4.mp4 (38.5 s, −14.9 LUFS) and f11/feature11-4x5-v4.mp4 (37.1 s,
−14.3 LUFS); 0 FLICKER, qa_motion as their 9:16. Copied to out/final-2026-12-08/ (the set is now complete: 18 files).

## Films 9 and 10 in 4:5 (owner 2026-12-09: both 9:16 approved — film 9 v4, film 10 v2 — "give me the 4:5 versions")
Checked first as stills (every ~1.5 s, then the openings at 10 fps, the top 600 px). Three 4:5-only changes (9:16 code
paths unchanged): film 9's line shot puts the 1:37 line at y 790 instead of top + 0.42 × band (728): at 728 the screen
ended 44 px above the frame's foot and its black lower bezel lay along it as a bar (in 9:16 the laptop's base shows
below it); film 9's name leaves at 1.8 s (not s1, 2.2 s): the laptop's top edge rose under its line from ~1.9 s;
film 10's opening phone is framed rows −330…SH+90 (not −90…): its top sat under the name's dots and passed under them
as the camera began to move with the name still up. Captions over the veiled status bar / nav bar are as in the
approved 9:16 (and films 1–8).

## 12. نتائج بحثك في جدول (owner 2026-12-09: "3 is good … do it and let me see it. only 9:16 so we agree first")
Why a 12th: the owner's release plan is the main film alone on launch day, then two feature films a day for six days.
The owner turned down «أكمل الشرح حتى آخره» (lists and cards don't mark watched lessons, and no platform change before
launch) and picked the search export: «تحميل النتائج» on the search's results downloads an Excel file of the first 100
hits (transcript tab: النص، التوقيت، المادة، المتحدثون والقنوات، الرابط, the link opening the lesson at its second).
For teachers, imams preparing a خطبة and researchers; filmed on the computer.

Query «يوصيني بالجار» (the hadith «ما زال جبريل يوصيني بالجار…», a classic Friday-sermon subject). Its 15th hit (sheet
row 17) is خالد المصلح (Saudi Arabia), «شرح رياض الصالحين (39) باب حق الجار والوصية به (2) حديث "ما زال جبريل يوصيني
بالجار"» (445302, 1080p, a mosque, the hadith captioned in his own video) at 0:17; he reads it at 25.10–31.60 of the
hosted audio (YouTube 0.0354 s behind; public/video/lesson-445302-15.mp4 from YouTube 15 s). The first hits' scholars
read it far slower (عيسى المسملي: 12 s).

PRODUCT FLAW found and reported (2026-12-09): the sheet's first line said «أول 100 نتيجة من إجمالي 6965535» (the exact
count of every segment the recall net reaches; «سيورثه» alone gave 151,235). Owner: fix it first → faqieh-web-app #595
(the note gives the limit only, «أول 100 نتيجة»; the export no longer counts exactly). The film draws the note as #595
writes it; the rows are the real file's (src/data/f12-sheet.json), to be checked against a download once #595 is live.

Lines (Mazen, take seed 2029, 13.6 s; «تُعِدُّ» could not be checked by phonemes, so «تكتبُ»): «تكتبُ خُطبةً أو درسًا؟»
«ابحثْ عن موضوعِك في دروسِ العلماء،» «ثم اضغطْ «تحميل النتائج»،» «فتجدُها في جدولٍ واحد:» «كلُّ موضعٍ بنصِّه، ووقتِه،
ودرسِه، وشيخِه،» «ورابطٍ يفتحُ الدرسَ من اللحظةِ نفسِها.» then his words.

Computer take capture/web/record.mjs f12 (tmp/f12/webtake.py → src/data/f12-web.json): home, the navbar's search,
the query typed (each letter on its own frame), the hits (they pop in over 3 frames at 10.78: veiled old → blank →
new), «تحميل النتائج» (Chrome's «Download started…» toast and its link bubble painted out from the frame before), then
the lesson's page at ?t=17. The watching page shows the source's real viewer comments once they load: record.mjs hides
their block ([data-media-comments]), as the page is before they arrive. The sheet is drawn from the file (a window over
the browser; long text cut by the next cell, the link column showing each URL's end «…?t=17»); one lens walks the
columns as they are named and on to his link; the camera goes close enough that the landscape screen fills the tall
frame, moving across it (columns two at a time). ▶ on YouTube's thumbnail, then the lesson's own video from his words.
v1 (34.1 s; rows from the 14:04 live file, after #595): qa_motion's JUMP at 17.68 was the browser round the closing
sheet swapping from the hits to the lesson in one frame. v2: the browser goes blank behind the still-solid sheet (the
hits held, then white), the sheet fades over the white, then the lesson's page comes in. The STUTTER at 27.0 and
oddscan's blocks over the player are his 25 fps video in the 60 fps film (as in films 8–11).
4:5 (owner 2026-12-09, v2 9:16 approved: "great, give me the 4:5 version"): no 4:5-only changes; the 4:5 camera poses
(the `z(s9, s45)` scales) held. Checked as stills every ~1.5 s and the opening (0–4.6 s) and ending (26.8–29.2 s) at
10 fps: the name clears the laptop and leaves before the camera moves; the lesson shot's top bezel lies under the words
as in the 9:16. qa_motion lists the same events as the 9:16 (the sheet-close JUMPs, the pointer's STUTTER at 20.0, the
JUMP at 20.33 = YouTube's thumbnail dissolving into his video); no FLICKER; qa_tabs blips only; −14.6 LUFS.
