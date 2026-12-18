# Faqieh (فقيه): launch films

The launch films for **Faqieh** at [faqieh.com](https://faqieh.com) and in its iPhone and Android apps: scholars'
lessons, transcribed, so that a question lands on the minute where a sheikh answers it, with tools to study the
lesson. One Remotion project renders every film of the launch, all at **60 fps**:

| Film | Languages | Shapes | Length | Compositions |
|---|---|---|---|---|
| Main film | Arabic, English | 16:9, 9:16, 4:5 | 1:21 (ar), 1:15 (en) | `Film-<ar\|en>-<16x9\|9x16\|4x5>` |
| Twelve feature films | Arabic | 9:16, 4:5 | 0:28 to 0:54 | `Feature<1…12>-<9x16\|4x5>` |
| مشايخ films: one general, 13 personal | Arabic | 9:16 | 1:54 to 2:09 | `Mashayikh-ar-9x16`, `Mashayikh-<speaker id>-9x16` |
| MCP setup film | Arabic, English | 16:9 | 2:42 (ar), 2:32 (en) | `Mcp-<ar\|en>` |
| Website tutorial | Arabic, English | 16:9 | 11:38 (ar), 10:17 (en) | `Tut-<ar\|en>` |
| YouTube thumbnails | | | | `Thumb-<lang>-<shape>`, `ThumbFeature-<1…12>`, `ThumbMcp-<lang>`, `ThumbTut-<lang>` |

<p>
  <img src="docs/posters/main-ar-16x9.jpg" height="200" alt="Main film, Arabic, landscape">
  <img src="docs/posters/main-en-16x9.jpg" height="200" alt="Main film, English, landscape">
  <img src="docs/posters/main-ar-9x16.jpg" height="200" alt="Main film, Arabic, portrait">
</p>
<p>
  <img src="docs/posters/tutorial-ar-16x9.jpg" height="200" alt="Website tutorial, Arabic">
  <img src="docs/posters/tutorial-en-16x9.jpg" height="200" alt="Website tutorial, English">
</p>
<p>
  <img src="docs/posters/mcp-ar-16x9.jpg" height="200" alt="MCP setup film, Arabic">
  <img src="docs/posters/mcp-en-16x9.jpg" height="200" alt="MCP setup film, English">
</p>
<p>
  <img src="docs/posters/feature1-search-9x16.jpg" height="220" alt="Feature film 1: search">
  <img src="docs/posters/feature2-transcript-search-9x16.jpg" height="220" alt="Feature film 2: search in the transcript">
  <img src="docs/posters/feature3-study-tools-9x16.jpg" height="220" alt="Feature film 3: study tools">
  <img src="docs/posters/feature4-background-listening-9x16.jpg" height="220" alt="Feature film 4: background listening">
  <img src="docs/posters/feature5-clip-share-9x16.jpg" height="220" alt="Feature film 5: clip and share">
  <img src="docs/posters/feature6-shorts-9x16.jpg" height="220" alt="Feature film 6: Shorts">
  <img src="docs/posters/feature7-speakers-channels-playlists-9x16.jpg" height="220" alt="Feature film 7: speakers, channels and playlists">
  <img src="docs/posters/feature8-scholars-9x16.jpg" height="220" alt="Feature film 8: scholars">
  <img src="docs/posters/feature9-computer-to-phone-9x16.jpg" height="220" alt="Feature film 9: from the computer to the phone">
  <img src="docs/posters/feature10-history-9x16.jpg" height="220" alt="Feature film 10: history">
  <img src="docs/posters/feature11-account-9x16.jpg" height="220" alt="Feature film 11: account">
  <img src="docs/posters/feature12-search-export-9x16.jpg" height="220" alt="Feature film 12: export search results">
</p>

`docs/posters/` holds the published YouTube thumbnails. The مشايخ films were sent to the scholars directly and have
none.

## The films

- **Main film** (`src/v2/`, script in `docs/script-main.md`): someone lost in a long lesson; the mark; a search that
  lands on the minute where the sheikh answers, in his own voice; the wall of speakers and the numbers; the study
  tools; the website, iPhone and Android; the end card. A 3D camera (`src/v2/world.tsx`) moves over live pages drawn
  from snapshots of faqieh.com (`public/dom/`, `src/parts/LivePage.tsx`). `src/main/` is the first cut
  (`Main-*`), kept for reference.
- **Feature films** (`src/features/f1` to `f12`, `docs/script-features.md`): one feature each: search, searching
  inside a transcript, study tools, background listening, clipping and sharing, Shorts, speakers, channels and
  playlists, the scholars, from the computer to the phone, history, the account, and exporting search results. The
  phones are real recordings of the apps (an iPhone simulator and an Android emulator), drawn in a phone frame with
  touches, lenses and veils.
- **مشايخ films** (`src/mashayikh/`, `docs/script-mashayikh.md`): a film for scholars about their own lessons on
  Faqieh. The general film follows سعد الخثلان; each personal film (`src/data/personal/<id>.json`) follows one of the
  speaker's own lessons, speaks his name, and closes on his page: إياد قنيبي (2), لبيب نجيب (6), منقذ السقار (11),
  أحمد السيد (13), أنس شيخ اكريم (40), عبدالله العجيري (52), خالد بن حمد الجابر (68), حازم شومان (86), هيثم طلعت (113),
  باسم عليوة (119), علاء حامد (144), إبراهيم رفيق الطويل (153) and أحمد العربي (164).
- **MCP setup film** (`src/mcp/`, `docs/script-mcp.md`): connecting Faqieh's MCP server to ChatGPT, Claude and
  Gemini, then asking each a question it answers from the lessons. Every assistant's screen is a real recording in
  Chrome; the account's name, email and chat history were hidden as it was recorded.
- **Website tutorial** (`src/tut/`, `data/tut3/`): the website step by step, narrated while it is used at real
  speed: the home page, a search, the lesson and its tools, an account made on camera, the study tools, speakers,
  channels and playlists, Shorts, and the next day's «مساحتي» (My space). Recorded in Chrome on a virtual screen at
  60 fps.

## Narration

The narrator is **Mazen Lawand** (ElevenLabs voice library, `rPNcQ53R703tTmtue1AT`) on **`eleven_v4`**, seed 2024,
in Arabic and English. Each line is its own take (`scripts/gen_take.py`, from `data/<film>/script-<lang>.json`),
checked against ElevenLabs Scribe and, for Arabic, against its phonemes (`scripts/asr/`) before it is kept. The takes
are in `audio/vo/`; the prepared lines in `public/audio/vo/`, with their word timings in `src/data/vo-*.json`
(`scripts/prepare_audio.py`). The scholars' own voices are cut from their lessons (`public/audio/source/`,
`public/audio/inserts/`). Sound effects: `scripts/gen_sfx.py` (ElevenLabs).

