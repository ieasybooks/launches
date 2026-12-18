"""The desktop tutorial, v3 (owner's 12-13 review of v2: 19 fixes; GPT 6.3 Astra's review of the plan): the visitor's
lesson tools before the account, the account's tools after it; the confirmation done in a browser tab; no dissolves;
fewer sentences opening with «و» (owner: "You are saying 'و...' a lot").

Each line: (chapter, id, Arabic, English, reuse). `reuse` names a v2 line whose recorded sound is kept as it is
("tut-c07:series_2"; "tut-c04:acct_7@فنجد" keeps it from that word on): lines the owner has already heard, several of
them with pronunciations fixed at their request (بريديَ، تمييزٌ كمُشاهَد، موادُّه، ضغطتَ، تَواصَلْ). The rest are voiced
anew, one take per chapter (data/tut3-cNN/script-<lang>.json, scripts/try_take.py), and assembled with the kept ones
(scripts/tut/assemble_vo.py → src/data/vo-tut3-cNN-<lang>.json, public/audio/vo/tut3-cNN/<lang>/<id>.wav).
usage: python3 data/tut3/make_scripts.py"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = {"id": "rPNcQ53R703tTmtue1AT", "model": "eleven_v4", "settings": {"stability": 0.5, "similarity_boost": 0.8}, "seed": 2024}
VOICE = {
    "ar": {**BASE, "name": "Mazen Lawand – Deep & Professional (ElevenLabs library, Modern Standard Arabic)", "language": "ar"},
    "en": {**BASE, "name": "Mazen Lawand – Deep & Professional (ElevenLabs library, Arabic–English bilingual)", "language": "en"},
}
TAG = "[friendly, explaining step by step]"
CHAPTERS = {
    "c00": ("المقدمة", "Introduction"), "c01": ("الصفحة الرئيسية", "The home page"), "c02": ("البحث", "Search"),
    "c03": ("الدرس", "The lesson"), "c04": ("أدوات الدرس", "Lesson tools"), "c05": ("إنشاء حساب", "Making an account"),
    "c06": ("أدوات الدراسة", "Study tools"), "c07": ("المتحدثون والقنوات وقوائم التشغيل", "Speakers, channels and playlists"),
    "c08": ("المقاطع القصيرة", "Shorts"), "c09": ("مساحتي", "My space"), "c10": ("المظهر واللغة", "Look and language"),
    "c11": ("روابط مهمة", "Useful links"),
}

LINES = [
    # 0. hello (the home page, still)
    ("c00", "open_1", "السلامُ عليكم ورحمةُ الله. في هذا الفيديو نتعرّفُ معًا على موقعِ فقيه، ونستخدمُه خطوةً خطوة.",
     "Assalamu alaikum. In this video, we'll go through the فقيه website together, step by step.", "tut-c00:open_1"),
    ("c00", "open_2", "فقيه: موقعٌ يبحثُ في كلامِ العلماءِ داخلَ دروسِهم ومحاضراتِهم. تسألُه سؤالًا، فيوصِلُك إلى الدقيقةِ التي تكلّمَ فيها الشيخُ عنه.",
     "فقيه searches what scholars said inside their lessons and lectures. You ask it a question, and it takes you to the minute where a sheikh talks about it.", "tut-c00:open_2"),
    ("c00", "open_3", "سنبحثُ عن سؤال، ثم نفتحُ الدرسَ ونستمعُ إلى الجواب. بعدَ ذلك نجرّبُ أدواتِ الدرس، ونُنشئُ حسابًا لنحفظَ ملاحظاتِنا، ثم نمرُّ على بقيةِ أقسامِ الموقع.",
     "We'll search for a question, then open the lesson and hear the answer. After that we'll try the lesson's tools, make an account to keep our notes, and go through the rest of the site.", None),
    ("c00", "open_4", "كلُّ ما تحتاجُه متصفّحٌ على حاسوبِك، تكتبُ فيه عنوانَ الموقع: فقيه دوت كوم.",
     "All you need is a browser on your computer. Type in the site's address: فقيه dot com.", "tut-c00:open_4"),

    # 1. the home page and the side menu
    ("c01", "home_1", "هذه هي الصفحةُ الرئيسية. في أعلاها مربعُ البحث، وهو أهمُّ ما في الموقع، وسنعودُ إليه بعد قليل.",
     "This is the home page. At the top is the search box. It's the heart of the site, and we'll come back to it in a moment.", "tut-c01:home_1"),
    ("c01", "home_2", "ننزلُ في الصفحة، فنجدُ المتحدِّثين، والمقاطعَ القصيرة، ثم المحتوى الرائجَ والمميَّزَ والجديد.",
     "Further down are the speakers, Shorts, and then trending, featured and new content.", None),
    ("c01", "home_3", "نصعدُ الآن إلى الأعلى. على جانبِ الصفحةِ شريطٌ فيه أقسامُ الموقع.",
     "Back at the top, on the side of the page, there's a bar with the site's sections.", None),
    ("c01", "home_4", "نضغطُ زرَّ القائمةِ في أعلاه، فتظهرُ أسماؤها: الرئيسية، والبحث، والمتحدِّثون، والقنوات، وقوائمُ التشغيل.",
     "Click the menu button at its top, and their names appear: Home, Search, Speakers, Channels and Playlists.", "tut-c01:home_4"),
    ("c01", "home_5", "نضغطُه مرةً أخرى لنُغلقَها.",
     "Click it again to close it.", None),

    # 2. search
    ("c02", "search_1", "لنبدأْ بالبحث. لنفترضْ أننا نريدُ أن نعرف: كيف أخشعُ في صلاتي؟",
     "Let's start with search. Say we want to know how to have more focus in our prayer.", "tut-c02:search_1"),
    ("c02", "search_2", "نضغطُ مربعَ البحث، ونكتبُ السؤالَ كما نسألُه عادةً.",
     "We click the search box. The lessons are in Arabic, so we type the question in Arabic.", "tut-c02:search_2"),
    ("c02", "search_3", "ها هي النتائج. كلُّ نتيجةٍ هنا مقطعٌ من درس، تكلّمَ فيه أحدُ العلماءِ عن سؤالِنا.",
     "Here are the results. Each one is a passage from a lesson where a scholar talks about our question.", None),
    ("c02", "search_4", "نقرأُ كلامَه مكتوبًا، وفي أولِه وقتُه في الدرس، وتحتَه عنوانُ الدرسِ واسمُ الشيخ.",
     "We can read what he said, with its time in the lesson at the start, and the lesson's title and the sheikh's name below.", "tut-c02:search_4"),
    ("c02", "search_5", "هذه النتيجةُ من كلامِ الشيخِ منصور الغامدي، وهي جوابٌ مباشرٌ عن سؤالِنا. سنفتحُها بعد قليل.",
     "This one is from Sheikh Mansour Al-Ghamdi, and it answers our question directly. We'll open it in a moment.", None),
    ("c02", "search_6", "لكنْ قبلَ ذلك، نتعرّفُ على بقيةِ صفحةِ البحث. في أعلاها تبويبات: «التفريغات» هي ما نراه الآن، أي الكلامُ داخلَ الدروس.",
     "But first, let's look at the rest of the search page. At the top there are tabs. Transcripts is what we're seeing now: what was said inside the lessons.", "tut-c02:search_6"),
    ("c02", "search_7", "أمّا «المواد» ففيها الدروسُ التي في عناوينِها أو أوصافِها كلماتُ سؤالِنا.",
     "Media lists lessons whose titles or descriptions have the words of our question.", None),
    ("c02", "search_8", "وبجانبِها قوائمُ التشغيل، والمتحدِّثون، والقنوات، نبحثُ فيها بالطريقةِ نفسِها. ثم نعودُ إلى «التفريغات».",
     "Next to it are Playlists, Speakers and Channels, searched the same way. Then we go back to Transcripts.", None),
    ("c02", "search_9", "إذا كثُرتِ النتائج، نُضيِّقُها من زرِّ التصفية. نختارُ «المتحدث»، ونكتبُ اسمَ الشيخ، ثم نختارُه.",
     "When there are lots of results, narrow them down with the filter button. We open Speaker, type the sheikh's name, and pick him.", None),
    ("c02", "search_10", "فلا تبقى إلا نتائجُه. وبالطريقةِ نفسِها نُصفّي النتائجَ بالقناة، أو بقائمةِ التشغيل، أو بمدةِ الدرس، أو بتاريخِ نشرِه.",
     "Now only his results are left. In the same way, you can filter by channel, by playlist, by the lesson's duration, or by its publication date.", "tut-c02:search_10"),
    ("c02", "search_11", "نُغلقُ التصفية. ومن زرِّ الترتيب نختارُ ترتيبَ النتائج: الأكثرُ صلةً بالسؤال، أو الأحدث، أو الأقدم، أو حسبَ المدة.",
     "Let's close the filters. The sort button sets the order: by relevance, newest, oldest, or by length.", None),
    ("c02", "search_12", "وأخيرًا، «تحميل النتائج» يُنزِّلُ ما يصلُ إلى مئةِ نتيجةٍ في ملفِّ إكسِل.",
     "And Download results saves up to a hundred results in an Excel file.", None),

    # 3. the lesson: opens at the answer; watching (the series beside it, the next episode and back), the sound alone,
    # studying again
    ("c03", "lesson_1", "لنفتحِ الآن نتيجةَ الشيخ.",
     "Now let's open the sheikh's result.", None),
    ("c03", "lesson_2", "فُتحَ الدرسُ على الدقيقةِ نفسِها. هنا الفيديو، وبجانبِه تفريغُ الدرس: كلامُ الشيخِ مكتوبًا، سطرًا سطرًا.",
     "The lesson opens at that same minute. Here's the video, and next to it is the transcript: everything the sheikh says, written out line by line.", "tut-c03:lesson_2"),
    ("c03", "lesson_3", "السطرُ المظلَّلُ هو الذي وصلنا إليه.",
     "The highlighted line is where we are.", None),
    ("c03", "lesson_4", "لاحِظْ أنّ التفريغَ يتبعُ كلامَ الشيخ، والسطرُ المظلَّلُ ينتقلُ معه.",
     "Notice how the transcript follows him, and the highlight moves along as he speaks.", "tut-c03:lesson_4"),
    ("c03", "lesson_5", "إذا أردتَ أن تسمعَ سطرًا بعينِه، فاضغطْ وقتَه، فيبدأُ الفيديو منه.",
     "To hear a particular line, click its time, and the video jumps to it.", None),
    ("c03", "lesson_6", "أمّا إذا أردتَ أن تشاهدَ الفيديو وحدَه، بحجمٍ أكبر، فاضغطْ «العودة إلى المشاهدة».",
     "If you'd rather just watch, with a bigger video, click Back to watching.", None),
    ("c03", "lesson_7", "تحتَ الفيديو قسمُ «شاهد أيضًا»، فيه دروسٌ أخرى قد تهمُّك.",
     "Under the video, Also watch has more lessons you may like.", None),
    ("c03", "lesson_8", "هذا الدرسُ حلقةٌ من سلسلةٍ اسمُها: برنامج وتزوَّدوا. بجانبِ الفيديو حلقاتُها كلُّها، والحلقةُ التي نحن فيها مظلَّلة.",
     "This lesson is one episode of a series. Its episodes are listed next to the video, with the one we're on highlighted.", None),
    ("c03", "lesson_9", "ولكي نَنْتَقِلَ إلى الحلقةِ التالية، نضغطُ «التالي».",
     "To go on to the next episode, click Next.", "tut-c07:series_2"),
    # (owner 12-17: «مباشرةً» was read «مباشِرة»; 16 seeds read it so even vowelled, and «حلقتِنا» came out «حلقة»: reworded)
    ("c03", "lesson_10", "هذه هي الحلقةُ الثالثة. ومن القائمةِ نفسِها نفتحُ أيَّ حلقةٍ نريدُها، فنرجعُ إلى الحلقةِ الثانية.",
     "This is episode three. From the same list you can open any episode directly, so we go back to ours.", None),
    ("c03", "lesson_11", "للاستماعِ إلى الصوتِ وحدَه، نوقفُ الفيديو أولًا، فيظهرُ في أعلاه زرُّ «صوتيات». نضغطُه.",
     "To listen to the audio alone, pause the video first, and an Audio button shows up at its top. Click it.", None),
    ("c03", "lesson_12", "ثم نرجعُ إلى التفريغِ بزرِّ «ابدأ الدراسة».",
     "Then we get the transcript back with Start studying.", None),

    # 4. the lesson's tools, no account needed: the transcript downloaded; searched; a line copied, clipped; shared
    ("c04", "tools_1", "نبدأُ بأدواتِ الدرس. أوّلُها تنزيلُ التفريغِ كاملًا، من زرِّ التحميلِ هنا، بجانبِ مربعِ البحث.",
     "Now the lesson's tools. The first one downloads the whole transcript, with the download button here, next to the search box.", None),
    ("c04", "tools_2", "نختارُ الصيغةَ التي تناسبُنا: ملفَّ بي دي إف، أو نصًّا مع توقيتات، أو نصًّا عاديًّا. نختارُ النصَّ مع التوقيتاتِ مثلًا، ونضغطُ «تحميل التفريغ».",
     "Pick the format you need: a PDF document, SRT subtitles with timestamps, or plain text. Let's pick SRT, and click Download transcript.", None),
    ("c04", "tools_3", "في أعلى التفريغِ مربعُ بحث، يبحثُ في هذا الدرسِ وحدَه. نكتبُ فيه كلمةَ: الصِّلة.",
     "Above the transcript there's a search box that searches just this lesson. Let's type in the Arabic word for connection.", None),
    ("c04", "tools_4", "فتظهرُ الأسطرُ التي فيها هذه الكلمة. نضغطُ وقتَ هذا السطر، ونسمع.",
     "It shows the lines with that word. Let's click this line's time and listen.", "tut-c03:lesson_7"),
    ("c04", "tools_5", "نوقفُ الصوتَ هنا، ثم نضغطُ السطرَ نفسَه، فتظهرُ قائمتُه. منها «نسخ»: ينسخُ نصَّ السطرِ لتلصقَه حيثُ شئت.",
     "Let's pause here, and click the line itself to bring up its menu. Copy copies the line's text, to paste wherever you like.", None),
    ("c04", "tools_6", "نضغطُ السطرَ مرةً أخرى، ونختارُ «قص»، فتُفتحُ أداةُ «قص الصوت»، وفيها بدايةُ السطرِ ونهايتُه.",
     "Click the line again and choose Clip: the Trim audio tool opens with the line's start and end.", None),
    ("c04", "tools_7", "يمكنُك أيضًا أن تكتبَ الوقتَ بنفسِك، كما نُعدِّلُ هنا وقتَ النهاية.",
     "You can also type a time in yourself, like we do here for the end.", None),
    ("c04", "tools_8", "ثم نسمعُ المقطعَ من «معاينة الاختيار».",
     "Then we listen to it with Preview selection.", "tut-c06:tools_6"),
    ("c04", "tools_9", "ونُنزِّلُه من «تنزيل الاختيار».",
     "And we download it with Download selection.", "tut-c06:tools_6b"),
    ("c04", "tools_10", "لمشاركةِ الدرسِ من موضعٍ معيّن، أوقفِ الصوتَ عندَه أولًا. وهو الآن متوقّفٌ عندَ بدايةِ المقطع.",
     "To share the lesson from a particular moment, pause it there first. It's paused now at the start of the clip.", None),
    ("c04", "tools_11", "نضغطُ زرَّ المشاركة، ونختارُ «البدء من الوقت الحالي»، ثم ننسخُ الرابط.",
     "Click the share button, choose Start at the current time, and copy the link.", None),

    # 5. an account, made when it's needed: a visitor's «ملاحظة» → sign up → the email confirmed in a new tab → signed in,
    # back at the same line
    ("c05", "acct_1", "نعودُ إلى التفريغ. في هذا السطرِ فائدةٌ نريدُ أن نكتبَها: نضغطُه، ونختارُ «ملاحظة».",
     "Back to the transcript. There's something in this line we'd like to write down: click it, and choose Note.", None),
    ("c05", "acct_2", "يطلبُ الموقعُ تسجيلَ الدخول، لأنّ الملاحظاتِ تُحفَظُ في حسابِك، والحسابُ مجاني. نضغطُ «سجّل الآن».",
     "The site asks us to sign in, because notes are kept in your account, and the account is free. We click Sign up.", "tut-c04:acct_2"),
    ("c05", "acct_3", "يمكنُ التسجيلُ بحسابِ جوجل أو آبل، لكنّنا سنختارُ «المتابعة بالبريد الإلكتروني».",
     "You can sign up with Google or Apple, but we'll choose Continue with email.", None),
    ("c05", "acct_4", "نكتبُ الاسم، ثم البريدَ الإلكتروني، ثم كلمةَ المرور، ونكتبُها مرةً ثانيةً للتأكيد.",
     "We type a name, an email address and a password, then the password again to confirm it.", "tut-c04:acct_4"),
    ("c05", "acct_5", "ثم نضغطُ «التسجيل».", "Then click Sign up.", "tut-c04:acct_5"),
    # (owner 12-17: no cut while a toast is up: the line now runs on while the sign-up toast does)
    ("c05", "acct_6", "يُخبرُنا الموقعُ أنه أرسلَ إلى بريدِنا الإلكتروني رسالةً، فيها رابطُ تأكيدِ الحساب.",
     "The site tells us it has sent our email a message, with a link to confirm the account.", None),
    # (owner 12-17: a silence while the address was typed: the line now says it)
    ("c05", "acct_7", "نفتحُ بريدَنا في تبويبٍ جديد، ونكتبُ عنوانَ موقعِه في شريطِ العنوان.", "We open our email in a new tab, and type its address in the address bar.", None),
    ("c05", "acct_7b", "فنجدُ رسالةً من فقيه. نفتحُها، ونضغطُ «تأكيد بريدِيَ الإلكتروني».",
     "There's a message from فقيه. We open it, and click Confirm my email address.", "tut-c04:acct_7@فنجد"),
    ("c05", "acct_8", "تأكّدَ بريدُنا، وفُتحت صفحةُ الدخول. نضغطُ «المتابعة بالبريد الإلكتروني»، ونكتبُ البريدَ وكلمةَ المرور،",
     "Our email is confirmed, and the sign-in page has opened. Click Continue with email, and type the email and password,", None),
    ("c05", "acct_8b", "ثم نضغطُ «تسجيل الدخول».", "then click Sign in.", "tut-c04:acct_8b"),
    ("c05", "acct_9", "دخلنا إلى حسابِنا، وأعادَنا الموقعُ إلى السطرِ نفسِه. نختارُ «ملاحظة» من جديد.",
     "We're signed in, and the site has brought us back to the same line. We choose Note again.", None),
    # (owner 12-17: the landing after signing in: the line's first sentence said as the page arrives, data/tut3-c05/splits.json;
    # the click on «صوتيات» named)
    ("c05", "acct_9m", "نعودُ إلى «صوتيات» كما كنّا.", "We go back to Audio, as before.", None),

    # 6. the account's tools: the note, the line saved, the notebook, «تمييز كمشاهد»; then the side menu's new sections
    ("c06", "study_2", "نكتبُ ما استفدناه من هذا السطر،", "We write down what we took from this line,", None),
    ("c06", "study_3", "ثم نضغطُ «حفظ».", "and click Save.", "tut-c05:study_3"),
    ("c06", "study_4", "صارتِ الملاحظةُ محفوظةً في حسابِنا. ولحفظِ السطرِ نفسِه، لترجعَ إليه لاحقًا، نفتحُ قائمتَه ونختارُ «حفظ».",
     "The note is saved to our account. To save the line itself, so you can come back to it later, open its menu and choose Save.", None),
    ("c06", "study_5", "في أعلى اللوحةِ تبويبات: في «الملاحظات» نجدُ ملاحظتَنا، وفي «الإشارات المرجعية» السطرَ الذي حفظناه.",
     "At the top of the panel there are tabs. Notes has the note we wrote, and Bookmarks has the line we saved.", None),
    ("c06", "study_5b", "أمّا «الكُنَّاشة» فمكانٌ تكتبُ فيه ملخّصَ الدرسِ كلِّه.",
     "And the Notebook is where you write a summary of the whole lesson.", None),
    ("c06", "study_6", "نكتبُ عنوانًا، ثم نجعلُ ما بعدَه قائمةَ نقاط، ونكتبُ ما تعلّمناه.",
     "We type a title, turn what follows into a bulleted list, and write down what we learned.", "tut-c05:study_6"),
    ("c06", "study_7", "لا حاجةَ هنا إلى زرِّ حفظ: الكُنَّاشةُ تُحفَظُ وحدَها ونحن نكتب.",
     "There's no save button: the notebook saves itself as we type.", None),
    ("c06", "study_8", "بعدَ تسجيلِ الدخول، ظهرَ زرٌّ جديدٌ أسفلَ اللوحة.",
     "Now that we're signed in, there's a new button at the bottom of the panel.", None),
    # (owner 12-17: after «ظهر زر جديد», say what it is for; «كمُشاهَد» in a new sentence came out «مُشاهِد» on 32 tries)
    ("c06", "study_9", "اضغطْ عليه إذا أتممتَ الدرس، ليعرفَ الموقعُ أنك شاهدتَه. وإنْ ضغطتَه خطأً، فاضغطْه مرةً أخرى.",
     "Click it to mark the lesson as watched. If you clicked it by mistake, click it again to undo it.", None),
    ("c06", "menu_1", "لاحِظْ أيضًا أنّ في الشريطِ الجانبيِّ أقسامًا جديدة. نفتحُ القائمةَ لنرى أسماءَها: «مساحتي»، وتحتَها الكُنَّاشات، والملاحظات، والإشاراتُ المرجعية، والسجلّ.",
     "Notice too that the sidebar has new sections. Let's open the menu to see their names: My space, and under it Notebooks, Notes, Bookmarks and History.", None),
    ("c06", "menu_2", "يمكنُ أن نطويَها بهذا السهمِ بجانبِ «مساحتي»، فيقصُرُ الشريط، وتظهرُ الأقسامُ التي بعدَها: المتحدثون، والقنوات، وقوائمُ التشغيل، والمقاطعُ القصيرة.",
     "We can fold them away with this arrow next to My space. The bar gets shorter, and the sections after it come into view: Speakers, Channels, Playlists and Shorts.", None),
    ("c06", "menu_3", "نُغلقُ القائمة.", "Let's close the menu.", None),

    # 7. speakers, channels, playlists: each page's own search (the top box, scoped to it)
    ("c07", "people_1", "أعجبَنا كلامُ الشيخ، ونريدُ دروسَه الأخرى. نفتحُ «المتحدثون» من الشريطِ الجانبي، ونكتبُ اسمَه في البحث.",
     "We liked what the sheikh said, and we want more of his lessons. Open Speakers from the sidebar, and type his name in the search.", "tut-c08:people_1"),
    ("c07", "people_2", "ونفتحُ صفحتَه. فيها تبويبات: مَوادُّهُ، ومقاطعُه القصيرة، وقوائمُ تشغيلِه.",
     "Then open his page. It has tabs for his media, his Shorts and his playlists.", "tut-c08:people_2"),
    ("c07", "people_3", "نفتحُ البحثَ من أعلى الصفحة. لاحِظْ أنّ الموقعَ وضعَ اسمَ الشيخِ تحتَ عبارةِ «البحث ضمن». نبحثُ عن الخشوعِ في دروسِه.",
     "Open the search at the top of the page. Notice the site has put the sheikh's name under Searching within. Let's search his lessons for focus in prayer.", None),
    ("c07", "people_4", "فلا تظهرُ إلا نتائجُ الشيخ. نُغلقُ البحث، ونضغطُ «تفضيل»، فيصيرُ الشيخُ في أولِ قائمةِ المتحدثين.",
     "Only his results show up. Let's close the search and click Favorite, and he moves to the top of the speakers list.", None),
    # (12-13, GPT 6.3 Astra's review of the film: each sentence spoken as its action happens; a channel query too)
    ("c07", "people_5", "القنواتُ مثلُ المتحدثين: نبحثُ عن القناة، ونفتحُ صفحتَها، ونضيفُها إلى المفضلة.",
     "Channels work like speakers: search for the channel, open its page, and add it to your favorites.", None),
    ("c07", "people_5b", "والبحثُ من أعلى صفحتِها يقتصرُ عليها كذلك. نكتبُ مثلًا: الصلاة.",
     "The search at the top of its page is limited to it too. Let's type: prayer.", None),
    ("c07", "people_6", "في «قوائم التشغيل» نجدُ السلسلةَ بعنوانِها، ونفتحُها.",
     "In Playlists, you find a series by its title, and open it.", None),
    ("c07", "people_6b", "ومن أعلى صفحتِها نبحثُ في حلقاتِها وحدَها. نكتبُ مثلًا: الصِّلة.",
     "From the top of its page you search its episodes only. Let's type: connection.", None),

    # 8. Shorts
    ("c08", "shorts_1", "نعودُ إلى الصفحةِ الرئيسيةِ لنشاهدَ بعضَ المقاطعِ القصيرةِ من دروسِ العلماء. نفتحُ واحدًا منها.",
     "Back on the home page, let's watch some Shorts from scholars' lessons. Let's open one.", None),
    ("c08", "shorts_2", "ننتقلُ إلى المقطعِ التالي بهذا السهم، أو بسهمِ لوحةِ المفاتيح.",
     "Move to the next one with this arrow, or with the arrow key on your keyboard.", None),
    ("c08", "shorts_3", "وإذا ضَغَطْتَ عنوانَ المقطعِ، فَتَحْتَ صفحتَه.", "Click a short's title to open its own page.", "tut-c09:shorts_3"),

    # 9. the next day: «مساحتي»
    ("c09", "day2_1", "في اليومِ التالي، نرجعُ إلى فقيه لنُكمِلَ الدرس. نفتحُ «مساحتي» من الشريطِ الجانبي.",
     "The next day, we come back to فقيه to carry on with the lesson. Open My space from the sidebar.", None),
    # (owner 12-17 "could it be better?": day two starts in a new tab, the address typed; day2_1 is said in two parts
    # around it, data/tut3-c09/splits.json)
    ("c09", "day2_1a", "نكتبُ عنوانَ الموقعِ في المتصفح. حسابُنا ما زالَ مفتوحًا، فلا حاجةَ إلى تسجيلِ الدخولِ من جديد.",
     "We type the site's address in the browser. We're still signed in, so there's no need to sign in again.", None),
    ("c09", "day2_2", "في أعلاها آخرُ درسٍ كنّا فيه. نضغطُ «متابعة الاستماع»، فيُكمِلُ الدرسُ من حيثُ توقّفنا.",
     "At the top is the last lesson we were on. Click Resume media, and it carries on from where we stopped.", "tut-c10:day2_2"),
    # (kept from v2: «الكُنَّاشات» voiced anew was read «الكَنّاشات» by every seed, in either order)
    ("c09", "day2_3", "ونرجعُ إلى «مساحتي». هنا كلُّ ما حفظناه: الملاحظات، والإشاراتُ المرجعية، والكُنَّاشات.",
     "Back in My space, here's everything we saved: our notes, our bookmarks, and our notebooks.", "tut-c10:day2_3"),
    ("c09", "day2_4", "في «السجل» كلُّ درسٍ فتحناه، مرتّبًا بالأيام: اليوم، وأمس. ومع كلِّ درسٍ الدقيقةُ التي توقّفنا عندها.",
     "History has every lesson we opened, by day: today, and yesterday, each with the minute where we stopped.", None),
    ("c09", "day2_5", "يمكنُ أن نحذفَ أيَّ درسٍ من السجلِّ بزرِّ الحذفِ هذا.",
     "You can delete any lesson from your history with this delete button.", None),

    # (10. the look and the language: left out, owner 12-17 "no need")

    # 11. the footer's pages, the recap, goodbye
    ("c11", "more_1", "في أسفلِ كلِّ صفحةٍ روابطُ مهمة: تطبيقُ فقيه على آيفون وأندرويد، وفي متجرِ آب غاليري من هواوي، تدخلُ إليه بالحسابِ نفسِه.",
     "At the bottom of every page there are some useful links: the فقيه app for iPhone and Android, and on Huawei's AppGallery, where you sign in with the same account.", None),
    ("c11", "more_2", "وصفحةُ ربطِ فقيه بالمساعِداتِ الذكية، مثلِ ChatGPT وClaude وGemini، وقد شرحناها في فيديو خاص.",
     "A page on connecting فقيه to AI assistants like ChatGPT, Claude and Gemini, which we covered in a separate video.", "tut-c12:more_2"),
    ("c11", "more_3", "وصفحةُ «تَواصَلْ معنا»، لأيِّ سؤالٍ أو اقتراح.", "And Contact us, for any question or suggestion.", "tut-c12:more_3"),
    ("c11", "close_1", "إذن، تعلّمنا في هذا الفيديو كيف نبحثُ في فقيه، ونفتحُ الدرسَ على دقيقةِ الجواب، ونكتبُ ما نستفيدُه ونحفظُه، ثم نجدُه في «مساحتي».",
     "So, in this video we learned how to search فقيه, open a lesson at the minute of the answer, write down and save what we learn, and find it all again in My space.", "tut-c12:close_1"),
    ("c11", "close_2", "نسألُ اللهَ أن ينفعَ به. والسلامُ عليكم ورحمةُ الله.", "We hope you find it useful. Assalamu alaikum.", "tut-c12:close_2"),
]

if __name__ == "__main__":
    strip = lambda t: re.sub(r"[ً-ْ]", "", t)
    ids = [i for _, i, *_ in LINES]
    assert len(ids) == len(set(ids)), "duplicate ids"
    for ch in CHAPTERS:
        for k, lang in enumerate(("ar", "en")):
            # (the reused lines are voiced only in Arabic: the English is all voiced anew)
            new = [(i, (ar, en)[k]) for c, i, ar, en, reuse in LINES if c == ch and not (reuse and lang == "ar")]
            d = ROOT / f"data/tut3-{ch}"
            d.mkdir(parents=True, exist_ok=True)
            voice = dict(VOICE[lang], tag=TAG)
            clips = [{"id": i, "text": t, "caption": strip(t)} for i, t in new]
            doc = {"voice": voice, "take": "the chapter's new lines, one take (scripts/try_take.py), split at the pauses", "clips": clips}
            (d / f"script-{lang}.json").write_text(json.dumps(doc, ensure_ascii=False, indent=1))
    manifest = [{"chapter": c, "id": i, "ar": ar, "en": en, "reuse_ar": reuse} for c, i, ar, en, reuse in LINES]
    (ROOT / "data/tut3/lines.json").write_text(json.dumps({"chapters": CHAPTERS, "lines": manifest}, ensure_ascii=False, indent=1))
    n_new = sum(1 for *_, r in LINES if not r)
    print(len(LINES), "lines,", n_new, "voiced anew in Arabic,", sum(len(strip(a)) for _, _, a, _, r in LINES if not r), "Arabic characters to voice")
