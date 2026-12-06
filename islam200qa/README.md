# Islam in 200 Q&A (الإسلام في ٢٠٠ سؤال وجواب): redesign film

The film for the redesign of **Islam in 200 Q&A** ([islam200qa.ieasybooks.com](https://islam200qa.ieasybooks.com), the
App Store, Google Play and AppGallery). It was the first Islamic open-source app under ieasybooks (2022), and the
film remembers it as the first step: the 2022 app is shown as it was, and then changes, on the same question, into
the 2026 app. Arabic, **9:16** (1080×1920) and **4:5** (1080×1350), **60 fps**, about 80 s.

9:16 is the reference. 4:5 keeps the same film in less height (`makeLayout` in `src/film/context.tsx`): the words
in a band at the top, the phone under them running off the frame's foot (all that happens on the screen happens in
its top 700 pt), and the opening, the post, the stair and the end card closer together.

It is a sibling of the Mofied, Musicless and Shawared films (same narrator, one continuous take, every action on a
spoken word, no music, the app on a drawn iPhone, the store badges named one by one).

## Story

1. **2022.** The 2022 mark; «في عام ألفين واثنين وعشرين، أطلقنا أول تطبيق لنا:» «٢٠٢٢» and «أول تطبيق لنا». The
   phone rises with the 2022 app on question 1, under its name. Its book and its sheikhs are named, and the page
   scrolls down to the lesson's YouTube box. «وتجاوزت تنزيلاته مئة ألف.»: a count to «+١٠٠ ألف».
   The 2022 part is set in Amiri, the 2022 app's face.
2. **The post.** The channel's announcement (t.me/ieasybooks/11, 7 January 2023) rises with its picture (the 2022
   logo) and scrolls to «هناك مجال للتحسين دائما!», which lights as it is quoted; then, without a word, its first
   request to readers lights: «تحسين تصميم التطبيق وإرسال النسخة المحسنة لنا».
3. **What came after.** The first app is the first step; تفريغ، باحث، تحويل، الجامع، أدوات العربية، بلا موسيقى، فقيه،
   مفيد، شوارد climb from it (bottom up), then fall away. «واليوم عدنا إليه بكل ما تعلّمناه.» «٢٠٢٦», now in IBM Plex Sans Arabic,
   the 2026 app's face.
