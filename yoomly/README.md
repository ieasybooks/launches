# Yoom.ly · يُملي

The 12-second Arabic launch film for [Yoom.ly](https://yoom.ly) shows how to write Arabic using an English keyboard.
Type `mar7aba`, press Space to get «مرحبا», then copy the text. A gold line connects the 7 key to ح.
Seven keystrokes, Space and Copy make up the soundtrack. There is no music or narration.

## Render

Run these commands from `yoomly/` on Linux with [uv](https://docs.astral.sh/uv/), FFmpeg with libx264 and FFprobe.
The included editor captures and fonts let you render without a live website or API key.

```sh
uv venv --python 3.13
uv pip install -r requirements.txt
source env.sh
python render.py
python landscape.py
python player.py
```

Each render produces an H.264 video at 60 fps in Rec. 709 and a matching PNG cover. Generated files stay in the
ignored `out/` directory. Run `render.py` first because the landscape version copies the compact video's stereo
48 kHz AAC track.

| Layout | Dimensions | Video |
| --- | --- | --- |
| 4:5 feed | 1080 × 1350 | `Yoomly-12s.mp4` |
| 9:16 vertical | 1080 × 1920 | `Yoomly-12s-Vertical.mp4` |
| 16:9 landscape | 1920 × 1080 | `Yoomly-12s-Landscape.mp4` |

Open `out/watch.html` to play the compact film offline. To check the frame timing, conversion, copy confirmation,
audio and player controls, run the following after rendering all three formats.

```sh
python -m playwright install chromium
python verify.py
```

## Editing

- `timing.py` sets the shared clock. The first suggestion appears at 2.2 seconds, Space lands at 3.9 seconds and
  the Arabic result appears at 4 seconds. Copy confirmation follows at 7.07 seconds.
- `stage.py` draws the browser and keys. At 8.8 seconds, the key labels start to reassemble into the Latin word
  beside the Arabic result. The vertical layout adds space above and below the compact composition.
- `landscape.py` puts the editor on the left and the Arabic instructions on the right, then moves the words
  to the center for the closing comparison.
- `taps.py` synthesizes each contact sound using the same timing as the animation.
- `python sheets.py` makes a contact sheet. `python package.py` bundles the editable sources and assets.

## Sources and licenses

The letterforms, first suggestion, toolbar and copy confirmation come from the
[Yoom.ly editor at 13aa5a4](https://github.com/ieasybooks/yoom.ly/tree/13aa5a4ee72fd6727201fc08be5e4a898ca31ab2).
The Chromium captures and their input, layout and clipboard records are in `art/site/hello/`. The browser frame,
keycaps, pointer, lettering accents and closing animation were drawn for the film.

To replace the captures, set `YOOMLY_SRC` to the editor checkout's `src` directory before sourcing `env.sh`,
install Playwright Chromium and run `python capture.py`. The script routes requests to the local Python app
and overwrites the capture files.

The film code uses the [repository's MIT license](../LICENSE). The editor's license and attribution files are in
[notices](notices/). Noto Naskh Arabic, IBM Plex Sans Arabic and Inter use the SIL Open Font License 1.1.
[Font and icon notices](art/LICENSE-FONTS) include the Heroicons MIT license.