## Rendering

Node 20+, ffmpeg and Python 3 with [uv](https://docs.astral.sh/uv/). The narration, sound, fonts, page snapshots,
lesson footage and every recording the films use are committed, so rendering needs no key and no network.

```sh
cd launches/faqieh
npm ci                                  # also rebuilds two lesson videos from their parts (below)
npm run typecheck
npm run studio
scripts/render.sh Film-ar-16x9 out/main # render, frame repair and loudness: out/main/film-ar-16x9.mp4
scripts/render.sh Tut-en out/tutorial
scripts/personal/build.sh 86 render     # a personal مشايخ film with its checks, in out/mashayikh-personal
npx tsx scripts/tut-captions.ts ar out/tutorial/faqieh-tutorial-ar.srt
npx remotion still src/index.ts ThumbTut-ar out/thumbs/tutorial-ar.png
```

`scripts/render.sh` renders on the GPU through `scripts/chrome-steady-gpu.sh` (`RENDER_CPU=1` draws in software),
repairs frames a parallel tab drew late (`scripts/repair_frames.py`), and normalizes loudness to −14 LUFS. Check a
render with `scripts/qa_motion.py` and `scripts/qa_tabs.py`. The tutorial's takes are 3072 × 1728, and their decoded frames
can fill the memory; `RENDER_EXTRA="--offthreadvideo-cache-size-in-bytes 3000000000"` caps them.

GitHub refuses files over 100 MB, so `public/video/lesson-320680-749.mp4` and `public/video/lesson-1767-145.mp4` are
committed as `.part-NN` files; `scripts/join_parts.mjs` (run by `npm ci`) joins them and checks their SHA-256.

## Recording

Everything recorded is committed; these tools are only for new takes.

- **Page snapshots**: `node capture/snapshot.mjs [id …]` opens each page in `capture/pages.mjs` on faqieh.com, signed
  in as the demo account (`FAQIEH_DEMO_EMAIL`, `FAQIEH_DEMO_PASSWORD` in `.env`; see `.env.example`), and saves it
  with its CSS, fonts and images to `public/dom/<id>/`.
- **iPhone**: `capture/ios/run.sh` runs `capture/ios/LaunchCaptureUITests.swift` in a scratch faqieh-ios
  checkout on a Mac's simulator and records it (`FAQIEH_MAC=user@host`).
- **Android**: `capture/android/run.sh` does the same on an Android emulator on that Mac.
- **Feature takes**: `scripts/features/take.py` and `take2.py` turn a recording into footage and marks
  (`public/features/<film>/`, `src/data/<film>-take.json`); `join_takes.py` joins two takes on one clock.
  `patch_email.py` covered the demo account's email in film 11's joined take; the signed-in take it was joined
  from (`f11a`) and the unpatched join are not committed, as they show that email.
- **مشايخ films**: `scripts/personal/sources.py fetch` and `scripts/personal/build.sh <id> media|pages|phones|render`.
- **Website tutorial**: `capture/tut/record.sh <take>` records `capture/tut/tut.mjs` in Chrome on Xvfb at 60 fps
  (`capture/web/grab.py` copies Xvfb's memory-mapped screen into ffmpeg). `tut.mjs` lists its `TUT_*` settings: the
  film accounts come from a JSON file named by `TUT_ACCOUNTS`, the sign-up confirmation links from `TUT_CONFIRM_FILE`,
  and the inbox shown on camera is a local page (`capture/tut/mail/`). `scripts/tut/takes.py`, `toasts.py` and
  `toastbars.py` turn the takes into footage and marks; `scripts/guide/dupfix.py` replaces repeated frames.
- **MCP film**: `capture/mcp/` drives Chrome on a Mac over the DevTools protocol (`broker.py`, `mac/macbroker.py`);
  `rec/take_*.py` records each assistant. `rec/clean.js` hides the account's name, email, chat history and promos on
  every recorded page; the names to hide come from `rec/private-names.json` (not committed; see
  `rec/private-names.example.json`).

Not committed: the final renders (`out/`), the raw recordings (`capture/raw/`), the full source lessons, logins,
the film accounts' passwords and API keys.

## Code and credits

`src/Root.tsx` registers every composition. `src/parts/` holds the shared pieces (live pages, cursor, devices,
waveform); `src/features/phone.tsx` and `src/features/parts.tsx` draw the phone films; `src/lib/` holds timing and
motion.

- Fonts: Noto Naskh Arabic UI, Noto Sans Arabic, Kitab and Inter (OFL; licenses in `public/fonts/`), Thmanyah Serif
  Display and Gilroy.
- Lessons, the scholars' voices and portraits, titles and transcripts: their speakers and channels, through Faqieh.
- Narration and sound effects: ElevenLabs. Store badges: Apple, Google and Huawei.
- Mark and name: Faqieh.

Code is MIT; see [LICENSE](LICENSE). Remotion has [its own license](https://www.remotion.dev/license).
