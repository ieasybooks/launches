"""Prepare the phone's takes for the film: footage/<lang>/<take>.mp4 (screenrecord: variable frame rate, 1080 × 2400)
→ public/footage/<lang>/<take>.mp4 at a constant 60 fps with frequent keyframes (exact frames when seeking), the take's
sound (if recorded) → public/footage/<lang>/<take>.wav, every take's logged touches → src/data/taps.json, and where
each take moves → src/data/motion.json (screenrecord writes a frame only when the screen changes, so a run of frames is
the picture changing: the film says "faster" only over a sped-up stretch that moves).
usage: prepare_footage.py [lang ...]"""
import json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
langs = sys.argv[1:] or ["en", "ar"]
# where the take's sound sits against its picture: sound time = picture time + offset. Measured against the original
# uploads (public/media/largest-star-<lang>.mp4): the picture by matching frames, the sound by its envelope.
AUDIO_OFFSET = {"ar/watch": 1.50, "en/watch": 1.105}
taps_path = ROOT / "src/data/taps.json"
taps = json.loads(taps_path.read_text()) if taps_path.exists() else {}
motion_path = ROOT / "src/data/motion.json"
motion = json.loads(motion_path.read_text()) if motion_path.exists() else {}


def moving(mp4):
    """Stretches of the take where the picture really changes: [start, end] in seconds. screenrecord writes a frame
    when the screen changes, but also keeps writing frames over some still screens (Firefox's add-on dialog), so each
    frame is compared with the screen 0.1 s before it (a progress ring moves only a few pixels a frame): it moves when
    more than 0.2% of its pixels changed. Moving frames less than 0.2 s apart make one stretch."""
    import numpy as np
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "frame=pts_time", "-of", "csv=p=0", str(mp4)],
                         capture_output=True, text=True, check=True).stdout
    times = [float(x.split(",")[0]) for x in out.split() if x.strip()]
    w, h = 135, 300
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp4), "-fps_mode", "passthrough", "-vf", f"scale={w}:{h}", "-pix_fmt", "gray", "-f", "rawvideo", "-"],
                         capture_output=True, check=True).stdout
    frames = np.frombuffer(raw, np.uint8).reshape(-1, h, w)
    n = min(len(times), len(frames))
    runs, j = [], 0
    for i in range(1, n):
        while j + 1 < i and times[j + 1] <= times[i] - 0.1:
            j += 1  # the last frame at least 0.1 s older (or the one just before, after a still stretch)
        if (np.abs(frames[i].astype(np.int16) - frames[j]) > 10).mean() <= 0.002:
            continue
        # the changed frame is written when the screen changes (the frame before it can be seconds older)
        b = times[i]
        a = max(times[i - 1], b - 1 / 60)
        if runs and a - runs[-1][1] < 0.2:
            runs[-1][1] = b
        else:
            runs.append([a, b])
    return [[round(a, 3), round(b, 3)] for a, b in runs]


for lang in langs:
    src_dir, out_dir = ROOT / "footage" / lang, ROOT / "public/footage" / lang
    out_dir.mkdir(parents=True, exist_ok=True)
    taps[lang] = {}
    motion[lang] = {}
    for mp4 in sorted(src_dir.glob("*.mp4")):
        name = mp4.stem
        motion[lang][name] = moving(mp4)
        out = out_dir / f"{name}.mp4"
        if not out.exists() or out.stat().st_mtime < mp4.stat().st_mtime:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp4), "-an", "-vf", "fps=60,tpad=stop_mode=clone:stop_duration=8", "-c:v", "libx264", "-preset", "fast",
                            "-crf", "17", "-g", "30", "-pix_fmt", "yuv420p", str(out)], check=True)
            print("footage", lang, name)
        wav = src_dir / f"{name}.wav"
        if wav.exists():
            off = AUDIO_OFFSET.get(f"{lang}/{name}", 0.0)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{off:.3f}", "-i", str(wav), "-ac", "1", "-ar", "48000", "-c:a", "pcm_s24le", str(out_dir / f"{name}.wav")], check=True)
        tp = src_dir / f"{name}.taps.json"
        if tp.exists():
            taps[lang][name] = json.loads(tp.read_text())
taps_path.write_text(json.dumps(taps, ensure_ascii=False, indent=1))
motion_path.write_text(json.dumps(motion))
print("taps:", {l: {k: len(v) for k, v in d.items()} for l, d in taps.items()})
