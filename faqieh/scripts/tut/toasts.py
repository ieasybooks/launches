"""Where the site's toasts are on screen in each take (owner 12-17: "the alerts progress bar is progressing in a weird
way": the film cut still stretches while a toast's bar was draining, so the bar jumped). A toast sits at the top
centre, over the search bar, its progress bar a thin green line along its foot (screen CSS y ≈ 141, lower for a two-line toast): the frames where
that line is seen, widened by the toast's way in and out, go into src/data/tut-takes.json as "toasts" [[from, to], …]
(take seconds). The film keeps those stretches whole (src/tut/TutFilm.tsx, deadAir).

usage: uv run --with numpy python scripts/tut/toasts.py <take> [<take> …]"""
import json, pathlib, subprocess, sys
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / "src/data/tut-takes.json"
data = json.loads(DATA.read_text())
# the band the bar is drawn in (screen CSS px) and how many green pixels make a bar (at a quarter of the 2× recording)
X0, X1, Y0, Y1 = 470, 1066, 132, 180
for take in sys.argv[1:]:
    T = data[take]
    dpr = T.get("dpr", 2)
    k = 2  # measured at half the recording's size
    w, h = int((X1 - X0) * dpr / k), int((Y1 - Y0) * dpr / k)
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(ROOT / "public" / T["file"]), "-vf",
                                   f"crop={(X1 - X0) * dpr}:{(Y1 - Y0) * dpr}:{X0 * dpr}:{Y0 * dpr},scale={w}:{h}:flags=area",
                                   "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
    f = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3).astype(np.int16)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    green = (g > 150) & (g - r > 35) & (g - b > 12) & (r < 200)
    # a bar: a run of green along one row (≥ 6 px here)
    run = np.zeros(len(f), int)
    for y in range(h):
        row = green[:, y, :].astype(np.int8)
        # the longest run in each frame's row
        best = np.zeros(len(f), int); cur = np.zeros(len(f), int)
        for x in range(w):
            cur = (cur + 1) * row[:, x]
            best = np.maximum(best, cur)
        run = np.maximum(run, best)
    on = run >= 6
    fps = 60.0
    spans, i = [], 0
    while i < len(on):
        if on[i]:
            j = i
            while j < len(on) and (on[j] or (j + 12 < len(on) and on[j:j + 12].any())): j += 1
            # (a toast comes in over ~0.25 s before its bar is seen, and leaves over ~0.35 s after the bar has run out)
            if (j - i) / fps > 0.3: spans.append([round(max(0, i / fps - 0.3), 3), round(j / fps + 0.6, 3)])
            i = j
        else:
            i += 1
    T["toasts"] = spans
    print(take, "toasts", spans)
DATA.write_text(json.dumps(data, ensure_ascii=False))
