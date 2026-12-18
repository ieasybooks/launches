"""Replace given frames of a film with the frame before them (for one-frame twinkles in a still hold, where the
frames on both sides agree), re-encode once (x264 CRF 14, BT.709) and keep the film's own audio.
usage: dupfix.py in.mp4 out.mp4 t1 t2 …  (seconds, as qa_motion reports them)"""
import subprocess, sys
src, dst, *ts = sys.argv[1:]
FPS = 60
W, H = 1920, 1080
bad = {round(float(t) * FPS) for t in ts}
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "yuv420p", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", src,
                        "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "14", "-preset", "slow", "-pix_fmt", "yuv420p",
                        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-c:a", "copy", "-movflags", "+faststart", dst], stdin=subprocess.PIPE)
n = W * H * 3 // 2
prev, i, done = None, 0, 0
while True:
    b = dec.stdout.read(n)
    if len(b) < n:
        break
    if i in bad and prev is not None:
        b = prev
        done += 1
    enc.stdin.write(b)
    prev = b
    i += 1
enc.stdin.close()
enc.wait()
print(f"{i} frames, {done} replaced")
