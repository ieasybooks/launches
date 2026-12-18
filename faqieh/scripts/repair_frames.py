"""Repair the frames a parallel render got wrong.

usage: repair_frames.py <render.mp4> <composition> <out.mp4>

Now and then a render tab captured a frame before a layer was drawn (a playing lesson's video, part of a large photo)
and the page under it showed through for that one frame. scripts/chrome-steady.sh prevents it; this is the check that
it did, and the safety net when it did not.

A suspect is a frame unlike both its neighbours while they agree, over the whole frame or in any 60 px block (so a
small square counts as much as a whole layer). Each suspect is rendered again on its own (a still waits for
everything; JPEG at quality 80, as a render captures its frames, in the steady browser), and the still replaces the
frame only where the render differs from it and the still sits closer to the neighbours: a repair can never put in a
frame of its own. The video is then re-encoded once (x264, CRF 14, BT.709 as Remotion writes it) with the render's own
audio; with nothing to replace, the render is copied as it is.
"""
import json
import os
import subprocess
import sys
import tempfile

import numpy as np

FPS = 60
SW, SH, B = 480, 270, 15  # analysed at a quarter of 1080p; blocks of 15 px here are 60 px in the film
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", path], capture_output=True, text=True, check=True).stdout
    s = json.loads(out)["streams"][0]
    return s["width"], s["height"]


