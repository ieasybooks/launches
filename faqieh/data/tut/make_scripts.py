"""The desktop guide as a tutorial (owner 2026-12-11: the first guide "is feeling like advertise, not guide"; rebuild it
the way people explain things on YouTube): one person showing faqieh.com in the browser, saying what they do as they
do it, where things are, why you'd use them and what happens next; real speed; a greeting, a plan, a recap.

One script per chapter (data/tut-cNN/script-<lang>.json), each one continuous take (scripts/gen_take.py tut-cNN <lang>).
Mazen, in a calm, explaining delivery (VOICE's tag). The Arabic is vowelled where the voice could read a word another
way; the caption (no vowel marks) is what the YouTube subtitles show.

usage: python3 data/tut/make_scripts.py"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = {"id": "rPNcQ53R703tTmtue1AT", "model": "eleven_v4", "settings": {"stability": 0.5, "similarity_boost": 0.8}, "seed": 2024}
VOICE = {
    "ar": {**BASE, "name": "Mazen Lawand – Deep & Professional (ElevenLabs library, Modern Standard Arabic)", "language": "ar"},
    "en": {**BASE, "name": "Mazen Lawand – Deep & Professional (ElevenLabs library, Arabic–English bilingual)", "language": "en"},
}
TAG = "[friendly, explaining step by step]"  # auditioned 12-11 against none, "[calm, conversational]", "[warm, relaxed…]", slower cues: same pace, word-perfect

# (chapter, id, Arabic, English). The English says «فقيه» in Arabic script so the voice says the name as in Arabic.
LINES = [
    # 0. hello, what Faqieh is, what we'll do (the home page, still)
    ("c00", "open_1", "السلامُ عليكم ورحمةُ الله. في هذا الفيديو نتعرّفُ معًا على موقعِ فقيه، ونستخدمُه خطوةً خطوة.",
     "Assalamu alaikum. In this video, we'll go through the فقيه website together, step by step."),
    ("c00", "open_2", "فقيه: موقعٌ يبحثُ في كلامِ العلماءِ داخلَ دروسِهم ومحاضراتِهم. تسألُه سؤالًا، فيوصِلُك إلى الدقيقةِ التي تكلّمَ فيها الشيخُ عنه.",
     "فقيه searches what scholars said inside their lessons and lectures. You ask it a question, and it takes you to the minute where a sheikh talks about it."),
    ("c00", "open_3", "سنبحثُ عن سؤال، ونفتحُ الدرسَ ونسمعُ الجواب، ثم نُنشئُ حسابًا لنكتبَ ملاحظاتِنا، وبعدها نمرُّ على بقيةِ أدواتِ الموقعِ وإعداداتِه.",
     "We'll search for a question, open the lesson and hear the answer, then make an account to keep notes, and after that we'll go through the rest of the site's tools and settings."),
    ("c00", "open_4", "كلُّ ما تحتاجُه متصفّحٌ على حاسوبِك، تكتبُ فيه عنوانَ الموقع: فقيه دوت كوم.",
     "All you need is a browser on your computer. Type in the site's address: فقيه dot com."),

    # 1. the home page and the side menu
    ("c01", "home_1", "هذه هي الصفحةُ الرئيسية. في أعلاها مربعُ البحث، وهو أهمُّ ما في الموقع، وسنعودُ إليه بعد قليل.",
     "This is the home page. At the top is the search box. It's the heart of the site, and we'll come back to it in a moment."),
    ("c01", "home_2", "وفي الصفحةِ أيضًا: المتحدِّثون، والمقاطعُ القصيرة، ثم المحتوى الرائجُ والمميَّزُ والجديد.",
     "Further down are the speakers, Shorts, and then trending, featured and new content."),
    ("c01", "home_3", "ونصعدُ إلى الأعلى. على جانبِ الصفحةِ شريطٌ فيه أقسامُ الموقع.",
     "Back at the top, on the side of the page, there's a bar with the site's sections."),
    ("c01", "home_4", "نضغطُ زرَّ القائمةِ في أعلاه، فتظهرُ أسماؤها: الرئيسية، والبحث، والمتحدِّثون، والقنوات، وقوائمُ التشغيل.",
     "Click the menu button at its top, and their names appear: Home, Search, Speakers, Channels and Playlists."),
    ("c01", "home_5", "ونضغطُه مرةً أخرى لنُغلقَها.",
     "Click it again to close it."),

    # 2. search
    ("c02", "search_1", "لنبدأْ بالبحث. لنفترضْ أننا نريدُ أن نعرف: كيف أخشعُ في صلاتي؟",
     "Let's start with search. Say we want to know how to have more focus in our prayer."),
    ("c02", "search_2", "نضغطُ مربعَ البحث، ونكتبُ السؤالَ كما نسألُه عادةً.",
     "We click the search box. The lessons are in Arabic, so we type the question in Arabic."),
    ("c02", "search_3", "وتظهرُ النتائج. كلُّ نتيجةٍ هنا مقطعٌ من درس، تكلّمَ فيه أحدُ العلماءِ عن سؤالِنا.",
     "And here are the results. Each one is a passage from a lesson where a scholar talks about our question."),
    ("c02", "search_4", "نقرأُ كلامَه مكتوبًا، وفي أولِه وقتُه في الدرس، وتحتَه عنوانُ الدرسِ واسمُ الشيخ.",
     "We can read what he said, with its time in the lesson at the start, and the lesson's title and the sheikh's name below."),
    ("c02", "search_5", "وهذه النتيجةُ من كلامِ الشيخ منصور الغامدي، وهي جوابٌ مباشرٌ عن سؤالِنا. سنفتحُها بعد قليل.",
     "This one is from Sheikh Mansour Al-Ghamdi, and it answers our question directly. We'll open it in a moment."),
    ("c02", "search_6", "لكنْ قبلَ ذلك، نتعرّفُ على بقيةِ صفحةِ البحث. في أعلاها تبويبات: «التفريغات» هي ما نراه الآن، أي الكلامُ داخلَ الدروس.",
     "But first, let's look at the rest of the search page. At the top there are tabs. Transcripts is what we're seeing now: what was said inside the lessons."),
    ("c02", "search_7", "و«المواد» فيها الدروسُ التي يحملُ عنوانُها كلماتِ سؤالِنا.",
     "Media lists lessons whose titles have the words of our question."),
    ("c02", "search_8", "وبجانبِها قوائمُ التشغيل، والمتحدِّثون، والقنوات، نبحثُ فيها بالطريقةِ نفسِها. ونعودُ إلى «التفريغات».",
     "Next to it are Playlists, Speakers and Channels, searched the same way. Let's go back to Transcripts."),
    ("c02", "search_9", "وإذا كثُرتِ النتائج، نُضيِّقُها من زرِّ «تصفية». نختارُ «المتحدث»، ونكتبُ اسمَ الشيخ، ثم نختارُه.",
     "When there are lots of results, narrow them down with the Filters button. We open Speaker, type the sheikh's name, and pick him."),
    ("c02", "search_10", "فلا تبقى إلا نتائجُه. وبالطريقةِ نفسِها نُصفّي النتائجَ بالقناة، أو بقائمةِ التشغيل، أو بمدةِ الدرس، أو بتاريخِ نشرِه.",
     "Now only his results are left. In the same way, you can filter by channel, by playlist, by the lesson's duration, or by its publication date."),
    ("c02", "search_11", "ونُغلقُ التصفية. ومن زرِّ الترتيب نختارُ ترتيبَ النتائج: الأكثرُ صلةً بالسؤال، أو الأحدث، أو الأقدم، أو حسبَ المدة.",
     "Let's close the filters. The sort button sets the order: by relevance, newest, oldest, or by length."),
    ("c02", "search_12", "وأخيرًا، «تحميل النتائج» يُنزِّلُ النتائجَ كلَّها في ملفِّ إكسِل.",
     "And Download results saves all the results in an Excel file."),
    ("c02", "search_13", "وها هو الملفُّ قد نزل، كما ترى في أعلى المتصفح.",
     "There it is, downloaded, as you can see at the top of the browser."),

    # 3. the lesson
    ("c03", "lesson_1", "والآن نفتحُ نتيجةَ الشيخ.",
     "Now let's open the sheikh's result."),
    ("c03", "lesson_2", "فُتحَ الدرسُ على الدقيقةِ نفسِها. هنا الفيديو، وبجانبِه تفريغُ الدرس: كلامُ الشيخِ مكتوبًا، سطرًا سطرًا.",
     "The lesson opens at that same minute. Here's the video, and next to it is the transcript: everything the sheikh says, written out line by line."),
    ("c03", "lesson_3", "والسطرُ المظلَّلُ هو الذي وصلنا إليه. نُشغِّلُ الفيديو ونسمع.",
     "The highlighted line is where we are. Let's play the video and listen."),
    ("c03", "lesson_4", "لاحِظْ أنّ التفريغَ يتبعُ كلامَ الشيخ، والسطرُ المظلَّلُ ينتقلُ معه.",
     "Notice how the transcript follows him, and the highlight moves along as he speaks."),
    ("c03", "lesson_5", "وإذا أردتَ أن تسمعَ سطرًا بعينِه، فاضغطْ وقتَه، فيبدأُ الفيديو منه.",
     "To hear a particular line, click its time, and the video jumps to it."),
    ("c03", "lesson_6", "وفي أعلى التفريغِ مربعُ بحث، يبحثُ في هذا الدرسِ وحدَه. نكتبُ فيه كلمةَ: الصِّلة.",
     "Above the transcript there's a search box that searches just this lesson. Let's type in the Arabic word for connection."),
    ("c03", "lesson_7", "فتظهرُ الأسطرُ التي فيها هذه الكلمة. نضغطُ وقتَ هذا السطر، ونسمع.",
     "It shows the lines with that word. Let's click this line's time and listen."),
    ("c03", "lesson_8", "وإذا أردتَ أن تشاهدَ الفيديو وحدَه، بحجمٍ أكبر، فاضغطْ «العودة إلى المشاهدة».",
     "If you'd rather just watch, with a bigger video, click Back to watching."),
    ("c03", "lesson_9", "وإن أردتَ الصوتَ دونَ الفيديو، فأوقفِ الفيديو أولًا، فيظهرُ في أعلاه زرُّ «صوتيات». نضغطُه.",
     "And if you only want the audio, pause the video first, and an Audio button shows up at its top. Click it."),
    ("c03", "lesson_10", "وللرجوعِ إلى التفريغ، نضغطُ «ابدأ الدراسة».",
     "To get the transcript back, click Start studying."),

    # 4. an account, made when it's needed
    ("c04", "acct_1", "في هذا السطرِ فائدةٌ نريدُ أن نكتبَها. نضغطُ السطر، فتظهرُ قائمةٌ صغيرة، ونختارُ منها «ملاحظة».",
     "There's something in this line we'd like to write down. Click the line, and a small menu comes up. Choose Note."),
    ("c04", "acct_2", "يطلبُ الموقعُ تسجيلَ الدخول، لأنّ الملاحظاتِ تُحفَظُ في حسابِك، والحسابُ مجاني. نضغطُ «سجّل الآن».",
     "The site asks us to sign in, because notes are kept in your account, and the account is free. We click Sign up."),
    ("c04", "acct_3", "يمكنُ التسجيلُ بحسابِ جوجل أو آبل بضغطةٍ واحدة، أو بالبريدِ الإلكتروني، وهو ما سنفعلُه: «المتابعة بالبريد الإلكتروني».",
     "You can sign up with Google or Apple in one click, or with your email, which is what we'll do: Continue with email."),
    ("c04", "acct_4", "نكتبُ الاسم، ثم البريدَ الإلكتروني، ثم كلمةَ المرور، ونكتبُها مرةً ثانيةً للتأكيد.",
     "We type a name, an email address and a password, then the password again to confirm it."),
    ("c04", "acct_5", "ثم نضغطُ «التسجيل».",
     "Then click Sign up."),
    ("c04", "acct_6", "يُخبرُنا الموقعُ أنه أرسلَ رسالةً إلى بريدِنا الإلكتروني.",
     "The site tells us it has sent a message to our email."),
    ("c04", "acct_7", "نفتحُ البريد، فنجدُ رسالةً من فقيه. نفتحُها، ونضغطُ «تأكيد بريدِيَ الإلكتروني».",
     "We open our inbox, and there's a message from فقيه. We open it, and click Confirm my email address."),
    ("c04", "acct_8", "تأكّدَ البريد. ونُسجِّلُ الدخولَ الآن: نضغطُ «المتابعة بالبريد الإلكتروني»، ونكتبُ البريدَ وكلمةَ المرور،",
     "The email is confirmed. Now we sign in: click Continue with email, and type the email and password,"),
    ("c04", "acct_8b", "ثم نضغطُ «تسجيل الدخول».",
     "then click Sign in."),
    ("c04", "acct_9", "ودخلنا إلى حسابِنا.",
     "And we're in."),
    ("c04", "menu_1", "ولاحِظْ أنّ في الشريطِ الجانبيِّ أقسامًا جديدة. نفتحُ القائمةَ لنرى أسماءَها: «مساحتي»، وتحتَها الكُنَّاشات، والملاحظات، والإشاراتُ المرجعية، والسجلّ.",
     "Notice the sidebar has some new sections now. Let's open the menu to see their names: My space, and under it Notebooks, Notes, Bookmarks and History."),
    ("c04", "menu_2", "ونستطيعُ أن نطويَها بهذا السهمِ بجانبِ «مساحتي»، فيقصُرُ الشريط، وتظهرُ الأقسامُ التي بعدَها: المتحدثون، والقنوات، وقوائمُ التشغيل، والمقاطعُ القصيرة.",
     "We can fold them away with this arrow next to My space. The bar gets shorter, and the sections after it come into view: Speakers, Channels, Playlists and Shorts."),
    ("c04", "menu_3", "ونُغلقُ القائمة. والآن نرجعُ إلى الدرسِ الذي كنّا فيه.",
     "Let's close the menu, and go back to the lesson we were on."),

    # 5. study tools
    ("c05", "study_1", "والآن نضغطُ السطرَ مرةً أخرى، ونختارُ «ملاحظة».",
     "Now we click the line again, and choose Note."),
    ("c05", "study_2", "ونكتبُ ما استفدناه من هذا السطر،",
     "We write down what we took from this line,"),
    ("c05", "study_3", "ثم نضغطُ «حفظ».",
     "and click Save."),
    ("c05", "study_4", "والملاحظةُ الآن محفوظةٌ في حسابِنا. وإذا أردتَ أن تحفظَ السطرَ نفسَه، لترجعَ إليه لاحقًا، فاخترْ «حفظ» من القائمةِ نفسِها.",
     "The note is saved to our account. To save the line itself, so you can come back to it later, choose Save from the same menu."),
    ("c05", "study_5", "وفي أعلى اللوحةِ تبويباتٌ أخرى. في «الملاحظات» نجدُ ملاحظتَنا، وفي «الإشارات المرجعية» السطرَ الذي حفظناه.",
     "At the top of the panel there are more tabs. Notes has the note we wrote, and Bookmarks has the line we saved."),
    ("c05", "study_5b", "و«الكُنَّاشة» مكانٌ تكتبُ فيه ملخّصَ الدرسِ كلِّه.",
     "And the Notebook is where you write a summary of the whole lesson."),
    ("c05", "study_6", "نكتبُ عنوانًا، ثم نجعلُ ما بعدَه قائمةَ نقاط، ونكتبُ ما تعلّمناه.",
     "We type a title, turn what follows into a bulleted list, and write down what we learned."),
    ("c05", "study_7", "ولا حاجةَ إلى زرِّ حفظ: الكُنَّاشةُ تُحفَظُ وحدَها ونحن نكتب.",
     "There's no save button: the notebook saves itself as we type."),
    ("c05", "study_8", "ونعودُ إلى التفريغ. وفي قائمةِ السطرِ أيضًا «نسخ»، لتنسخَ نصَّه وتلصقَه حيثُ شئت.",
     "Back to the transcript. The line's menu also has Copy, to copy its text and paste it wherever you like."),

    # 6. the lesson's tools (owner 12-12: the video is not played first; the clip's times can be typed; the video paused
    # before sharing)
    ("c06", "tools_1", "لننظرِ الآن في أدواتِ الدرس. أوّلُها تنزيلُ التفريغِ كاملًا: نضغطُ زرَّ التحميلِ هنا، بجانبِ مربعِ البحث.",
     "Now let's look at the lesson's tools. The first one downloads the whole transcript: click the download button here, next to the search box."),
    ("c06", "tools_2", "ونختارُ الصيغةَ التي تناسبُنا: ملفَّ بي دي إف، أو ملفَّ ترجمة، أو نصًّا عاديًّا. نختارُ ملفَّ الترجمةِ مثلًا، ونضغطُ «تحميل التفريغ».",
     "Pick the format that suits you: a PDF, a subtitle file, or plain text. Let's pick the subtitle file, and click Download transcript."),
    ("c06", "tools_3", "فينزلُ الملفُّ باسمِ الدرس، كما ترى في أعلى المتصفح.",
     "The file downloads with the lesson's title as its name, as you can see at the top of the browser."),
    ("c06", "tools_4", "والأداةُ الثانيةُ «قص الصوت»: تأخذُ بها مقطعًا من الدرسِ في ملفٍّ صوتي. نضغطُ «ضبط البداية هنا»، فيبدأُ المقطعُ من الموضعِ الذي وصلَ إليه الفيديو.",
     "The second tool is Trim audio: it takes a clip of the lesson as an audio file. Click Set start here, and the clip starts where the video is now."),
    ("c06", "tools_5", "ويمكنُك أيضًا أن تكتبَ الوقتَ بنفسِك، كما نكتبُ هنا وقتَ النهاية.",
     "You can also type a time in yourself, like we do here for the end."),
    ("c06", "tools_6", "ثم نسمعُ المقطعَ من «معاينة الاختيار».",
     "Then we listen to it with Preview selection."),
    ("c06", "tools_6b", "ونُنزِّلُه من «تنزيل الاختيار».",
     "And we download it with Download selection."),
    ("c06", "tools_7", "وإذا أردتَ أن تشاركَ الدرسَ من موضعٍ معيّن، فشغِّلِ الفيديو، ثم أوقفْه عند ذلك الموضع.",
     "To share the lesson from a particular moment, play the video, then pause it at that moment."),
    ("c06", "tools_8", "ثم نضغطُ زرَّ المشاركة، ونختارُ «البدء من الوقت الحالي»، فيفتحُ الرابطُ الدرسَ من حيثُ أوقفناه. ثم ننسخُ الرابط.",
     "Then click the share button, and choose Start at the current time, so the link opens the lesson where we paused it. Then copy the link."),
    ("c06", "tools_9", "وإذا أتممتَ الدرس، فاضغطْ «تَمْيِيزٌ كَمُشاهَدْ» أسفلَ اللوحة. وإنْ ضَغَطْتَهُ خطأً، فاضغطْهُ مرةً أخرى ليُلغى.",
     "When you finish a lesson, click Mark as watched at the bottom of the panel. If you clicked it by mistake, click it again to undo it."),

    # 7. the series
    ("c07", "series_1", "هذا الدرسُ حلقةٌ من سلسلةٍ اسمُها: برنامج وتزوَّدوا. نفتحُ تبويبَ «قائمة التشغيل»، فنرى حلقاتِها كلَّها، والحلقةُ التي نحن فيها مظلَّلة.",
     "This lesson is one episode of a series. Open the Playlist tab, and you'll see all its episodes, with the one we're on highlighted."),
    ("c07", "series_2", "ولكي نَنْتَقِلَ إلى الحلقةِ التالية، نضغطُ «التالي».",
     "To go on to the next episode, click Next."),
    ("c07", "series_3", "وفي أسفلِ الصفحةِ قسمُ «شاهد أيضًا»، فيه دروسٌ أخرى للشيخ.",
     "And at the bottom of the page, Also watch has more of the sheikh's lessons."),

    # 8. speakers, channels, playlists
    ("c08", "people_1", "أعجبَنا كلامُ الشيخ، ونريدُ دروسَه الأخرى. نفتحُ «المتحدثون» من الشريطِ الجانبي، ونكتبُ اسمَه في البحث.",
     "We liked what the sheikh said, and we want more of his lessons. Open Speakers from the sidebar, and type his name in the search."),
    ("c08", "people_2", "ونفتحُ صفحتَه. فيها تبويبات: مَوادُّهُ، ومقاطعُه القصيرة، وقوائمُ تشغيلِه.",
     "Then open his page. It has tabs for his media, his Shorts and his playlists."),
    ("c08", "people_3", "ونبحثُ في دروسِه من هنا. نكتبُ مثلًا اسمَ البرنامج: وتزوَّدوا.",
     "You can search his lessons from here. Let's type the programme's name."),
    ("c08", "people_4", "ونضغطُ «تفضيل»، فيصيرُ الشيخُ في أولِ قائمةِ المتحدثين.",
     "Click Favorite, and he moves to the top of the speakers list."),
    ("c08", "people_5", "والقنواتُ مثلُ المتحدثين: نبحثُ عن القناة، ونفتحُ صفحتَها، ونضيفُها إلى المفضلة.",
     "Channels work like speakers: search for the channel, open its page, and add it to your favorites."),
    ("c08", "people_6", "وفي «قوائم التشغيل» نجدُ السلسلةَ بعنوانِها، ونبحثُ داخلَ دروسِها.",
     "And in Playlists, you find a series by its title, and search inside its lessons."),

    # 9. Shorts
    ("c09", "shorts_1", "وفي الصفحةِ الرئيسية قسمٌ عنوانُه «مَقاطِعُ قصيرة»: فوائدُ قصيرةٌ من دروسِ العلماء. نفتحُ واحدًا.",
     "On the home page there's a Shorts row: brief benefits from scholars' lessons. Let's open one."),
    ("c09", "shorts_2", "وننتقلُ إلى المقطعِ التالي بهذا السهم، أو بسهمِ لوحةِ المفاتيح.",
     "Move to the next one with this arrow, or with the arrow key on your keyboard."),
    ("c09", "shorts_3", "وإذا ضَغَطْتَ عنوانَ المقطعِ، فَتَحْتَ صفحتَه.",
     "Click a short's title to open its own page."),

    # 10. the next day: «مساحتي»
    ("c10", "day2_1", "مرَّ يوم، ورجعنا إلى الموقعِ لنُكمِلَ الدرس. نفتحُ «مساحتي» من الشريطِ الجانبي.",
     "A day later, we're back to carry on with the lesson. Open My space from the sidebar."),
    ("c10", "day2_2", "في أعلاها آخرُ درسٍ كنّا فيه. نضغطُ «متابعة الاستماع»، فيُكمِلُ الدرسُ من حيثُ توقّفنا.",
     "At the top is the last lesson we were on. Click Resume media, and it carries on from where we stopped."),
    ("c10", "day2_3", "ونرجعُ إلى «مساحتي». هنا كلُّ ما حفظناه: الملاحظات، والإشاراتُ المرجعية، والكُنَّاشات.",
     "Back in My space, here's everything we saved: our notes, our bookmarks, and our notebooks."),
    ("c10", "day2_4", "وفي «السجل» كلُّ درسٍ فتحناه، مرتّبًا بالأيام: اليوم، وأمس. ومع كلِّ درسٍ الدقيقةُ التي توقّفنا عندها.",
     "History has every lesson we opened, by day: today, and yesterday, each with the minute where we stopped."),
    ("c10", "day2_5", "ونستطيعُ أن نحذفَ أيَّ درسٍ من السجل، بزرِّ الحذفِ هذا.",
     "And you can delete any lesson from your history with this delete button."),

    # 11. look, language, account, signing out
    ("c11", "settings_1", "وفي أعلى الصفحةِ زرُّ المظهر: نضغطُه فيصيرُ الموقعُ داكنًا، ونضغطُه مرةً أخرى فيعودُ فاتحًا.",
     "At the top of the page is the appearance button: click it and the site turns dark, click it again and it's light."),
    ("c11", "settings_2", "وبجانبِه قائمةُ اللغة: نختارُ الإنجليزية، فيتحوّلُ الموقعُ كلُّه إليها. ثم نُعيدُه إلى العربية.",
     "Next to it is the language menu: choose Arabic, and the whole site switches to it. Then we switch it back to English."),
    ("c11", "settings_3", "ومن «الإعدادات» في الشريطِ الجانبي، نُغيِّرُ الاسمَ والبريدَ وكلمةَ المرور. وفي أسفلِ الصفحةِ حذفُ الحساب، لمن أراده.",
     "Settings, in the sidebar, is where you change your name, email and password. At the bottom of the page you can delete your account, if you ever want to."),
    ("c11", "settings_4", "ولتسجيلِ الخروج، نفتحُ القائمة، ونضغطُ زرَّ الخروجِ بجانبِ اسمِنا.",
     "To sign out, open the menu, and click the sign-out button next to your name."),
    ("c11", "settings_5", "وإذا نسيتَ كلمةَ المرورِ عند الدخول، فاضغطْ «نسيت كلمة مرورك؟»، فيصلُك رابطٌ لتغييرِها.",
     "And if you forget your password when signing in, click Forgot your password?, and you'll get a link to change it."),

    # 12. the footer's pages, the recap, goodbye
    ("c12", "more_1", "وفي أسفلِ كلِّ صفحةٍ روابطُ مهمة: تطبيقُ فقيه على آيفون وأندرويد، وفي متجرِ آب غاليري من هواوي، تدخلُ إليه بالحسابِ نفسِه.",
     "At the bottom of every page there are some useful links: the فقيه app for iPhone and Android, and on Huawei's AppGallery, where you sign in with the same account."),
    ("c12", "more_2", "وصفحةُ ربطِ فقيه بالمساعِداتِ الذكية، مثلِ ChatGPT وClaude وGemini، وقد شرحناها في فيديو خاص.",
     "A page on connecting فقيه to AI assistants like ChatGPT, Claude and Gemini, which we covered in a separate video."),
    ("c12", "more_3", "وصفحةُ «تَواصَلْ معنا»، لأيِّ سؤالٍ أو اقتراح.",
     "And Contact us, for any question or suggestion."),
    ("c12", "close_1", "إذن، تعلّمنا في هذا الفيديو كيف نبحثُ في فقيه، ونفتحُ الدرسَ على دقيقةِ الجواب، ونكتبُ ما نستفيدُه ونحفظُه، ثم نجدُه في «مساحتي».",
     "So, in this video we learned how to search فقيه, open a lesson at the minute of the answer, write down and save what we learn, and find it all again in My space."),
    ("c12", "close_2", "نسألُ اللهَ أن ينفعَ به. والسلامُ عليكم ورحمةُ الله.",
     "We hope you find it useful. Assalamu alaikum."),
]

if __name__ == "__main__":
    strip = lambda t: re.sub(r"[ً-ْ]", "", t)
    chapters = sorted({c for c, *_ in LINES})
    for ch in chapters:
        for k, lang in enumerate(("ar", "en")):
            clips = [{"id": i, "text": (ar, en)[k], "caption": strip((ar, en)[k])} for c, i, ar, en in LINES if c == ch]
            d = ROOT / f"data/tut-{ch}"
            d.mkdir(parents=True, exist_ok=True)
            voice = dict(VOICE[lang], **({"tag": TAG} if TAG else {}))
            doc = {"voice": voice, "take": "one continuous take per chapter, a calm explaining delivery, split at the pauses (scripts/gen_take.py)", "clips": clips}
            (d / f"script-{lang}.json").write_text(json.dumps(doc, ensure_ascii=False, indent=1))
    print(len(chapters), "chapters,", len(LINES), "lines,", sum(len(strip(a).split()) for _, _, a, _ in LINES), "Arabic words,", sum(len(e.split()) for *_, e in LINES), "English words")
