"""A feature film's phone take on the new UI (2026-12-06): the simulator recording made into the film's footage.

usage: uv run -q --with numpy python -I scripts/features/take2.py <film> <take name>
  e.g. scripts/features/take2.py f1 ios-f1n-take

- The recording (variable frame rate: the simulator writes a frame only when the screen changes) becomes a steady
  60 fps video, public/features/<film>/take-<time>.mp4 (a new name each run: Remotion caches decoded frames by path),
  from 6 s before the first step (the recorder starts ~3 s late) to 3 s after the last.
- The marks file (LaunchCaptureUITests.markAt: "<name>\\t<epoch>[\\t<x y w h> points]") is the test's clock. The
  recording starts a little after its own start time was written, so the marks are shifted by the one constant that
  puts the most taps right before a large change on screen (`shift`).
- src/data/<film>-take.json: each step's time in the footage (`marks`), when the screen first visibly answers it
  (`onset`: the first frame after the mark that differs from the one before), where it happened (`box`, capture px),
  and how much each frame differs from the one before (`change`, for finding when the screen settles).
- Typing is written a letter at a time ("<group>-k<i>", LaunchCaptureUITests.typeSlowly/eraseSlowly): `keys[group]` is
  the time each letter lands in the field (the first frame its text or caret changes), so the film can
  show the letters at a person's pace with a key sound on each.
- The iOS app shows no comments (faqieh-web-app #551), so nothing is patched."""
import json, os, pathlib, re, subprocess, sys, time
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = ROOT / "capture" / "raw"
film, take = sys.argv[1:3]
FPS = 60
# the iPhone's screen by default; an Android take (capture/android capture.py, boxes already in screen px) passes
# TAKE_SIZE=1080x2400 TAKE_SCALE=1
W, H = (int(v) for v in os.environ.get("TAKE_SIZE", "1206x2622").split("x"))
SCALE = float(os.environ.get("TAKE_SCALE", "3"))  # capture px per point

start = float((RAW / f"{take}-start.txt").read_text().split()[0])
marks, box = {}, {}
for line in (RAW / f"{take}-marks.txt").read_text().splitlines():
    parts = line.split("\t")
    marks[parts[0]] = float(parts[1]) - start
    if len(parts) > 2:
        x, y, w, h = (float(v) * SCALE for v in parts[2].split())
        box[parts[0]] = [round(x, 1), round(y, 1), round(w, 1), round(h, 1)]
first, last = max(0.0, min(marks.values()) - 6.0), max(marks.values()) + 3.0
# the typing groups and the field each one types into (the group's own mark's box, capture px)
KEY = re.compile(r"^(.*)-k(\d+)$")
groups = sorted({KEY.match(k).group(1) for k in marks if KEY.match(k)})
region = {g: [int(v) for v in box[g]] for g in groups if g in box}
marks = {k: round(v - first, 3) for k, v in marks.items()}

src = RAW / f"{take}.mp4"
# decoded from the recording's start, not seeked into: the recording only writes a frame when the screen changes, and a
# seek drops the last frame before the seek point, so a still screen there (the home page before the first tap) was
# lost and the footage began at the next change (it also moved the whole take by the gap, which the calibration then
# had to absorb)
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(src), "-vf", f"fps={FPS}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
out_dir = ROOT / "public" / "features" / film
out_dir.mkdir(parents=True, exist_ok=True)
for old in out_dir.glob("take*.mp4"):
    old.unlink()
out = out_dir / f"take-{time.strftime('%Y%m%d%H%M%S', time.gmtime())}.mp4"
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                        "-c:v", "libx264", "-crf", "8", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)], stdin=subprocess.PIPE)
change = []
prev = None
rchange = {g: [] for g in region}  # per frame, in each typing field: (ink pixels changed, ink gained, the caret's x or None)
rprev = {}
n = 0
size = W * H * 3
skip, keep = int(round(first * FPS)), int(round((last - first) * FPS))
while True:
    buf = dec.stdout.read(size)
    if len(buf) < size:
        break
    if skip > 0:
        skip -= 1
        continue
    if n >= keep:
        continue
    img = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
    small = img[::6, ::6, :].mean(axis=2)
    change.append(0 if prev is None else int((np.abs(small - prev) > 24).sum()))
    prev = small
    for g, (x, y, w, h) in region.items():
        # a key shows in the field as its text's ink changing (dark, unsaturated pixels: not the teal caret, which blinks,
        # nor the gray placeholder) or the caret moving (a space; a letter whose neighbours reshape as it joins them can
        # leave the ink almost as it was)
        cut = img[y + 6 : y + h - 6, x + 4 : x + w - 4, :].astype(np.int16)
        ink = (cut.max(axis=2) < 110) & ((cut.max(axis=2) - cut.min(axis=2)) < 40)
        inner = cut[8:-8, 10:-10]
        teal = ((inner[:, :, 1] - inner[:, :, 0]) > 45) & ((inner[:, :, 2] - inner[:, :, 0]) > 35)
        cols = np.nonzero(teal.sum(axis=0) >= 12)[0]
        cx = float(cols.mean()) if len(cols) and cols.max() - cols.min() < 12 else None
        diff = 0 if g not in rprev else int((ink ^ rprev[g]).sum())
        net = 0 if g not in rprev else int(ink.sum()) - int(rprev[g].sum())
        rprev[g] = ink
        rchange[g].append((diff, net, cx))
    enc.stdin.write(buf)
    n += 1
