"""Finds when a people take shows a list grid (speakers, channels, playlists) and writes "masks" for it into
src/data/guide-takes.json: the film covers the grid's second row with the page's own background while it is on screen
(the speakers list's second row shows a scholar the films never feature; the first row is all the steps need). The
speakers and channels grids are covered; the playlists grid is not.

A frame shows a list when its title band (the page title and the list's search box, y 112–190 CSS) matches the list's
own band, taken from a frame where the list is surely up (a mark plus 0.8 s); a page crossfading in or out counts.

usage: python3 scripts/guide/grid_mask.py people-ar people-en"""
import json, pathlib, subprocess, sys
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / "src/data/guide-takes.json"
data = json.loads(DATA.read_text())
W = 2880
Y0, Y1 = 224, 380  # the title band, px


def bands(path):
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"crop={W}:{Y1 - Y0}:0:{Y0},scale={W // 4}:{(Y1 - Y0) // 4}", "-f", "rawvideo", "-pix_fmt", "gray", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    n = (W // 4) * ((Y1 - Y0) // 4)
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).astype(np.int16)


def frame_rgb(path, t, y, x0, x1):
    out = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(path), "-frames:v", "1", "-vf", f"crop={x1 - x0}:2:{x0}:{y}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    return np.frombuffer(out, np.uint8).reshape(-1, 3).mean(axis=0)


for take in sys.argv[1:]:
    d = data[take]
    path = ROOT / "public" / d["file"]
    marks = {m["name"]: m["t"] for m in d["marks"]}
    allb = list(bands(path))
    refs = [allb[int((marks[n] + 0.8) * 60)] for n in ("speakers-2", "channels", "playlists") if n in marks]
    diff = [min(np.abs(b - r).mean() for r in refs) for b in allb]
    on = [x < 9.0 for x in diff]
    runs, start = [], None
    for i, f in enumerate(on + [False]):
        if f and start is None:
            start = i
        elif not f and start is not None:
            if i - start > 20:
                runs.append((start, i))
            start = None
    # (the playlists grid's rows are taller and show no one the films leave out: not covered)
    runs = [(a, b) for a, b in runs if a / 60 < marks["playlists"]]
    ar = take.endswith("-ar")
    x0, x1 = (40, 1290) if ar else (150, 1400)
    bg = frame_rgb(path, marks["speakers-2"] + 0.8, 2 * 592, 2 * 700, 2 * 760)
    color = "#%02x%02x%02x" % tuple(int(round(v)) for v in bg)
    d["masks"] = [{"from": round(a / 60 - 0.1, 3), "to": round(b / 60 + 0.1, 3), "rect": [x0, 572, x1 - x0, 328], "fade": 14, "color": color} for a, b in runs]
    print(take, color, ", ".join(f"{m['from']}–{m['to']}" for m in d["masks"]))
DATA.write_text(json.dumps(data, ensure_ascii=False, indent=1))
