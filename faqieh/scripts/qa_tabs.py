"""Find per-tab jitter: content that differs between render tabs, so it wobbles with the tabs' 5-frame rhythm.

    uv run -q --with numpy python -I scripts/qa_tabs.py <mp4> [t0 t1]

A frame and the one 5 frames later come from the same tab; a frame and the next usually don't. Where a block changes
more from frame to frame than across 5 frames, over a stretch, something there is drawn differently per tab.
"""
import subprocess
import sys
from collections import deque

import numpy as np

src = sys.argv[1]
t0 = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0
t1 = float(sys.argv[3]) if len(sys.argv) > 3 else None
B, FPS, WIN = 60, 60, 30
# the film's own size (16:9, 9:16 or 4:5); blocks cover whole multiples of B (1350 leaves its last 30 rows out)
W, H = map(int, subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                                         "-of", "csv=p=0", src], text=True).strip().split(","))
cmd = ["ffmpeg", "-v", "error", "-ss", str(t0), "-i", src]
if t1 is not None:
    cmd += ["-t", str(t1 - t0)]
cmd += ["-vf", "format=gray", "-f", "rawvideo", "-"]
p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
size = W * H
ring = deque(maxlen=6)
d1s, d5s = deque(maxlen=WIN), deque(maxlen=WIN)
i = 0
hits = []


def blocks(d):
    return d[: H // B * B, : W // B * B].reshape(H // B, B, W // B, B).mean(axis=(1, 3))


while True:
    buf = p.stdout.read(size)
    if len(buf) < size:
        break
    f = np.frombuffer(buf, np.uint8).astype(np.int16)
    ring.append(f.reshape(H, W))
    i += 1
    if len(ring) < 6:
        continue
    a = ring[0]
    d1s.append(blocks(np.abs(ring[1] - a)))
    d5s.append(blocks(np.abs(ring[5] - a)))
    if len(d1s) == WIN:
        m1, m5 = np.mean(d1s, axis=0), np.mean(d5s, axis=0)
        flag = (m1 > 0.6) & (m1 > 1.8 * m5)
        if flag.any():
            yx = np.argwhere(flag)
            k = np.argmax(np.where(flag, m1, 0))
            by, bx = divmod(k, W // B)
            t = t0 + (i - 6 - WIN / 2) / FPS
            hits.append((t, len(yx), bx * B, by * B, m1[by, bx], m5[by, bx]))
p.wait()
# merge consecutive hits into stretches
last = None
for t, n, x, y, m1, m5 in hits:
    if last is None or t - last[1] > 0.1:
        if last:
            print(f"{last[0]:7.2f}-{last[1]:7.2f}s  blocks<={last[2]:3d}  worst at x={last[3]} y={last[4]}  frame-to-frame {last[5]:.2f} vs 5-apart {last[6]:.2f}")
        last = [t, t, n, x, y, m1, m5]
    else:
        last[1] = t
        if n > last[2]:
            last[2:] = [n, x, y, m1, m5]
if last:
    print(f"{last[0]:7.2f}-{last[1]:7.2f}s  blocks<={last[2]:3d}  worst at x={last[3]} y={last[4]}  frame-to-frame {last[5]:.2f} vs 5-apart {last[6]:.2f}")
print(f"scanned {i} frames")
