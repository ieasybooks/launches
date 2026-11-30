# Musicless on your Android phone (بلا موسيقى على هاتفك الأندرويد): setup guide film

A short how-to for people who are not technical: set up **Musicless** on an Android phone, in **Firefox**, then add
two free extras that Musicless's users want with it: **uBlock Origin** (no ads) and **Video Background Play Fix** (the
video keeps playing in another app and with the screen off), and show Firefox's own small window (picture-in-picture
needs no add-on). One Remotion timeline renders the film in **English (about 2:08)** and **Arabic (about 2:26)** at
**60 fps** in **9:16** (1080×1920).

It continues the Musicless films (`../musicless`, `../musicless-audio`): the brand's ink and paper, Alexandria for the
film's own words, the same narrator, and no music in the film's own sound.

## Story

1. **Hook** (ink). Musicless first: a YouTube player with music streaming round it as notes; the notes snap the way
   Musicless's note does and a voice line stays. The player goes into a phone, and the two extras land on their words:
   an ad pops up and uBlock Origin's shield takes it; the screen goes dark while the voice plays on (Video Background
   Play Fix's icon in it). Then Firefox itself: the screen wakes and the player shrinks into a small window, Firefox's
   logo beside it, and it holds there for a moment before the paper rises.
2. **The phone** (paper). The real recordings, one action per line, the step above the phone and the sentence below
   it. The camera moves in on what is tapped; a ring closes in on each button a moment before the tap. Everything
   that moves plays at its own speed except Firefox's download from the Play Store, the one stretch sped up: it gets
   a big fast-forward badge at the top of the phone ("⏩ 4×", cream with an ink edge so it reads over dark screens,
   its arrows running) and a film reel spinning up and down in the sound (`src/film/fast.ts`,
   `parts/FastBadge.tsx`). Waits on a still screen are shortened without a word.
   1. *Install Firefox*: Musicless works in Firefox. The Play Store's Firefox sheet, Install, the download, Open.
   2. *Add Musicless*: ⋮ → Extensions, scroll to Find more extensions, the add-ons site's search ("musicless" in
      English, «بلا موسيقى» typed on the Arabic keyboard in Arabic: the listing is "Musicless | بلا موسيقى"),
      Musicless, Add to Firefox, Add, OK. Musicless opens its own page: **Turn on Musicless**, and "Musicless is on".
   3. *Two free extras*: ⋮ → Extensions → Manage extensions; the plus next to uBlock Origin, Add, OK; scroll down, the
      same for Video Background Play Fix. The back arrow returns to Musicless's page.
   4. *Watch YouTube*: Open YouTube, then Kurzgesagt's *The Largest Star in the Universe*, at its own speed and with
      its own sound from the tap: no ad, Musicless's "Removing music" for a few seconds, then the music goes and the
      voice stays (on "remove" in English; in Arabic, whose lines are longer, in the pause before «تحتاج…»).
   5. *Small window* ("Built into Firefox"): full screen, then Home: the video shrinks into Android's
      picture-in-picture window. Full-screen video hides the phone's buttons and Home was pressed from the computer,
      so the camera pulls back to the whole phone and the film draws the button bar, a "Home" label and the press.
   6. *Screen off* ("With Video Background Play Fix"): the screen goes dark and the sound goes on.
3. **End card** (ink). Musicless's lockup, "on your Android phone", Firefox and the two extras.

Every tap is timed from the word that asks for it (`src/data/edit.json`, words resolved in `src/film/edit.ts`).

## The footage

Everything inside the phone is a real screen recording of a Samsung Galaxy Note 20 (SM-N980F, Android 13,
1080 × 2400), driven over ADB (`scripts/phone.py`): Firefox 160 for Android, the add-ons from addons.mozilla.org,
the Play Store and YouTube's mobile site, in Arabic for the Arabic film and English for the English one (Firefox's
and the Play Store's own language, set per app). The phone's own sound (the video with Musicless removing its music)
was captured from the device with scrcpy (playback capture, not played aloud), not from a microphone.

