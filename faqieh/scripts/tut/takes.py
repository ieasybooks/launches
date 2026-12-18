"""The tutorial's takes into footage (run where the raw takes are, main-pc):
capture/raw/tut-<take>.mkv (lossless, 3072 × 1728, 60 fps) from 1 s before its "open" mark to 0.6 s after its "end" →
public/tut/<take>.mp4 (CRF 14), and its marks → src/data/tut-takes.json: every time in take seconds; marks with the box
of what they are about (page CSS px) and where the pointer went; the pointer's whole path (screen CSS px); the lesson's
clock; the typed letters; for every video started, the first frame its picture shows (`shown`); and the stretches where
nothing on the screen changes (`still`: the film may shorten those that no voice or pointer fills).

usage: uv run --with numpy python scripts/tut/takes.py <take> [<take> …]      (e.g. visit-ar; updates the json)"""
import json, pathlib, subprocess, sys
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "public/tut"
OUT.mkdir(parents=True, exist_ok=True)
DATA = ROOT / "src/data/tut-takes.json"
data = json.loads(DATA.read_text()) if DATA.exists() else {}
SW, SH = 192, 108  # the small grey copy the screen's changes are measured on


def small_frames(path):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"scale={SW}:{SH}:flags=area,format=gray", "-f", "rawvideo", "-"])
    return np.frombuffer(raw, np.uint8).reshape(-1, SH, SW).astype(np.int16)


