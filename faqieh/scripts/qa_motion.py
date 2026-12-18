"""Find bad frames, jumps, halting motion and render-tab stutter in a rendered film, at every frame.

usage: qa_motion.py <video> [--from s] [--to s] [--ignore s1-s2,...]

Decodes the film small (a tenth of its size, grey) and measures each frame's change from the one before. Reports:
- JUMP: a change well above the motion around it (a pop, a skipped state, a camera jerk);
- FLICKER: a frame unlike both neighbours while they agree (a frame rendered wrong);
- STUTTER: a regular every-Nth-frame difference over a second or more (parallel render tabs disagreeing);
- HALT: sustained motion that stops dead within a few frames (a camera braking hard);
- BLANK: a near-uniform frame where the film around it is not.
`--ignore` skips intended moments (e.g. the hard stop to black)."""
import subprocess, sys
import numpy as np

path = sys.argv[1]
args = sys.argv[2:]
opt = lambda k: args[args.index(k) + 1] if k in args else None
t0 = float(opt("--from") or 0)
t1 = float(opt("--to")) if opt("--to") else None
ignore = [tuple(map(float, r.split("-"))) for r in (opt("--ignore") or "").split(",") if r]
FPS = 60
W, H = (int(v) // 10 for v in subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                                                       "-of", "csv=p=0", path], text=True).strip().split(","))
cmd = ["ffmpeg", "-v", "error", "-ss", str(t0), "-i", path] + (["-t", str(t1 - t0)] if t1 else [])
cmd += ["-vf", f"scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"]
frames = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.uint8).reshape(-1, H, W).astype(np.float32)
n = len(frames)
d = np.zeros(n)
d[1:] = np.abs(frames[1:] - frames[:-1]).mean(axis=(1, 2))
std = frames.std(axis=(1, 2))
smooth = np.convolve(d, np.ones(9) / 9, mode="same")
found = []
ignored = lambda t: any(a <= t <= b for a, b in ignore)
add = lambda i, kind, info: None if ignored(t0 + i / FPS) else found.append((t0 + i / FPS, kind, info))
for i in range(3, n - 3):
    local = np.median(np.concatenate([d[max(1, i - 10):i - 1], d[i + 2:i + 11]]))
    if d[i] > max(2.5 * local, local + 0.9) and d[i] > 0.7:
        add(i, "JUMP", f"change {d[i]:.2f} vs local {local:.2f}")
    around = np.abs(frames[i + 1] - frames[i - 1]).mean()
    if d[i] > 0.6 and d[i + 1] > 0.6 and around < 0.35 * min(d[i], d[i + 1]):
        add(i, "FLICKER", f"in {d[i]:.2f}, out {d[i + 1]:.2f}, neighbours {around:.2f}")
    if std[i] < 2.0 and np.median(std[max(0, i - 30):i + 30]) > 8:
        add(i, "BLANK", f"std {std[i]:.2f}")
for i in range(20, n - 20, 3):
    before, after = smooth[i - 12:i - 3].mean(), smooth[i + 3:i + 12].mean()
    if before > 1.0 and after < 0.25 * before:
        add(i, "HALT", f"motion {before:.2f} -> {after:.2f}")
# stutter: in 1 s windows, a strong periodic component of the frame differences once the motion's own slow
# changes are removed (high-pass), at lags 2..6, and big enough to see
hp = d - np.convolve(d, np.ones(9) / 9, mode="same")
for i in range(0, n - FPS, FPS // 2):
    w = hp[i + 5:i + FPS - 5]
    if w.std() < 0.12:
        continue
    for lag in range(2, 7):
        r = np.corrcoef(w[:-lag], w[lag:])[0, 1]
        if r > 0.6:
            add(i + FPS // 2, "STUTTER", f"period {lag} frames, r={r:.2f}, size {w.std():.2f}")
            break
# collapse repeats of the same kind within 0.3 s
found.sort()
out = []
for f in found:
    if out and f[1] == out[-1][1] and f[0] - out[-1][0] < 0.3:
        continue
    out.append(f)
print(f"{n} frames ({n / FPS:.2f}s), mean change {d[1:].mean():.2f}")
for t, kind, info in out:
    print(f"{t:7.3f}s  {kind:8s} {info}")
print(f"{len(out)} findings")
