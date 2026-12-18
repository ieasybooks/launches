"""A feature film's phone take: the simulator recording (capture/ios/run.sh with FAQIEH_RECORD) made into the film's footage.

usage: uv run -q --with numpy --with pillow python -I scripts/features/take.py <film> <take name>
  e.g. scripts/features/take.py f1 ios-f1-take

- The recording (variable frame rate: the simulator writes a frame only when the screen changes) becomes a steady
  60 fps video, public/features/<film>/take-<time>.mp4 (named in the JSON), from 6 s before the first step (the recorder starts ~3 s late) to 3 s after the last.
- The marks are the test's clock; the recording starts a little after its own start time was written, so the marks
  are shifted by the one constant that puts the most taps right before a large change on screen (`shift`).
- Where the app shows the lesson's page, its comment preview is a real viewer's: on every frame of the take, wherever
  the page is (it slides in and out), the preview is looked for and, where found, the film's
  generated comment put in its place (capture/ios/render_comment.mjs … -<film> made both images).
- src/data/<film>-take.json: each step's time in the footage (the test's marks), when the screen first visibly answers
  each step (`onset`: the first frame after the mark that differs from the one before it), and, for each frame of the lesson's
  page, how far the page is slid from its place (px, capture pixels), so the film can lay the lesson's video over the
  player and keep it with the page."""
import json, pathlib, subprocess, sys, time
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = ROOT / "capture" / "raw"
film, take = sys.argv[1:3]
FPS = 60
W, H = 1206, 2622

start = float((RAW / f"{take}-start.txt").read_text().split()[0])
marks = {}
for line in (RAW / f"{take}-marks.txt").read_text().splitlines():
    name, at = line.rsplit(" ", 1)  # a step can have a space in its name (tab-قوائم التشغيل)
    marks[name] = float(at) - start
first, last = max(0.0, min(marks.values()) - 6.0), max(marks.values()) + 3.0
marks = {k: round(v - first, 3) for k, v in marks.items()}

before = np.asarray(Image.open(RAW / f"ios-comment-before-{film}.png").convert("RGB")).astype(np.int16)
after = np.asarray(Image.open(RAW / f"ios-comment-after-{film}.png").convert("RGB"))
ch, cw = before.shape[:2]
# where the preview sits on the settled page (patch_comments.py found it there in the screenshot)
REST_X, REST_Y = 36, 1469
# The lesson's page is found by its title and speaker (rows 1040-1400 of a settled frame: text across the width), and
# the preview pasted at its fixed place on that page: where the page is, its comment is, even with the page half slid
# in. The anchor is taken from the take itself (its frame `ANCHOR_AT` seconds after the tap that opens the lesson).
A0, A1 = 1040, 1400
ANCHOR_AT = 2.0
anchor = None  # set from the take below, a quarter of the size, grey


def ncc(f, t):
    """Normalised correlation of two same-sized grey images: 1 for the same picture; a blank or different one is low."""
    f = f - f.mean()
    t = t - t.mean()
    n = np.sqrt((f * f).sum() * (t * t).sum())
    return float((f * t).sum() / n) if n > 0 else 0.0


def find(frame):
    """How far the lesson's page is slid on this frame (px), or None where it is not on screen."""
    band = frame[A0:A1:4, ::4, :].mean(axis=2)
    w = band.shape[1]
    best, best_o = -1.0, None
    for o in range(-w + 40, w - 40):
        a, b = max(0, o), min(w, o + w)
        t = anchor[:, a - o:b - o]
        f = band[:, a:b]
        if t.std() < 25 or f.std() < 15:  # nothing but blank page in the overlap: no evidence either way
            continue
        c = ncc(f, t)
        if c > best:
            best, best_o = c, o
    if best_o is None or best < 0.85:
        return None
    # refine at full resolution
    full = frame[A0:A1, :, :].mean(axis=2)
    best2, o2 = -1.0, best_o * 4
    for o in range(best_o * 4 - 5, best_o * 4 + 6):
        a, b = max(0, o), min(W, o + W)
        c = ncc(full[:, a:b], anchor_full[:, a - o:b - o])
        if c > best2:
            best2, o2 = c, o
    return o2 if best2 > 0.9 else None


