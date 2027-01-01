# Musicless on Safari (بلا موسيقى في Safari): announcement film

The announcement for **Musicless on Safari**, for iPhone, iPad and Mac: the free extension that removes most of the
background music from YouTube videos and keeps the voices, now as a Safari extension. One Remotion timeline renders
the film in **English (about 23 s)** and **Arabic (about 27 s)** at **60 fps**, in **4:5** (1080×1350) for the X and
LinkedIn feeds and **9:16** (1080×1920) for Shorts, Reels and Stories. It shows no setup steps.

Both shapes are 1080 wide, so the words keep their sizes; 9:16 spends its extra height on room around them and keeps
what matters above the bottom fifth, where the apps lay their captions and buttons (`makeLayout` in
`src/film/context.tsx`).

It continues the Musicless films (`../musicless`, `../musicless-audio`): the brand's ink and paper, its lockup and
snapped note, Alexandria for the film's own words, the same narrator, and notes that snap the way the logo's note
does. The film's sound has no music at all: the music is only ever shown, as notes.

## Story

1. **Safari.** On ink, the lockup, "Now on" and a large "Safari", with music notes streaming along a staff across
   three line drawings of a phone, a tablet and a laptop, each playing a video. The first frame is already this, so
   it works as a feed thumbnail. «Musicless is now on Safari, for iPhone, iPad and Mac.»: each device lifts as it
   is named, and its name lands under it.
2. **Less music.** The tablet's player comes forward and fills the frame; the others make way. "Less music" lands on
   "most"; on "music" the player's note is tapped and every note snaps like the logo's, from the button outwards, the
   staff parts, and "music" shrinks. "on YouTube." lands on "YouTube"; a voice line opens across the picture, and
   "The voices stay." lands on "voices". The Arabic, «موسيقى أقل في YouTube. وتبقي الأصوات.», follows the narration's
   «وتُبقي الأصوات» (it keeps the voices).
3. **The note in the player.** Paper rises with the player. «Want the original sound?»: the camera moves in on
   Musicless's note in the player, whose tooltip says "Restore original sound". On "tap" it is tapped: the note
   loses its stroke, notes rise out of the picture (the music is back) and the tooltip says "Remove music". After the
   line it is tapped again and every note snaps.
4. **On your device.** The three devices again, in ink, each with a voice line on its screen. On "device" a lock
   settles on each screen; on "never" the cloud above them, with its upload arrow, is struck through and fades.
5. **End card.** The lockup (its note snaps), "Now on Safari", the three devices with their names, "Free" on "free",
   and `musicless.ieasybooks.com` typed out as "Get it now" is said. The voice line runs along the bottom to the
   last frame.

Every visual action is timed from a spoken word (`src/film/times.ts`).

## What is real and what is drawn

- **Musicless:** the lockups and note are the brand files (`src/film/parts/logoPaths.ts`, from `assets/brand` in the
  musicless repository). The player's button is the extension's own glyph (`extension/icons/player-on.svg` and
  `player-off.svg`), and its tooltips are the extension's own words (`control_on`,
  `control_name` in `extension/_locales`): "Restore original sound" / «استعادة الصوت الأصلي» and "Remove music" /
  «إزالة الموسيقى». What the film says follows the App Store listing for the Safari version
  (`docs/app-store-listing.md` in the musicless repository, release 1.2.0): it removes most of the background music,
  the note in the player restores the original sound and removes the music again, it runs on the device and never
  uploads audio, and it is free.
- **Drawn:** the devices are line drawings in the brand's colours, not pictures of Apple's products, and the film
  shows no Safari or iOS interface. The player is drawn after YouTube's modern player, without the site's logo, as in
  the launch film. The video in it is an original illustration (a night sky, a star and a planet), so no one's video
  or music appears. The clock in the player is only plausible. There are no store badges, store links, ratings or
  user counts.

## Narration

**Mazen Lawand** (`rPNcQ53R703tTmtue1AT`) on **`eleven_v4`**, stability 0.5, similarity 0.8, seed 2024, with the
`[speaking quickly]` tag, as in the other Musicless films. Each language is one continuous take
(`data/script-{en,ar}.json`), cut into lines at real silences (`scripts/gen_take.py`); `src/lib/timeline.ts` adds the
film's pauses. Scribe hears the English take word for word; in the Arabic take it writes «النوتة» as "Note" and
matches everything else (`scripts/qa_take.py`).

- The Arabic script spells Latin names in Arabic letters for the narrator (سفاري، آيفون، آيباد، ماك، يوتيوب); the
  captions and the screen keep them in Latin. It follows the extension's conventions (`docs/translations.md` in the
  musicless repository): «إضافةُ «بلا موسيقى»» as the subject with feminine agreement (تُزيل، تُبقي، وهي مجانية),
  the glossary's الأصوات البشرية, and لا يُرسَل rather than يُرفَع for "uploaded". The name is quoted and the
  ة carries a damma: the launch film's fix for Mazen reading «إضافةٌ بلا موسيقى» ("an extension without music").
  The quotes also make Mazen pause after «إضافةُ» (about 0.1 s, heard by the owner; six new seeds of the line all
  paused 40 to 60 ms), so the take keeps its reading and `scripts/close_gap.py ar hook1 0.642 0.718` cuts the silence
  between the two words, leaving a joint as tight as the launch film's. This take was not scored with the launch
  film's phoneme model.

```sh
uv run --with numpy python -I scripts/gen_take.py en     # or ar; --split-only re-cuts the existing take
uv run --with numpy python -I scripts/qa_take.py en
uv run --with numpy python -I scripts/qa_cuts.py en
uv run --with numpy python -I scripts/close_gap.py ar hook1 0.642 0.718   # after a re-split of the Arabic take
uv run --with numpy python -I scripts/prepare_audio.py
```

Rebuilding narration reads `ELEVENLABS_API_KEY` from the ignored monorepo `.env`. Do not copy it.

## Sound

The Musicless films' own effects (`audio/sfx_raw`, from `../musicless-audio`): a click for each tap, the wooden snap
and scattering pieces when the notes break, a thud, paper, air, a pop, and single keystrokes for the address. No
music, bells or tones (`scripts/qa_sfx.py`). The mix is narration-led and mastered to −14 LUFS.

## Render

```sh
npm ci
npm run studio
./scripts/render_all.sh            # en and ar, 4:5 and 9:16 → out/final/musicless-safari-<lang>-<shape>.mp4
uv run --with numpy python -I scripts/gen_captions.py en   # and ar: SRT and WebVTT in out/final
uv run --with numpy python -I scripts/qa_video.py out/final/musicless-safari-en-4x5.mp4
python3 scripts/qa_delivery.py
```

## Credits

- Narration: Mazen Lawand's voice from the ElevenLabs voice library.
- Fonts: Alexandria, Roboto and Noto Sans Arabic (SIL Open Font License).
- Safari, iPhone, iPad and Mac are trademarks of Apple Inc. YouTube is a trademark of Google LLC. Musicless is an
  independent project and is not affiliated with or endorsed by Apple, YouTube or Google.