for take in sys.argv[1:]:
    raw = ROOT / f"capture/raw/tut-{take}.mkv"
    start = float((ROOT / f"capture/raw/tut-{take}-start.txt").read_text().split()[0])
    m = json.loads((ROOT / f"capture/raw/tut-{take}-marks.json").read_text())
    names = [x["name"] for x in m["marks"]]
    t_open = next(x["t"] for x in m["marks"] if x["name"] == "open")
    t_end = next((x["t"] for x in m["marks"] if x["name"] == "end"), m["marks"][-1]["t"])
    t0 = max(0.0, t_open - start - 1.0)
    dur = t_end - start + 0.6 - t0
    out = OUT / f"{take}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t0:.3f}", "-i", str(raw), "-t", f"{dur:.3f}", "-an", "-c:v", "libx264", "-crf", "14", "-preset", "fast",
                    "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-r", "60", "-movflags", "+faststart", str(out)], check=True)
    duration = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)]).decode())
    rel = lambda t: round(t - start - t0, 3)
    marks, keys = [], []
    for x in m["marks"]:
        t = rel(x["t"])
        if t < 0:
            continue
        if "-k" in x["name"] and x["name"].rsplit("-k", 1)[1].isdigit():
            keys.append(t)
            continue
        e = {"name": x["name"], "t": t}
        b = x.get("box")
        if b:
            e["box"] = [round(b["x"], 1), round(b["y"], 1), round(b["w"], 1), round(b["h"], 1)]
        for k in ("x", "y", "dy", "lessonTime", "sec", "click", "ui"):
            if x.get(k) is not None:
                e[k] = round(x[k], 2) if isinstance(x[k], float) else x[k]
        marks.append(e)
    trail = [[rel(t), x, y] for t, x, y in m.get("trail", []) if rel(t) >= -0.5]
    clock = [[rel(c[0]), *c[1:]] for c in m.get("clock", []) if rel(c[0]) >= -0.5]

    # the screen's changes, frame to frame (the film's pointer is drawn: the recording has none)
    f = small_frames(out)
    diff = np.r_[0, np.abs(np.diff(f, axis=0)).mean(axis=(1, 2))]
    fps = 60.0
    moving = diff > 0.08
    still, i = [], 0
    while i < len(moving):
        if not moving[i]:
            j = i
            while j < len(moving) and not moving[j]: j += 1
            if (j - i) / fps >= 0.8: still.append([round(i / fps, 3), round(j / fps, 3)])
            i = j
        else:
            i += 1

    # the frames where most of the screen changes at once after a calm one (a page replaced, a dialog, the theme): the
    # film dissolves them in
    big = np.r_[0, (np.abs(np.diff(f, axis=0)) > 16).mean(axis=(1, 2))]
    jumps = [round(i / fps, 3) for i in range(2, len(big)) if big[i] > 0.22 and big[i - 1] < 0.03 and big[i - 2] < 0.03]

    # where a take joins the next (the click on a link, "seam-out"/"seam-in"): the first frame where the page is replaced,
    # more than a third of the screen changed since the click
    seams = {}
    # (a join added after a take was filmed: the account take's own click on «المتحدثون» joins the people take, 12-13)
    alias = {"account-ar": {"speakers": "seam-out"}, "account-en": {"speakers": "seam-out"}}.get(take, {})
    for x in marks:
        name = alias.get(x["name"], x["name"])
        if name not in ("seam-out", "seam-in") or name in seams:
            continue
        x = dict(x, name=name)
        a = int(round(x["t"] * fps))
        if a >= len(f):
            continue
        for i in range(a + 1, min(len(f), a + 600)):
            if (np.abs(f[i] - f[a]) > 16).mean() > 0.35:
                seams[x["name"]] = round(i / fps, 3)
                # and the first frame of the new page drawn in full (its fade-in over, its pictures loaded: the screen
                # still for half a second from there)
                for j in range(i + 1, min(len(f) - 30, i + 400)):
                    if np.abs(f[j + 30] - f[j]).mean() < 0.12 and diff[j + 1:j + 31].max() < 0.15:
                        seams[x["name"] + "-settled"] = round(j / fps, 3)
                        break
                break
    # each video started: the first frame its picture shows (YouTube is black while it loads), in the player's box
    shown = {}
    dpr = m.get("dpr", 2)
    origin = m.get("origin", {"x": 0, "y": 0})
    for k, x in enumerate(marks):
        if not x["name"].endswith("-running"):
            continue
        base = x["name"][: -len("-running")]
        clicks = [c for c in marks[:k] if c["name"] in (base, f"{base}-again") and c.get("box")]
        if not clicks:
            continue
        c = clicks[-1]
        bx, by, bw, bh = c["box"]
        sx = lambda v: int((v + origin["x"]) / m["screen"][0] * SW)
        sy = lambda v: int((v + origin["y"]) / m["screen"][1] * SH)
        x0, x1, y0, y1 = sx(bx + bw * 0.15), sx(bx + bw * 0.85), sy(by + bh * 0.2), sy(by + bh * 0.8)
        a, b = int(c["t"] * fps), int(x["t"] * fps) + 1
        region = f[a:b, y0:y1, x0:x1].mean(axis=(1, 2))
        dark = np.where(region < 30)[0]
        if len(dark):
            after = np.where(region[dark[0]:] >= 30)[0]
            if len(after):
                shown[base] = round((a + dark[0] + after[0]) / fps, 3)
    # Chrome's "download started" icon: in the Arabic UI it flies to the right edge, away from the download button (a
    # Chrome bug, owner 12-13). It is Material blue, a colour the page never shows at its right edge: the frames where it
    # is seen there are painted from the frame before it came (the strip under it is still then)
    patches = []
    if m.get("lang", "ar") == "ar":
        k4 = dpr * 2  # the strip measured at a quarter of the recording's size
        X0, Y0 = m["screen"][0] - 300, origin["y"]
        for x in marks:
            if x["name"] not in ("export", "download-go", "clip-download"):
                continue
            a = x["t"]
            raw_s = subprocess.check_output(["ffmpeg", "-v", "error", "-ss", f"{a:.3f}", "-i", str(out), "-t", "5", "-vf",
                                             f"crop={300 * dpr}:{(m['screen'][1] - Y0) * dpr}:{X0 * dpr}:{Y0 * dpr},scale=iw/{k4}:ih/{k4}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
            hh, ww = int((m["screen"][1] - Y0) * dpr / k4), int(300 * dpr / k4)
            fr = np.frombuffer(raw_s, np.uint8).reshape(-1, hh, ww, 3).astype(np.int16)
            r_, g_, b_ = fr[..., 0], fr[..., 1], fr[..., 2]
            blue = (b_ > 150) & (b_ - r_ > 80) & (b_ - g_ > 40)
            n = blue.sum(axis=(1, 2))
            hit = np.where(n >= 4)[0]
            if not len(hit):
                continue
            ys, xs = np.nonzero(blue[hit].any(axis=0))
            pad = 36
            rx0 = max(0, X0 + xs.min() * k4 / dpr - pad); ry0 = max(0, Y0 + ys.min() * k4 / dpr - pad)
            rx1 = min(m["screen"][0], X0 + (xs.max() + 1) * k4 / dpr + pad); ry1 = min(m["screen"][1], Y0 + (ys.max() + 1) * k4 / dpr + pad)
            f_from, f_to = a + (hit[0] - 1) / fps, a + (hit[-1] + 2) / fps
            patches.append({"from": round(f_from, 3), "to": round(f_to, 3), "rect": [round(rx0, 1), round(ry0, 1), round(rx1 - rx0, 1), round(ry1 - ry0, 1)], "src": round(f_from - 1 / fps, 3)})
    data[take] = {"file": f"tut/{take}.mp4", "duration": round(duration, 3), "dpr": dpr, "screen": m["screen"], "origin": origin,
                  "marks": marks, "keys": keys, "trail": trail[::2], "clock": clock, "shown": shown, "still": still, "jumps": jumps, "patches": patches, "seams": seams}
    print(take, "patches", patches, "seams", seams)
    print(take, round(duration, 1), "s,", len(marks), "marks,", len(keys), "keys,", len(trail), "trail points,", len(clock), "clock,", "shown", shown, ",", len(still), "still runs,", len(jumps), "page changes")
DATA.write_text(json.dumps(data, ensure_ascii=False))