src = RAW / f"{take}.mp4"
# the anchor frame: the settled lesson page, a couple of seconds after the tap that opens it. The marks are not
# calibrated yet (the recorder starts late by a few seconds), so the first frame around there that shows the preview
# where the screenshot had it is taken.
_found = None
for _dt in (-3.0, -2.0, -4.0, -1.0, -5.0, 0.0, 1.0):
    _at = first + marks["open-hit"] + ANCHOR_AT + _dt
    _raw = subprocess.check_output(["ffmpeg", "-v", "error", "-ss", f"{_at:.3f}", "-i", str(src), "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
    _f = np.frombuffer(_raw, np.uint8).reshape(H, W, 3)
    for _y in range(REST_Y - 6, REST_Y + 7):
        _d = np.abs(_f[_y:_y + ch, REST_X:REST_X + cw, :].astype(np.int16) - before).mean()
        if _d < 8 and (_found is None or _d < _found[0]):
            _found = (_d, _y, _f, _at)
    if _found:
        break
assert _found, "no settled lesson page with its comment preview near the tap that opens it"
_d, REST_Y, _f, _at = _found
anchor_full = _f[A0:A1, :, :].mean(axis=2)
anchor = _f[A0:A1:4, ::4, :].mean(axis=2)
_best = (_d, REST_X, REST_Y)
print(f"anchor at take {_at:.2f} s; preview at ({REST_X}, {REST_Y}), difference {_best[0]:.2f}")
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{first:.3f}", "-i", str(src), "-t", f"{last - first:.3f}", "-vf", f"fps={FPS}",
                        "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
out_dir = ROOT / "public" / "features" / film
out_dir.mkdir(parents=True, exist_ok=True)
# a new name for every run: Remotion caches a video's decoded frames by its path, so a take rewritten in place would
# still show the old one's frames
for old in out_dir.glob("take*.mp4"):
    old.unlink()
out = out_dir / f"take-{time.strftime('%Y%m%d%H%M%S', time.gmtime())}.mp4"
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                        "-c:v", "libx264", "-crf", "8", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)], stdin=subprocess.PIPE)
page = {}
recent = []  # the last two frames the page was found on: (frame, offset)
change = []  # how many pixels of each frame differ from the one before (grey, a sixth of the size): a tap's small highlight counts
prev = None
n = 0
size = W * H * 3
while True:
    buf = dec.stdout.read(size)
    if len(buf) < size:
        break
    t = n / FPS
    small = np.frombuffer(buf, np.uint8).reshape(H, W, 3)[::6, ::6, :].mean(axis=2)
    change.append(0 if prev is None else int((np.abs(small - prev) > 24).sum()))
    prev = small
    # every frame is searched (the marks are not calibrated yet, and a real comment must never get through)
    frame = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
    o = find(frame)
    if o is None and len(recent) == 2 and recent[1][0] == n - 1 and recent[1][1] != recent[0][1]:
        # the page is still sliding off but too little of it shows to find: its last edge (the comment's start, right
        # aligned) carries on at the slide's speed until it is off the screen
        o = recent[1][1] + (recent[1][1] - recent[0][1])
        if not (REST_X + o + cw > 0 and REST_X + o < W):  # the preview off the screen: the page has gone
            o = None
    if o is not None:
        recent = (recent + [(n, o)])[-2:]
        x, y = REST_X + o, REST_Y
        a, b = max(0, x), min(W, x + cw)
        if b > a:
            frame = frame.copy()
            frame[y:y + ch, a:b, :] = after[:, a - x:b - x, :]
            buf = frame.tobytes()
        page[n] = o
    enc.stdin.write(buf)
    n += 1
enc.stdin.close()
enc.wait()
dec.wait()
# calibrate: the shift that puts the most tap marks (each written just before its tap) within 0.45 s before the
# start of a large change on screen
starts = [i / FPS for i in range(1, len(change)) if change[i] > 400 and change[i - 1] <= 400]
TYPING = {"home", "type-question", "typed-question", "submit", "type-name", "typed-name", "type-minimum", "type-name-query", "submit-name-query", "end"}
taps = [v for k, v in marks.items() if k not in TYPING]
best = (-1, 0.0, 0.0)
for d in np.arange(-8.0, 3.0, 0.01):
    lags = [min((s - (m + d) for s in starts if 0 <= s - (m + d) <= 0.45), default=None) for m in taps]
    hits = [x for x in lags if x is not None]
    score = (len(hits), -sum(hits))
    if score > (best[0], -best[2]):
        best = (len(hits), float(d), sum(hits))
shift = round(best[1], 2)
print(f"shift {shift:+.2f} s: {best[0]} of {len(taps)} taps land before a large change")
marks = {k: round(v + shift, 3) for k, v in marks.items()}
onset = {}
for name, at in marks.items():
    i0 = int(round(at * FPS))
    hit = next((i for i in range(i0, min(len(change), i0 + 3 * FPS)) if change[i] > 6), None)
    onset[name] = round((hit if hit is not None else i0) / FPS, 3)
doc = {"file": f"features/{film}/{out.name}", "fps": FPS, "frames": n, "shift": shift, "marks": marks, "onset": onset, "page": page, "change": change}
(ROOT / "src" / "data" / f"{film}-take.json").write_text(json.dumps(doc, indent=1))
print(f"{out}: {n} frames ({n / FPS:.1f} s); lesson page found on {len(page)} frames, slid {min(page.values(), default=0)}…{max(page.values(), default=0)} px")