4. **The change.** Question 1 stays on the phone while the 2022 page becomes the 2026 page, one layer at a time, each
   on its words (`src/film/lesson/Lesson.tsx`):
   - «السؤال نفسه، والجواب نفسه»: each card is picked out as it is named;
   - «وكل ما حولهما تغيّر»: the brown bar, the previous/next row and the title card leave;
   - «الشرح صار في أعلى الصفحة، تشاهده أو تسمعه»: the YouTube box rises from the bottom of the page into the app's
     player, the two tabs («فيديو للشرح» / «تسجيل صوتي للشرح») become Watch / Listen, and the actions arrive;
   - play is tapped and **the sheikh is heard** (lesson 1's own video and sound) reading the answer's first words,
     «أول ما يجب على العباد معرفة الأمر الذي خلقهم الله له», each lighting in the old card as he says it;
   - «والنص صفحة واحدة، بخط أوضح»: the cards let go of the words, and each word travels, in reading order, from where
     the 2022 card set it to where the 2026 page sets it (the same 58 words in both apps);
   - «وفي الليل، ألوان تريح العين»: night falls down the page and the film together.
5. **The tour, at night.** «نزّل»: the download ring fills, then the downloaded mark, and airplane mode comes on at
   «دون اتصال»; «واحفظ»: the lesson is saved; «وابحث»: the search page, «التوحيد» typed, its results; «وأكمل من حيث
   توقفت»: home, with the card that keeps your place. The four verbs above the phone light on their words.
6. **Free.** «مجاني بالكامل. بلا إعلانات. بلا حساب.»
7. **End card.** The 2022 icon turns into the 2026 icon (the same arch and question mark), the name, the book and
   its sheikh, the three official store badges as each store is named, and islam200qa.ieasybooks.com.

## The two apps on screen

- **2022** is drawn from the Flutter source at the end of 2022 (commit 03940c6 of ieasybooks/islam200qa:
  `lib/pages/section_page.dart` and its cards; Material 2, `primarySwatch` brown `#7f6142`, Amiri, Material Icons),
  with the geometry of its own web build at 393 pt (Flutter 3.3.10), and checked against a 2022 Android screenshot.
  Its words are laid out as Flutter set them (justified Amiri 24 on 42 px lines) and measured in the film's fonts.
  The YouTube box shows lesson 1's real thumbnail and title.
- **2026** is the live app, recorded as data: `capture/capture.mjs` opens islam200qa.ieasybooks.com (the apps' own
  Expo code) in Chrome at an iPhone's 393 × 852 pt with its safe areas (59 / 34 pt), and `capture/dom.js` flattens
  each screen into boxes, text lines and icons, redrawn by `src/film/parts/Shot.tsx` with the app's own fonts.
  States: question 1 by day and by night (with every word's box), saved, the search page empty and answered, and
  home part-way through the book (the app's own storage, `islam200qa.v1`, set before it loads).
  - The apps' download button (the website has none) is added where the action bar puts it, as a copy of Save with
    the apps' download icon; its ring and downloaded mark follow `features/downloads`.
  - On the website a text field keeps its natural width (317 pt) in a row, so the search page is wider than a
    phone and phone browsers zoom out; the apps don't. The capture lets the field shrink, as the apps lay it out.
  - Re-record after the app changes (needs Google Chrome): `node capture/capture.mjs [state…]`.

## Sound

- **Narration:** Mazen Lawand (`rPNcQ53R703tTmtue1AT`, ElevenLabs library) on `eleven_v4`, stability 0.5,
  similarity 0.8, seed 2024: one continuous take, cut into lines at its real silences (`scripts/gen_take.py`), checked
  with Scribe (every word heard as written) and `scripts/qa_cuts.py`. Script: `data/script-ar.json`.
  The installs line was re-recorded later in the take's voice and spliced in (`scripts/patch_line.py`, seed 2027,
  fully vowelled so the verb ends «ـزَتْ»; checked with a phoneme model, as Scribe drops harakat).
- **The sheikh:** lesson 1's own recording (its first 12 s, `islam200qa-media.ieasybooks.com/1/video.mp4`), 3.32–6.86 s,
  matched to the narration's loudness (`public/audio/rec/lesson1.wav`); the picture is the same video
  (`public/media/1/head.mp4`), at the same time. Word timings from Scribe (`src/film/times.ts`).
- **Effects:** the Shawared film's (taps, paper, cards, air, a page, a quiet room, the night), non-musical. No music.
- Renders are muted and the sound is mixed offline from the film's own events (`scripts/measure.mjs` →
  `scripts/mix_audio.py`), then normalised to −14 LUFS (`scripts/finalize.py`).

## Make it

```sh
npm ci
uv run --with numpy python -I scripts/gen_take.py ar      # the narration take (needs ELEVENLABS_API_KEY in ../.env)
uv run --with numpy python -I scripts/prepare_audio.py    # voice clips, timings and the sheikh's audio
scripts/render_all.sh                                     # → out/final/islam200qa-redesign-ar-{9x16,4x5}.mp4
python3 scripts/gen_captions.py ar                        # → out/final/islam200qa-redesign.ar.{srt,vtt}
python3 scripts/qa_delivery.py && python3 scripts/qa_video.py out/final/islam200qa-redesign-ar-9x16.mp4  # and -4x5
```

`npm run studio` previews it with sound. `scripts/draft.sh [9x16|4x5]` makes a half-size draft; `scripts/sweep.py` and
`scripts/stills.mjs` (with `scripts/keytimes.py`) make review sheets. The composition `MorphTest` plays the change
alone, silently.
