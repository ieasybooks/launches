"""Finds Chrome's own UI in the guide's takes, which the film paints out (run where public/guide/*.mp4 are):
- the link status bubble: light blue (209, 225, 252), 48 px tall (2×), anchored to the screen's bottom-left or
  bottom-right corner, shown while the real pointer rests on a link;
- the full-screen download notice ("Download started. To see it, press and hold Esc"): a dark pill near the top.
For every run of frames that shows one, the patch: its rect (CSS px, padded) and the nearest frame of the same take
without it (the source the film copies that rect from). Written into src/data/guide-takes.json as "patches".

usage: python3 scripts/guide/chrome_ui.py <take> [<take> …]"""
import json, pathlib, subprocess, sys
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / "src/data/guide-takes.json"
data = json.loads(DATA.read_text())
W, H = 2880, 1800
BLUE = np.array([209, 225, 252])


def strips(path, y0, h, x0=0, w=W):
    """Every frame's strip (h × w RGB) of the footage."""
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"crop={w}:{h}:{x0}:{y0}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    n = w * h * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3).astype(np.int16)


def bubble(s):
    """The bubble's extent [x0, x1) in px, or None (s: the bottom 44 px)."""
    row = s[4]  # (the bubble's top padding, 2 px under its edge: no text there)
    near = (np.abs(row - BLUE).max(axis=1) <= 8)
    for side in ("left", "right"):
        edge = near[4:40] if side == "left" else near[-40:-4]
        if edge.mean() < 0.9:
            continue
        # run of blue (with the text's dark pixels inside) from the corner: the bubble ends where 30 px in a row are not blue
        xs = range(0, W) if side == "left" else range(W - 1, -1, -1)
        last, gap = 0, 0
        for x in xs:
            if near[x]:
                last, gap = x, 0
            else:
                gap += 1
                if gap > 30:
                    break
        return (0, last + 1) if side == "left" else (last, W)
    return None


def notice(s):
    """The download notice's extent [x0, x1) in px within the top strip, or None (s: rows 40–260, x 600–2280)."""
    dark = (s.max(axis=2) < 80)
    cols = dark.mean(axis=0)
    rows = dark.mean(axis=1)
    if cols.max() < 0.3 or (cols > 0.3).sum() < 200:
        return None
    xs = np.where(cols > 0.3)[0]
    ys = np.where(rows > 0.2)[0]
    if len(ys) == 0:
        return None
    return (int(xs.min()) + 600, int(xs.max()) + 600 + 1, int(ys.min()) + 40, int(ys.max()) + 40 + 1)


# the notice is looked for only after a download was started (a dark player or dark mode elsewhere is not one)
DOWNLOADS = ("export", "download-go", "clip-download")


def runs(flags):
    out, start = [], None
    for i, f in enumerate(flags + [None]):
        if f is not None and start is None:
            start = i
        elif f is None and start is not None:
            out.append((start, i))
            start = None
    return out


for take in sys.argv[1:]:
    path = ROOT / "public" / data[take]["file"]
    bub = [bubble(s) for s in strips(path, H - 44, 44)]
    windows = [(m["t"], m["t"] + 8.0) for m in data[take]["marks"] if m["name"] in DOWNLOADS]
    note = [notice(s) if any(a <= i / 60 <= b for a, b in windows) else None for i, s in enumerate(strips(path, 40, 220, 600, 1680))]
    n = len(bub)
    patches = []
    for kind, flags in (("bubble", bub), ("notice", note)):
        for a, b in runs(flags):
            ext = [f for f in flags[a:b] if f]
            # (the notice fades in and out lighter than the detector sees: its run grown by 0.25 s each side)
            if kind == "notice":
                a, b = max(0, a - 15), min(n, b + 15)
            if kind == "bubble":
                x0 = min(e[0] for e in ext); x1 = max(e[1] for e in ext)
                rect = [max(0, x0 - 8) / 2, (H - 52) / 2, (min(W, x1 + 8) - max(0, x0 - 8)) / 2, 52 / 2]
            else:
                x0 = min(e[0] for e in ext); x1 = max(e[1] for e in ext); y0 = min(e[2] for e in ext); y1 = max(e[3] for e in ext)
                rect = [(x0 - 16) / 2, (y0 - 16) / 2, (x1 - x0 + 32) / 2, (y1 - y0 + 32) / 2]
            # the clean frame nearest the run: before it if that is close, else after it
            before, after = a - 1, b
            src = before if before >= 0 and (after >= n or (a - before) <= (after - b + 1) or a - before < 90) else after
            if src < 0 or src >= n:
                continue
            patches.append({"kind": kind, "from": round(a / 60, 3), "to": round(b / 60, 3), "rect": [round(v, 1) for v in rect], "src": round(src / 60 + 0.004, 3)})
    data[take]["patches"] = patches
    print(take, n, "frames:", ", ".join(f"{p['kind']} {p['from']}–{p['to']}" for p in patches) or "clean")
DATA.write_text(json.dumps(data, ensure_ascii=False, indent=1))