Takes per language: `play` (the Play Store install), `mless` (Extensions → the add-ons site → Musicless → Add; in
Arabic also Turn on), `extras` (Turn on Musicless in English; the two extras; Open YouTube) and `watch` (the video,
full screen, Home). `footage/v1/` keeps the first version's takes and `footage/v2/` the second version's Arabic
`mless` (searched "musicless") and its `turnon` pickup.

- `scripts/phone.py rec-start <lang>/<take> [--audio]` starts `screenrecord` on the device (24 Mb/s) and, with
  `--audio`, scrcpy; every tap, swipe and key goes through the script and is logged with its time
  (`footage/<lang>/<take>.taps.json`). `screenrecord` stops itself after 3 minutes and loses the last 3 seconds or so
  when it is stopped (it writes frames only while the screen changes, and the last ones never arrive), so a take ends
  a few seconds after its last action and the film holds its last frame; a missed moment is a short pickup take
  from the same screen. `phone.py type-keys` types any script by tapping the on-screen keyboard's keys (the Arabic
  search: `adb input text` types ASCII only).
- A touch is logged when adb returns: usually 0.22 s after the screen answers, but up to 4 s later when the network to
  the phone stalled. `scripts/sync_taps.py` finds each touch's answer in the recording (screenrecord writes a frame
  only when the screen changes, so an answer is a burst of frames after a still screen) and writes it as `seen`;
  a few were read off the frames by eye, with the Arabic typing (listed in the script). The film times touches and
  edit keys from `seen`.
- `scripts/prepare_footage.py` turns the variable-rate recordings into 60 fps with frequent keyframes (exact frames
  when seeking), holds each take's last frame for 8 s, moves the sound onto the picture (the sound starts 1.50 s
  (Arabic) and 1.105 s (English) after the picture, measured against the original uploads in `public/media`), and
  writes where each take's picture changes (`src/data/motion.json`; each frame against the screen 0.1 s before it,
  since screenrecord also keeps writing frames over some still screens, such as Firefox's add-on dialog): the "⏩"
  label shows only over a sped-up stretch that moves, and the edit uses it to let each tap's screen settle.
- `scripts/sample_bars.py` samples the real status bar's colour ten times a second. The film redraws the status bar
  in that colour (the recording's carries the owner's notifications, and the phone's system language is Arabic).
- The "Turn on Musicless" page shows only until Musicless is turned on, and Firefox keeps that choice
  (`storage.sync`) even when the add-on is removed. The phone had Musicless on from earlier tests, so before each
  pass the choice was cleared through Firefox's remote debugging (Settings → Remote debugging via USB, the debugger
  socket forwarded over adb, `browser.storage.sync.remove("consented")` in Musicless's own page) and the setting was
  switched off again afterwards.
- What the film covers: the Play Store's home page behind the Firefox sheet (the owner's account picture) is dimmed
  as Android dims it; the home screen behind the small window is the film's own (`src/film/parts/Home.tsx`), with
  the recording's small window in it. Firefox's top sites were hidden while recording (its home page setting, put
  back afterwards); the YouTube home feed is cut before it loads. The add-ons site has no Arabic version for Android
  (it sends Arabic Firefox to en-GB), so both films show it in English; the Arabic narration names its button.
  Everything changed on the phone was noted while recording and put back.
- Edits (`scripts/gen_edit.py` → `src/data/edit.json`): around each tap the take plays at its own speed, 0.8 s before
  and after it until its screen stops changing (1.2 to 2.6 s: a dialog sliding in, a page loading); the waiting on a
  still screen in between is shortened. When the next word comes too soon for both, the next tap's lead-in gives way
  first (`src/film/edit.ts`). A list reaches its end in two strokes, played at their own speed; when they do not fit
  before the next tap, the still pause between the strokes is shortened. Strokes after that only bounced the list and
  are cut. A take jumps where an anchor repeats a film time: past Firefox's turn into landscape, and
  from full screen to the moment Home is pressed. From Home, the full-screen picture's last frame moves into the small window while the
  home screen comes up, and the window then plays the recording's own small window. The screen-off beat dims the
  drawn phone while the take's sound plays on: the phone locks 5 s after its screen goes off, so it was not switched
  off on camera (the Musicless store-release tests on the same phone confirmed playback continues with the screen
  off).

