"""Assemble a screenshot-loop take: order by capture time, drop byte-identical repeats, write a CFR video.
usage: assemble.py <take-dir> <out.mp4> [--fps 60] [--scale 1440] [--lag 0.03]"""
import argparse, hashlib, json, subprocess, sys
from pathlib import Path
ap = argparse.ArgumentParser()
ap.add_argument("dir"); ap.add_argument("out")
ap.add_argument("--fps", type=int, default=60); ap.add_argument("--scale", type=int, default=0)
ap.add_argument("--lag", type=float, default=0.03, help="seconds between a frame's content and its capture end")
ap.add_argument("--crf", type=int, default=14)
a = ap.parse_args()
d = Path(a.dir)
rows = sorted((json.loads(l) for l in open(d / "index.jsonl") if '"f"' in l), key=lambda r: r["t1"])
uniq, last = [], None
for r in rows:
    h = hashlib.md5((d / r["f"]).read_bytes()).hexdigest()
    if h != last: uniq.append(r); last = h
t0 = uniq[0]["t1"] - a.lag
times = [r["t1"] - a.lag - t0 for r in uniq]
lst = d / "concat.txt"
with open(lst, "w") as f:
    for i, r in enumerate(uniq):
        dur = (times[i + 1] - times[i]) if i + 1 < len(uniq) else 0.5
        f.write(f"file '{(d / r['f']).resolve()}'\nduration {max(dur, 0.001):.4f}\n")
    f.write(f"file '{(d / uniq[-1]['f']).resolve()}'\n")
json.dump({"t0": t0, "frames": [{"f": r["f"], "t": tm} for r, tm in zip(uniq, times)]}, open(d / "timeline.json", "w"))
vf = f"fps={a.fps}" + (f",scale={a.scale}:-2:flags=lanczos" if a.scale else "")
cmd = ["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-vf", vf, "-c:v", "libx264", "-preset", "medium", "-crf", str(a.crf), "-pix_fmt", "yuv420p", a.out]
subprocess.run(cmd, check=True)
print(f"{len(rows)} captured, {len(uniq)} distinct, {times[-1]:.2f}s, t0(mac)={t0:.3f} -> {a.out}")