enc.stdin.close()
enc.wait()
dec.wait()
# calibrate: the shift that puts the most tap marks (each written just before its tap) within 0.45 s before the start of
# a large change on screen
starts = [i / FPS for i in range(1, len(change)) if change[i] > 400 and change[i - 1] <= 400]
NOT_TAPS = ("type", "typed", "erase", "end", "duration", "date")
taps = [v for k, v in marks.items() if k in box and not k.startswith(NOT_TAPS)]
best = (-1, 0.0, 0.0)
# (TAKE_SHIFT_MIN: a take whose recorder started late; f8 2026-12-08 needed -15 once, and -15 picked a wrong shift on
# the next take, so the default stays -8)
for d in np.arange(float(os.environ.get("TAKE_SHIFT_MIN", "-8")), 3.0, 0.01):
    lags = [min((s - (m + d) for s in starts if 0 <= s - (m + d) <= 0.45), default=None) for m in taps]
    hits = [x for x in lags if x is not None]
    score = (len(hits), -sum(hits))
    if score > (best[0], -best[2]):
        best = (len(hits), float(d), sum(hits))
shift = round(best[1], 2) if taps else 0.0  # no taps to calibrate by (an Android take's recorder starts at once)
print(f"shift {shift:+.2f} s: {best[0]} of {len(taps)} taps land before a large change")
marks = {k: round(v + shift, 3) for k, v in marks.items()}
onset = {}
for name, at in marks.items():
    i0 = int(round(at * FPS))
    hit = next((i for i in range(i0, min(len(change), i0 + 3 * FPS)) if change[i] > 6), None)
    onset[name] = round((hit if hit is not None else i0) / FPS, 3)
# each letter: the first frame its field's text or caret has changed, from just before its mark on, each letter after the
# one before
keys = {}
for g in region:
    ks = sorted((int(KEY.match(k).group(2)), v) for k, v in marks.items() if KEY.match(k) and KEY.match(k).group(1) == g)
    rc = rchange[g]
    starts_g, seen, was = [], None, False
    for i, (diff, net, cx) in enumerate(rc):
        # (the text is sometimes redrawn in place as a key is taken: ink changes, none added or removed, the caret still)
        moved = cx is not None and seen is not None and abs(cx - seen) > 3
        now = moved or (diff > 25 and abs(net) > 40)
        if now and not was:
            starts_g.append(i)
        was = now
        if cx is not None:
            seen = cx
    got, after = [], -1
    for i, m in ks:
        hit = next((f for f in starts_g if f > after and f >= (m - 0.12) * FPS), None)
        if hit is None:
            print(f"  {g}-k{i}: no change found after {m:.2f} s")
            hit = after + 1 if after >= 0 else int(round(m * FPS))
        got.append(round(hit / FPS, 3))
        after = hit
    keys[g] = got
    lags = [round(t - m, 2) for t, (_, m) in zip(got, ks)]
    print(f"{g}: {len(got)} letters, lag after mark {min(lags):+.2f}..{max(lags):+.2f} s, spacing {np.diff(got).min() if len(got) > 1 else 0:.3f}..{np.diff(got).max() if len(got) > 1 else 0:.3f} s")
doc = {"file": f"features/{film}/{out.name}", "fps": FPS, "frames": n, "shift": shift, "marks": marks, "onset": onset, "box": box, "keys": keys, "change": change}
(ROOT / "src" / "data" / f"{film}-take.json").write_text(json.dumps(doc, indent=1))
print(f"{out}: {n} frames ({n / FPS:.1f} s)")
for k in marks:
    if KEY.match(k):
        continue
    print(f"  {k:22s} mark {marks[k]:7.2f}  onset {onset[k]:7.2f}  {box.get(k, '')}")
