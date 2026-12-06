"""Prepare audio for Remotion: loudness-matched voice clips (with their character timings for
src/data/vo-ar.json) and the sheikh's voice from lesson 1 (public/audio/rec/lesson1.wav). The sound effects in
public/audio/sfx are the Shawared film's, as they are."""
import json, re, subprocess, pathlib, numpy as np
ROOT = pathlib.Path(__file__).resolve().parent.parent
SR = 48000

def decode(path, sr=SR):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"])
    return np.frombuffer(raw, np.float32).copy()

def write(path, x, sr=SR):
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-c:a", "pcm_s24le", str(path)],
                   input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)

def lufs(path):
    out = subprocess.run(["ffmpeg", "-nostats", "-i", str(path), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", out)[-1])

def fade(x, fin=0.004, fout=0.03):
    a, b = int(fin * SR), int(fout * SR)
    if a: x[:a] *= np.linspace(0, 1, a)
    if b: x[-b:] *= np.linspace(1, 0, b)
    return x

# Voice: match every clip to -23 LUFS with plain gain.
for lang in ("ar",):
    clips = json.loads((ROOT / f"audio/vo_clean/{lang}/clips.json").read_text())
    script = {c["id"]: c for c in json.loads((ROOT / f"data/script-{lang}.json").read_text())["clips"]}
    vo = {}
    for cid, info in clips.items():
        if cid not in script:  # a line cut from the film stays in the take, unused
            continue
        src = ROOT / f"audio/vo_clean/{lang}/{cid}.wav"
        # lines cut from one continuous take share one gain, so their relative levels stay natural
        g = info["gain_db"] if "gain_db" in info else -23.0 - lufs(src)
        x = decode(src) * 10 ** (g / 20)
        peak = np.abs(x).max()
        if peak > 0.89: x *= 0.89 / peak
        write(ROOT / f"public/audio/vo/{lang}/{cid}.wav", x)
        vo[cid] = {"duration": round(len(x) / SR, 3), "chars": "".join(info["chars"]), "starts": info["starts"], "ends": info["ends"],
                   "caption": script[cid]["caption"]}
    (ROOT / f"src/data/vo-{lang}.json").write_text(json.dumps(vo, ensure_ascii=False))
    print(lang, len(vo), "voice clips")

# The sheikh, from lesson 1's own recording (its first 12 s, audio/src/lesson1-head.mp4): what the film plays of it
# (2.8–7.4 s) is matched to the narration's -23 LUFS.
x = decode(ROOT / "audio/src/lesson1-head.mp4")
a, b = int(2.8 * SR), int(7.4 * SR)
write(ROOT / "audio/src/lesson1-part.wav", x[a:b])
g = -23.0 - lufs(ROOT / "audio/src/lesson1-part.wav")
(ROOT / "audio/src/lesson1-part.wav").unlink()
write(ROOT / "public/audio/rec/lesson1.wav", x * 10 ** (g / 20))
print(f"sheikh gain {g:+.1f} dB")
