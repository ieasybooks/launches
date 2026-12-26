# حصاد ٢٠٢٦: EasyBooks' year in review

A film of the year, in Arabic («حصاد ٢٠٢٦») and English ("2026 Wrapped") at 60 fps in 9:16, 4:5 and 16:9 (98 s), with sound effects only:
no voice and no music, and it reads the same on mute. One colour, one sentence and one drawing to a slide.
It is told from the viewer's side: what they got, what they did with it and what they wrote.

| Slide | Says | Source |
|---|---|---|
| Launches | nine months of building فقيه (a line for each day, lit where its repositories have commits) with two launches in April, then 8 launches from 8 October to 21 December (75 days); a selection, not every release, and arabi.tools counts once | git; the announcements; both kept by hand in `src/data/year.json` |
| الجامع | 63 thousand books on the computer, a thousand to each spine | aljam3.com |
| أدوات العربية | three separate tools: sound to text and subtitles, images and PDF to text, vowel marks for a text | arabi.tools; the texts are its own examples |
| باحث | more than 3 years, hundreds of thousands of people, hundreds of thousands of transcribed lessons | the closing announcement, 4 December |
| فقيه | more than 100,000 transcribed hours (136.9 months without a stop) | the launch announcement, 10 December |
| مفيد، بلا موسيقى | what each one does | |
| The bill | all five are free and without ads | their sites, store pages and announcements |
| Downloads | 260 thousand for five programs, each with its own number, and 8 million for the open books | all-time figures. تفريغ: PyPI; تحويل: PyPI, RubyGems and GitHub; الجامع: Google Play and GitHub; فقيه, مفيد: Google Play (فقيه took over باحث's page there, with its installs). The iPhone and AppGallery are not in them, and package downloads include automatic ones. Books: Hugging Face, all datasets |
| Posts | 500 thousand views on all platforms | the owner's figure. The circles are Telegram only: 354 thousand views on 35 posts (t.me/ieasybooks), with the three about arabi.tools in one circle |
| Your words | three five-star reviews of 2026, quoted as written, without names; the English film translates them and says so | Google Play; kept by hand in `src/data/year.json` |
| Last card, 2027 | the year on one card, then a blank page | |

The figures are those of 26 December 2026. `python3 scripts/year.py` reads the downloads and the posts again (`--dry` only
prints them) and writes `src/data/year.json`; the drawings and counts follow it, except the round figures written in
`src/copy.ts` in both languages (63 thousand, 100 thousand, 260 thousand, 8 million, 500 thousand, 11 weeks).

## Render

The compositions are `Hasad-<ar|en>-<9x16|4x5|16x9>`; all six have the same timing. The three shapes of a language share one sound file, and the
English one is the Arabic one with its sides swapped (`--ltr`).

```sh
npm ci
npm run studio
node scripts/render.mjs Hasad-ar-9x16 out/film.mp4 --muted --concurrency=4 --crf=15
uv run --with numpy --with soundfile python scripts/sound.py out/sound.wav
ffmpeg -i out/film.mp4 -i out/sound.wav -map 0:v -map 1:a -c:v copy -af "volume=7dB,alimiter=limit=0.6:attack=2:release=60:level=false" -c:a aac -b:a 256k -movflags +faststart out/final/hasad-2026-ar-9x16.mp4
node scripts/cards.mjs out/cards   # the last card as six images to share, at twice the film's size
```

The words of both films are in `src/copy.ts`. The slides are laid out once, for Arabic, and `src/parts/lang.ts` mirrors every box for English.

`src/parts/layout.ts` holds the measures of the three shapes, `src/Film.tsx` the order, the length and the pace of the slides, `src/scenes` the slides and `src/parts/charts.tsx` the
drawings. `scripts/sound.py` places the effects of `audio/sfx` on the moments of the picture; they come from the earlier launch films. The fonts are Alexandria and Noto Naskh Arabic UI (OFL). Logos belong to their projects.