The takes are not in the repository (they were recorded on a borrowed phone): `footage/` (the raw takes) and
`public/footage/` (the prepared ones) are ignored, so rendering needs the takes recorded again or copied in.

## Narration

**Mazen Lawand** (`rPNcQ53R703tTmtue1AT`) on **`eleven_v4`**, stability 0.5, similarity 0.8, seed 2024, as in the other
Musicless films but without the `[speaking quickly]` tag: a guide reads calmly. Each language is one continuous take
(`data/script-{en,ar}.json`), cut into lines at real silences (`scripts/gen_take.py`). A sentence with two or three
taps is two or three lines of one `group` (cut at its commas), so the film can pause after each tap while the caption
shows the whole sentence; `src/lib/timeline.ts` adds the film's pauses (`PLAN`, and `PLAN_LANG` where one language
needs its own). Scribe hears the English take word for word, and the Arabic one word for word except the Latin names
it writes in Latin (`scripts/qa_take.py`). In the Arabic take the narrator ran «افتحِ القائمة» into «واضغطْ», where
the film pauses for the menu, so those two lines were re-recorded alone and spliced in (`scripts/patch_line.py`).

- Button labels are the apps' own as recorded: Extensions / «الامتدادات», Manage extensions / «أدِر الامتدادات»,
  Find more extensions / «البحث عن المزيد من الامتدادات», Add / «إضافة», OK / «حسنًا», Turn on Musicless /
  «تفعيل «بلا موسيقى»», Open YouTube / «فتح YouTube». The Arabic script spells Latin names in Arabic letters for
  the narrator (فايرفوكس، يو بلوك أوريجين، فيديو باكجراوند بلاي فِكس، ميوزِكْلِس، آد تو فايرفوكس); captions keep
  them in Latin. The name is always «بلا موسيقى» with feminine agreement, and the voices are «الأصوات البشرية».

```sh
uv run --with numpy python -I scripts/gen_take.py en     # or ar; --split-only re-cuts the take without a new one
uv run --with numpy python -I scripts/qa_take.py en
uv run --with numpy python -I scripts/patch_line.py ar manage "افتحِ القائمة،" القائمة   # and manageb (after gen_take)
uv run --with numpy python -I scripts/prepare_audio.py
uv run --with numpy python -I scripts/qa_cuts.py ar     # every line starts and ends in silence
```

Narration reads `ELEVENLABS_API_KEY` from the ignored monorepo `.env`.

## Sound

The Musicless films' effects (a soft click for each tap, the wooden snap when the music goes, a card for each
arrival). The phone's own sound sits about 1 dB under the narration (−24 LUFS) where nobody speaks and dips 16 dB
under the narrator (`src/film/sounds.ts`, applied in `scripts/mix_audio.py`). The mix is mastered to −14 LUFS.

## Render

The hook's player shows the same clips as the Musicless film; they are ignored here, so copy them in first:

```sh
mkdir -p public/media && cp ../musicless/footage/largest-star-{en,ar}.mp4 public/media/
npm ci
npm run studio
UV=uv CONCURRENCY=6 ./scripts/render_all.sh     # en and ar → out/final/musicless-firefox-android-<lang>-9x16.mp4
uv run python -I scripts/gen_captions.py en      # and ar: SRT and WebVTT next to the films
```

## Credits

- Demo video: *The Largest Star in the Universe – Size Comparison*, Kurzgesagt – In a Nutshell, and its Arabic
  version on بكل بساطة – Kurzgesagt.
- Firefox's logo (Mozilla), uBlock Origin's (its repository) and Video Background Play Fix's (its add-ons listing),
  shown as the add-ons' own icons.
- Fonts: Alexandria, Roboto, Noto Sans Arabic, Noto Naskh Arabic and Noto Sans Mono (SIL Open Font License).
