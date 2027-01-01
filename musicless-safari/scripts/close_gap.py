"""Close a pause inside one line of the take: cut the span <from>–<to> (seconds, in the split line) with a short
equal-power crossfade, and shift the line's character timings to match. The cut is recorded in
audio/vo_clean/<lang>/clips.json ("cuts"). Run after gen_take.py or patch_line.py (a re-split or a patch undoes it;
run this again).
usage: close_gap.py <lang> <id> <from> <to>"""
import json, subprocess, sys, pathlib
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent.parent
lang, cid, a, b = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
SR, XF = 44100, 0.008
wav = ROOT / f"audio/vo_clean/{lang}/{cid}.wav"
clips_path = ROOT / f"audio/vo_clean/{lang}/clips.json"
clips = json.loads(clips_path.read_text())
c = clips[cid]
x = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(wav), "-ac", "1", "-ar", str(SR), "-f", "f64le", "-"]), np.float64)
# the crossfade is centred on each edge of the cut, so the audio kept is x[:a] and x[b:] joined over XF
ia, ib, n = int(a * SR), int(b * SR), int(XF * SR)
h = n // 2
ramp = np.linspace(0, np.pi / 2, n)
join = x[ia - h: ia - h + n] * np.cos(ramp) + x[ib - h: ib - h + n] * np.sin(ramp)
y = np.concatenate([x[:ia - h], join, x[ib - h + n:]])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_s24le", str(wav)], input=y.tobytes(), check=True)
cut = b - a
shift = lambda s: round(s if s <= a else (a if s < b else s - cut), 3)
c["starts"] = [shift(s) for s in c["starts"]]
c["ends"] = [shift(e) for e in c["ends"]]
c["duration"] = round(len(y) / SR, 3)
c["cuts"] = c.get("cuts", []) + [[a, b]]
clips_path.write_text(json.dumps(clips, ensure_ascii=False))
print(f"{lang}/{cid}: cut {a:.3f}–{b:.3f} s ({cut * 1000:.0f} ms), {len(x) / SR:.3f} → {len(y) / SR:.3f} s")
