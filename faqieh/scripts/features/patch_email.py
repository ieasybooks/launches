"""Covers the demo account's email on a take's settings screens with a neutral address (feature film 11, 2026-12-07).

usage: uv run -q --no-project --with numpy --with opencv-python-headless --with pillow python -I \\
         scripts/features/patch_email.py <film> <from s> <to s> <ref s>:<x0>,<y0>,<x1>,<y1> [<ref s>:<box> …]

Each <ref s>:<box> names a settled frame of the take and a box (capture px) around the email as it shows there (the
settings row, the account page's field). On every frame between <from> and <to>, the email is found by template match
(it moves as pages scroll) and painted over: its own background, then «abdullah@example.com» in Inter at the email's
size and colour, right-aligned to where the email ends (an RTL page). Frames where it is not found whole are left as
they are (the film draws pushes and scrolls from settled frames). The take is re-encoded as take2.py encodes, under a new
name, and src/data/<film>-take.json points at it."""
import json, os, pathlib, subprocess, sys, time
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
FONT = pathlib.Path(os.environ.get("INTER_TTF", pathlib.Path.home() / "fonts/Inter-Regular.ttf"))  # Inter's static Regular .ttf (OFL)
TEXT = "abdullah@example.com"
film, t0, t1 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
refs = []
for spec in sys.argv[4:]:
    at, box = spec.split(":")
    refs.append((float(at), [int(v) for v in box.split(",")]))
doc_path = ROOT / "src" / "data" / f"{film}-take.json"
doc = json.loads(doc_path.read_text())
src = ROOT / "public" / doc["file"]
W, H, FPS = 1206, 2622, doc["fps"]


def frame_at(t):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(src), "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
    return np.frombuffer(raw, np.uint8).reshape(H, W, 3)


patches = []
for at, (x0, y0, x1, y1) in refs:
    img = frame_at(at)
    crop = img[y0:y1, x0:x1].astype(int)
    gray = crop.mean(2)
    bg = np.median(np.concatenate([gray[0], gray[-1], gray[:, 0], gray[:, -1]]))
    ink = np.abs(gray - bg) > 40
    ys, xs = np.where(ink)
    ty0, ty1, tx0, tx1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    bg_rgb = np.median(np.concatenate([crop[0], crop[-1]]), axis=0)
    ink_rgb = np.median(crop[ink], axis=0) if ink.sum() > 20 else np.array([30, 30, 30])
    # the darkest ink is the glyph's colour (anti-aliased edges pull the median towards the background)
    dark = crop[ink][np.argsort(crop[ink].mean(1))[: max(10, int(ink.sum() * 0.25))]].mean(0)
    template = cv2.cvtColor(np.ascontiguousarray(img[y0 + ty0 - 2:y0 + ty1 + 2, x0 + tx0 - 2:x0 + tx1 + 2]), cv2.COLOR_RGB2GRAY)
    # the replacement: Inter sized so its «b»/«h» ascender-to-«g» descender height matches the email's ink height
    h_ink = ty1 - ty0
    size = 10
    while True:
        f = ImageFont.truetype(str(FONT), size * 4)
        a, b = f.getbbox("bhdg@")[1], f.getbbox("bhdg@")[3]
        if (b - a) / 4 >= h_ink or size > 200:
            break
        size += 1
    f = ImageFont.truetype(str(FONT), size * 4)
    bb = f.getbbox(TEXT)
    pw, ph = template.shape[1] + 8, template.shape[0] + 8
    big = Image.new("RGB", (pw * 4, ph * 4), tuple(int(v) for v in bg_rgb))
    d = ImageDraw.Draw(big)
    # right edge and ink top as the email's own
    tw = bb[2] - bb[0]
    xr = (pw - 6) * 4
    d.text((xr - tw - bb[0], (6) * 4 - f.getbbox("bhdg@")[1]), TEXT, font=f, fill=tuple(int(v) for v in dark))
    patch = np.asarray(big.resize((pw, ph), Image.LANCZOS))
    patches.append({"template": template, "patch": patch, "off": (-4, -4), "name": f"{at}"})
    print(f"ref {at}: ink {tx0 + x0}-{tx1 + x0} × {ty0 + y0}-{ty1 + y0}, font {size}px, ink colour {dark.round()}, bg {bg_rgb.round()}")

out = ROOT / "public" / doc["file"].replace(".mp4", f"-p{time.strftime('%H%M%S')}.mp4")
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(src), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                        "-c:v", "libx264", "-crf", "8", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)], stdin=subprocess.PIPE)
n, hits = 0, 0
size = W * H * 3
while True:
    buf = dec.stdout.read(size)
    if len(buf) < size:
        break
    t = n / FPS
    if t0 <= t <= t1:
        img = np.frombuffer(buf, np.uint8).reshape(H, W, 3).copy()
        g = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
        for p in patches:
            r = cv2.matchTemplate(g, p["template"], cv2.TM_CCOEFF_NORMED)
            _, score, _, (mx, my) = cv2.minMaxLoc(r)
            if score >= 0.8:
                ph, pw = p["patch"].shape[:2]
                y, x = my + p["off"][1], mx + p["off"][0]
                ys, xs = max(0, y), max(0, x)
                ye, xe = min(H, y + ph), min(W, x + pw)
                img[ys:ye, xs:xe] = p["patch"][ys - y:ye - y, xs - x:xe - x]
                hits += 1
        buf = img.tobytes()
    enc.stdin.write(buf)
    n += 1
enc.stdin.close()
enc.wait()
dec.wait()
doc["file"] = str(out.relative_to(ROOT / "public"))
doc_path.write_text(json.dumps(doc, indent=1))
print(f"{n} frames, {hits} emails covered → {doc['file']}")
