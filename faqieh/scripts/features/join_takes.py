"""Joins a second take of a feature film onto its first (2026-12-06): the film's footage is the first take followed by the
second, one clock for the edit.

usage: uv run -q --with numpy python -I scripts/features/join_takes.py <film> <second film> <step,step…>
  e.g. scripts/features/join_takes.py f1 f1tabs "tab-قوائم التشغيل,tab-المتحدثون,tab-القنوات,end"

- The first take is kept as it was made (capture/takes/<film>-a.json and its .mp4, saved there on the first join; the
  join is always made from them, so it can be run again after the second take is redone).
- The second take (src/data/<second>-take.json, made by take2.py) comes after the first; its steps are moved onto the
  joined clock. The steps named in the list replace the first take's; any other step of the second keeps its name but
  gets a "b:" prefix (its own «المواد» tap, before its swipe) unless the first take has no step of that name.
- A swipe ("<name>" with "<name>-to" and "<name>-done", LaunchCaptureUITests.dragPoint) gets `track[name]`: from 0.3 s
  before its mark to 1 s after its end, how far (capture px) the row it pressed on has moved on each frame since the first
  (`t0`, one value per frame), so the film can keep the fingertip on what it dragged.
- The joined footage is the two encodes put one after the other (the same encoder settings: no new encode)."""
import json, pathlib, shutil, subprocess, sys, tempfile, time
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
film, second, names = sys.argv[1], sys.argv[2], [n for n in sys.argv[3].split(",") if n]
W, H = 1206, 2622
keep = ROOT / "capture" / "takes"
keep.mkdir(parents=True, exist_ok=True)
a_json = keep / f"{film}-a.json"
if not a_json.exists():
    doc = json.loads((ROOT / "src" / "data" / f"{film}-take.json").read_text())
    src = ROOT / "public" / doc["file"]
    shutil.move(src, keep / src.name)
    doc["file"] = src.name
    a_json.write_text(json.dumps(doc, indent=1))
A = json.loads(a_json.read_text())
B = json.loads((ROOT / "src" / "data" / f"{second}-take.json").read_text())
a_mp4, b_mp4 = keep / A["file"], ROOT / "public" / B["file"]
off = A["frames"] / A["fps"]
assert A["fps"] == B["fps"]

def rename(k: str) -> str:
    return k if k in names or k not in A["marks"] else f"b:{k}"

marks, onset, box = dict(A["marks"]), dict(A["onset"]), dict(A["box"])
for k in names:
    marks.pop(k, None), onset.pop(k, None), box.pop(k, None)
for k, v in B["marks"].items():
    marks[rename(k)] = round(v + off, 3)
    onset[rename(k)] = round(B["onset"][k] + off, 3)
    if k in B["box"]:
        box[rename(k)] = B["box"][k]

# the swipes: the pressed row's movement, frame by frame
track = {}
for k in B["marks"]:
    if f"{k}-to" not in B["marks"] or f"{k}-done" not in B["marks"]:
        continue
    t0, t1 = B["marks"][k] - 0.3, B["marks"][f"{k}-done"] + 1.0
    x, y, w, h = B["box"][k]
    y0, y1 = int(y + h / 2 - 50), int(y + h / 2 + 50)  # a band of the row through the finger's point
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t0:.3f}", "-i", str(b_mp4), "-t", f"{t1 - t0:.3f}", "-vf", f"crop={W}:{y1 - y0}:0:{y0},format=gray",
                          "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    n = len(raw) // (W * (y1 - y0))
    rows = np.frombuffer(raw[: n * W * (y1 - y0)], np.uint8).reshape(n, y1 - y0, W).astype(np.float32)
    prof = rows.mean(axis=1)
    dx, at = [0.0], 0.0
    for i in range(1, n):
        # the shift that best lays this frame's profile on the one before (whole px, then refined to a tenth)
        prev, cur = prof[i - 1], prof[i]
        def err(s: float) -> float:
            xs = np.arange(W, dtype=np.float32)
            src = xs - s
            ok = (src >= 0) & (src <= W - 1)
            return float(np.abs(np.interp(src[ok], xs, prev) - cur[ok]).mean())
        best = min(range(-90, 91), key=lambda s: err(s))
        fine = min(np.arange(best - 1, best + 1.01, 0.1), key=err)
        step_ = float(fine) if err(fine) < err(0) - 0.05 else 0.0
        at += step_
        dx.append(round(at, 1))
    # from this take's start (seeked from t0: the decoded frames start at the frame nearest t0)
    track[k] = {"t0": round(round(t0 * B["fps"]) / B["fps"] + off, 4), "dx": dx}
    moving = [i for i in range(1, n) if dx[i] != dx[i - 1]]
    print(f"{k}: moved {dx[-1]:+.1f} px, frames {moving[0] if moving else '-'}..{moving[-1] if moving else '-'} of {n} "
          f"({(moving[-1] - moving[0] + 1) / B['fps'] if moving else 0:.2f} s)")

# the footage: the two encodes one after the other
out_dir = ROOT / "public" / "features" / film
for old in out_dir.glob("take*.mp4"):
    old.unlink()
out = out_dir / f"take-{time.strftime('%Y%m%d%H%M%S', time.gmtime())}.mp4"
with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as lst:
    lst.write(f"file '{a_mp4}'\nfile '{b_mp4}'\n")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst.name, "-c", "copy", "-movflags", "+faststart", str(out)], check=True)
got = int(subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", str(out)],
                         capture_output=True, text=True, check=True).stdout.strip())
assert got == A["frames"] + B["frames"], (got, A["frames"], B["frames"])
doc = {
    "file": f"features/{film}/{out.name}", "fps": A["fps"], "frames": A["frames"] + B["frames"], "shift": A["shift"], "joined": {"at": round(off, 4), "second": B["file"], "shift": B["shift"]},
    "marks": marks, "onset": onset, "box": box, "keys": A["keys"], "change": A["change"] + B["change"], "track": track,
}
(ROOT / "src" / "data" / f"{film}-take.json").write_text(json.dumps(doc, indent=1))
print(f"{out}: {doc['frames']} frames; the second take from {off:.3f} s")
for k, v in B["marks"].items():
    print(f"  {rename(k):24s} {v + off:8.2f}  {B['box'].get(k, '')}")
