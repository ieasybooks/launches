"""A take's frame-to-frame change measured without the app's player (2026-12-06): where a lesson's video plays in the
take, the screen never comes to rest by the whole frame's change, so the film's edit could not find a settled frame.

usage: uv run -q --with numpy python -I scripts/features/mask_change.py <film> <y0> <y1>
  rewrites src/data/<film>-take.json's `change` (take2.py's own measure: every 6th pixel, its mean of R, G and B, counted
  where it moved by more than 24 levels) with the rows [y0, y1) (capture px, the player) left out; the whole frame's is
  kept as `change_all`."""
import json, pathlib, subprocess, sys
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
film, y0, y1 = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
p = ROOT / "src" / "data" / f"{film}-take.json"
doc = json.loads(p.read_text())
W, H = (int(v) for v in __import__('os').environ.get("TAKE_SIZE", "1206x2622").split("x"))  # an Android take: TAKE_SIZE=1080x2400
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(ROOT / "public" / doc["file"]), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
rows = np.arange(0, H, 6)
keep = (rows < y0) | (rows >= y1)
out, prev = [], None
size = W * H * 3
while True:
    buf = dec.stdout.read(size)
    if len(buf) < size:
        break
    small = np.frombuffer(buf, np.uint8).reshape(H, W, 3)[::6, ::6, :].mean(axis=2)
    out.append(0 if prev is None else int((np.abs(small - prev)[keep] > 24).sum()))
    prev = small
dec.wait()
doc.setdefault("change_all", doc["change"])
assert len(out) == len(doc["change_all"]), (len(out), len(doc["change_all"]))
doc["change"] = out
p.write_text(json.dumps(doc))
print(film, len(out), "frames; the player's rows", y0, y1, "left out")