def grey(path_or_args):
    args = ["-i", path_or_args] if isinstance(path_or_args, str) else path_or_args
    raw = subprocess.run(["ffmpeg", "-v", "error", *args, "-vf", f"scale={SW}:{SH},format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    # kept as bytes, a frame made float only when it is compared: an 11-minute film is 41,000 frames, 21 GB as floats
    # (systemd-oomd stopped the whole render job at 27 GB, 12-12)
    return np.frombuffer(raw, np.uint8).reshape(-1, SH, SW)


def blocks(x):
    return x.reshape(SH // B, B, SW // B, B).mean(axis=(1, 3))


def suspects(frames):
    f = lambda i: frames[i].astype(np.float32)
    d = np.zeros(len(frames))
    for i in range(1, len(frames)):
        d[i] = np.abs(f(i) - f(i - 1)).mean()
    found = []
    for i in range(2, len(frames) - 2):
        into, out = d[i], d[i + 1]
        around = np.abs(f(i + 1) - f(i - 1))
        near = np.concatenate([d[max(1, i - 8):i - 1], d[i + 2:i + 10]])
        local = float(np.median(near)) if len(near) else 0.0
        whole = min(into, out) > max(1.2, 2.2 * local) and around.mean() < 0.75 * min(into, out)
        a, b, c = blocks(np.abs(f(i) - f(i - 1))), blocks(np.abs(f(i + 1) - f(i))), blocks(around)
        block = (np.minimum(a, b) - 2 * c).max() > 6
        if whole or block:
            found.append(i)
    return found


def to_yuv(image, w, h):
    # through RGB: from the JPEG's own YUV, the scaler changes the range but not the matrix, and the frame comes out
    # tinted against Remotion's (measured: RGB first matches its frames to encoding noise)
    vf = f"format=rgb24,scale={w}:{h}:out_color_matrix=bt709:out_range=tv,format=yuv420p"
    return subprocess.run(["ffmpeg", "-v", "error", "-i", image, "-vf", vf, "-f", "rawvideo", "-"], capture_output=True, check=True).stdout


def matched(still, prev, nxt, w, h):
    """The still with each plane shifted to the render's levels. Converted from RGB on its own, a still can sit about a
    level off the render (a one-frame dip in the night opening); where the frames either side agree the still is right
    by construction, so the difference there is the conversion's bias alone."""
    s, p, q = (np.frombuffer(b, np.uint8).astype(np.float32) for b in (still, prev, nxt))
    out, offs = s.copy(), []
    y, c = w * h, w * h // 4
    for a, b in ((0, y), (y, y + c), (y + c, y + 2 * c)):
        calm = np.abs(p[a:b] - q[a:b]) <= 1
        diff = ((p[a:b] + q[a:b]) / 2 - s[a:b])[calm]
        diff = diff[np.abs(diff) <= 4]  # a trimmed mean: the bias is a fraction of a level, the median rounds it to one
        off = float(diff.mean()) if diff.size > 1000 else 0.0
        # dithered, so a fraction of a level comes through on average instead of rounding to a whole one (fixed seed: the
        # same render repairs to the same file)
        noise = np.random.default_rng(a).random(b - a, dtype=np.float32) - 0.5
        out[a:b] = np.clip(np.round(s[a:b] + off + noise), 0, 255)
        offs.append(off)
    return out.astype(np.uint8).tobytes(), offs


def main():
    src, comp, dst = sys.argv[1:4]
    w, h = probe(src)
    frames = grey(src)
    cand = suspects(frames)
    print(f"{len(frames)} frames, {len(cand)} suspects{': ' if cand else ''}{', '.join(f'{i / FPS:.3f}s' for i in cand)}")
    replace = {}
    if cand:
        tmp = tempfile.mkdtemp(prefix="repair-")
        # REPAIR_OFFSET=<frames>: the render is a part of the film from that frame on (render.sh FRAMES=a-b)
        seg0 = int(os.environ.get("REPAIR_OFFSET", "0"))
        specs = [f"{(i + seg0) / FPS:.6f}" for i in cand]
        # the stills come from the browser the film was rendered in (GPU unless RENDER_CPU=1), so a replaced frame matches
        steady = "chrome-steady.sh" if os.environ.get("RENDER_CPU") == "1" else "chrome-steady-gpu.sh"
        env = {**os.environ, "STILL_FORMAT": "jpeg", "CHROME_PATH": os.path.join(ROOT, "scripts", steady)}
        # stills.mjs restarts a browser that hangs; this limit is only the backstop, so a stuck run fails instead of waiting
        subprocess.run(["node", "scripts/stills.mjs", comp, os.path.join(tmp, "s"), *specs], check=True, stdout=subprocess.DEVNULL, cwd=ROOT, env=env,
                       timeout=600 + 30 * len(specs))
        for i, spec in zip(cand, specs):
            image = os.path.join(tmp, f"s-{f'{float(spec):.2f}'.rjust(6, '0')}.jpg")  # as stills.mjs names it
            still = grey(image)[0].astype(np.float32)
            fi, fp, fn = (frames[k].astype(np.float32) for k in (i, i - 1, i + 1))
            # judged block by block: the render's worst block against the still, and which of them the neighbours agree with
            off = blocks(np.abs(still - fi)).max()
            mid = (fp + fn) / 2
            k = np.unravel_index(np.argmax(blocks(np.abs(still - fi))), (SH // B, SW // B))
            to_still = blocks(np.abs(still - mid))[k]
            to_render = blocks(np.abs(fi - mid))[k]
            # a glitch: the render is off (a layer missing: 9–30 in a block) where the still agrees with the neighbours;
            # in motion both differ from the neighbours alike, and encoding noise stays under 5
            fix = off > 5 and to_still < 0.5 * to_render
            print(f"  {i / FPS:7.3f}s  render vs still {off:5.1f} (block y={k[0] * B * 4}, x={k[1] * B * 4}); neighbours: still {to_still:5.1f}, render {to_render:5.1f} → {'replace' if fix else 'keep'}")
            if fix:
                replace[i] = to_yuv(image, w, h)
    if not replace:
        subprocess.run(["cp", src, dst], check=True)
        print(f"wrote {dst}: nothing to replace")
        return
    size = w * h * 3 // 2
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "yuv420p", "-"], stdout=subprocess.PIPE)
    enc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-", "-i", src,
         "-map", "0:v", "-map", "1:a?", "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-pix_fmt", "yuv420p",
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:a", "copy", "-movflags", "+faststart", dst],
        stdin=subprocess.PIPE,
    )
    read = lambda: (lambda b: b if len(b) == size else None)(dec.stdout.read(size))
    n, prev, cur = 0, None, read()
    while cur is not None:
        nxt = read()  # one frame ahead: a replaced frame is matched to the frames either side of it
        if n in replace:
            frame, offs = matched(replace[n], prev or cur, nxt or cur, w, h)
            print(f"  {n / FPS:7.3f}s  still levels matched to the neighbours (Y {offs[0]:+.2f}, U {offs[1]:+.2f}, V {offs[2]:+.2f})")
            enc.stdin.write(frame)
        else:
            enc.stdin.write(cur)
        prev, cur, n = cur, nxt, n + 1
    enc.stdin.close()
    dec.wait()
    enc.wait()
    print(f"wrote {dst}: {n} frames, {len(replace)} replaced")


if __name__ == "__main__":
    main()
