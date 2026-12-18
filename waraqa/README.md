# Waraqa · ورقة

A bilingual launch film for printed Arabic OCR. It opens on a single ḍamma in an Al-Ghayah scan. The same mark reappears in gold in the recognized word. The film then follows the page through layout detection, line recognition, the benchmarks, local conversion, the developer packages and the web model selector.

| Composition | MP4 (local `out/`) | Frames at 30 fps | Duration |
| --- | --- | ---: | ---: |
| Waraqa-ar-16x9 | `out/waraqa-ar-16x9.mp4` | 2,733 | 91.100 s |
| Waraqa-ar-9x16 | `out/waraqa-ar-9x16.mp4` | 2,733 | 91.100 s |
| Waraqa-en-16x9 | `out/waraqa-en-16x9.mp4` | 2,222 | 74.067 s |
| Waraqa-en-9x16 | `out/waraqa-en-9x16.mp4` | 2,222 | 74.067 s |

The masters are 1920×1080 or 1080×1920, H.264 BT.709 with fast start, stereo AAC at 48 kHz and a target of −14 LUFS. Each language has a narration-only track and optional SRT and WebVTT captions in `out/`. The two layouts share the same audio in each language. No music.

## Render

Run from this directory with Node 20+, ffmpeg, ffprobe, Python 3.10+, NumPy and Pillow. The prepared mixes, local fonts, scans and effects are included. No ElevenLabs key is needed to render. Remotion installs Chrome Headless Shell on first use. Set `CHROME_PATH` to supply another compatible binary.

```sh
npm ci
npm run typecheck
npm run studio
uv run --with numpy --with pillow npm run render:all
```

For one master, run the two stages separately. Set `CONCURRENCY` to adjust the four Remotion workers. The three frame ranges `book`, `reader` and `release` can also be rendered individually in place of `all`. Render all ranges after changing timing.

```sh
node scripts/frames.mjs all ar-16x9
uv run --with numpy --with pillow ./scripts/finish.sh ar-16x9
```

The frame cache in `out/frames` is disposable after encoding. The full render uses about 5 GB of temporary space. For a quick preview or a set of review frames, use the following commands.

```sh
npm run render -- Waraqa-en-9x16 out/draft.mp4 --scale=0.5
npm run stills -- Waraqa-ar-9x16,Waraqa-en-16x9 1.3 layout-0.5 network-0.5 score+4 free+1
```

`scripts/finish.sh` assembles the frame sequence, applies the loudness and true-peak limiter, checks duration and stream properties, and decodes the MP4 to inspect adjacent frames and identify clipped audio. It saves 16 full-size stills per film, a contact sheet and QA records with a SHA-256 digest. Inspect those stills for legibility, layout and Arabic shaping. The contact sheets in `out/` use the final encoded frames.

## Narration and timing

The [Arabic](data/script-ar.json) and [English](data/script-en.json) scripts separate pronunciation from captions. Mazen Lawand reads both on ElevenLabs `eleven_v4`, stability 0.5, similarity 0.8, seed 2024. Each language started as one continuous take; revised lines (`ar/brand`, `ar/layout`, `ar/test`, `ar/score`, `ar/size`, `ar/code`, `ar/models`, and `en/score`) were patched individually with context, checked with Scribe, and level matched. The original takes, patches, and character timings are in `audio/vo/`. The Scribe checks of the assembled narration are in [voice-qa-ar.json](data/voice-qa-ar.json) and [voice-qa-en.json](data/voice-qa-en.json).

`scripts/mix.py` schedules the quiet cuts on a 48 kHz time base, adds 65 non-musical paper, air, keyboard and interface cues per film, and writes the scene and spoken-word timings. `src/data/` drives the animations. `data/timing-*.json` records clip lengths and sound events. The final frames hold the address for just over two seconds after the voice ends.

```sh
uv run --with numpy ./scripts/rebuild_audio.sh
python3 scripts/captions.py
python3 scripts/qa_take.py ar --assembled
python3 scripts/qa_take.py en --assembled
```

These commands reuse the supplied audio offline. For a **new paid take**, run `uv run --with numpy python scripts/gen_take.py ar` or replace `ar` with `en`. Check the new take with `python3 scripts/qa_take.py ar`. Synthesis and transcription load the shared key at runtime from the parent film collection's ignored environment file, with the arabi.tools project as fallback. For revised narration, recheck the word indices and caption breaks before running `scripts/mix.py` and rendering all frames. Review any new take by ear before release.

## Source and release notes

- The [Python repository](https://github.com/ieasybooks/waraqa) supplies the seven base character error rates, model sizes, reader architecture, conversion formats and CPU timings. The four highlighted results include ties and count cloud refusals. Base CER excludes vowel marks. Following the training-corpus overlap audit, the Hindawi evaluation split is labeled `Hindawi 30–44` (matching the Python README: `0.94%` across the 15-page split, `0.51%` excluding the 3 sampled-book pages, `0.80%` on the 4 positively attributed unsampled-book pages within `30–44`, and `0.85%` on the 51 positively attributed unsampled-book pages across the full 200-page Hindawi set). The sizes refer to the ONNX line reader. Full-book conversion downloads additional models. The displayed times are published estimates.
- The original Al-Ghayah page 230 and [OCR output](data/al_ghayah_00230.txt) come from the local evaluation material for the published example. The text excerpt joins a line break. `scripts/art.py` derives the opening and reader crops and generates the seeded paper stocks. Page 550 supplies the line boxes and headings. The two halves of al-Mutanabbi’s verse illustrate couplet pairing. The circuit diagram and motion timing are illustrative. The modern scan is Hindawi sample 0034.
- The [Rust repository](https://github.com/ieasybooks/waraqa-rs) defines the library (`waraqa`) and CLI (`waraqa-cli`), which provide page and line OCR. Both crates are published on [crates.io](https://crates.io/crates/waraqa) (`0.1.1`; dynamic ONNX Runtime 1.31+ required) alongside prebuilt GitHub Release binaries bundling the runtime. [PyPI](https://pypi.org/project/waraqa/) (`0.1.2`, full-book PDF/DOCX/EPUB pipeline with bundled `onnxruntime` dependency) and [Hugging Face](https://huggingface.co/ieasybooks-org/waraqa) are live.
- The [web demo](https://arabi.tools/ocr) runs on the site's server. The local packages run offline after model setup. The model selector (`Model`/`النموذج`, `Google Drive`, `Waraqa`/`ورقة`, `TXT · DOCX · JSON`) is verified against the deployed `arabi.tools` (`v0.10.0`) source.
- Fonts and effects follow the studio collection. Kitab with separate letter and mark layers, Thmanyah and Gilroy come from the arabi.tools films. Readex Pro and Newsreader come from Shawared, Noto Sans Mono from Musicless Audio. The arabi.tools mark belongs to iEasyBooks. Paper, air and UI sounds are the studio's existing ElevenLabs effects from Shawared and the OCR film.
