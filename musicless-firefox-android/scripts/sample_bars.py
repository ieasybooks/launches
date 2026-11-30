"""The status bar's colour through each take, ten times a second: the film redraws the bar (the recording's carries
the owner's notifications and a right-to-left clock), so it takes its background from an empty spot in the middle of
the real one. usage: sample_bars.py → src/data/bars.json"""
import json, pathlib, subprocess
ROOT = pathlib.Path(__file__).resolve().parent.parent
out = {}
for lang in ("en", "ar"):
    out[lang] = {}
    for mp4 in sorted((ROOT / "footage" / lang).glob("*.mp4")):
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp4), "-vf", "fps=10,crop=24:12:528:40,scale=1:1,format=rgb24", "-f", "rawvideo", "-"],
                             capture_output=True, check=True).stdout
        out[lang][mp4.stem] = ["#%02x%02x%02x" % tuple(raw[i:i + 3]) for i in range(0, len(raw) - 2, 3)]
(ROOT / "src/data/bars.json").write_text(json.dumps(out))
print({l: {k: len(v) for k, v in d.items()} for l, d in out.items()})
