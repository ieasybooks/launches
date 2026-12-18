"""Prepare a film's audio for Remotion.

usage: prepare_audio.py <film> [lang…]          (default languages: ar en)

- Narration: every line of audio/vo_clean/<film>/<lang>/ keeps its take's single gain (-23 LUFS for the take), is
  written to public/audio/vo/<film>/<lang>/<id>.wav, and its character timings go to src/data/vo-<film>-<lang>.json.
- Inserts: real recordings placed between narration lines (data/<film>/inserts.json), loudness-matched to the
  narration and transcribed with Scribe for word timings, in the same format as a narration line, under the id
  "@<name>" in every language's file.
- Sound effects: audio/sfx_raw/*.mp3 trimmed to onset, normalised and faded into public/audio/sfx/."""
import json, re, subprocess, sys, pathlib
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from eleven import stt, ROOT

SR = 48000
film = sys.argv[1]
langs = sys.argv[2:] or ["ar", "en"]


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


def word_clip(words, duration, caption):
    """A narration-style clip (chars with per-character start/end) built from Scribe's word timings."""
    chars, starts, ends = "", [], []
    for i, w in enumerate(words):
        if i:
            chars += " "; starts.append(w["start"]); ends.append(w["start"])
        n = len(w["text"])
        for k, ch in enumerate(w["text"]):
            chars += ch
            starts.append(round(w["start"] + (w["end"] - w["start"]) * k / n, 3))
            ends.append(round(w["start"] + (w["end"] - w["start"]) * (k + 1) / n, 3))
    return {"duration": round(duration, 3), "chars": chars, "starts": starts, "ends": ends, "caption": caption}


inserts = {}
inserts_file = ROOT / f"data/{film}/inserts.json"
if inserts_file.exists():
    for name, spec in json.loads(inserts_file.read_text()).items():
        src = ROOT / spec["source"]
        x = decode(src) * 10 ** ((spec.get("lufs", -23.0) - lufs(src)) / 20)
        peak = np.abs(x).max()
        if peak > 0.89: x *= 0.89 / peak
        out = ROOT / f"public/audio/inserts/{film}/{name}.wav"
        write(out, fade(x, 0.01, 0.06))
        cache = src.with_suffix(".stt.json")
        if not cache.exists():
            cache.write_text(json.dumps(stt(src, spec.get("language", "ara")), ensure_ascii=False))
        words = [w for w in json.loads(cache.read_text())["words"] if w.get("type") == "word"]
        inserts[name] = {lang: word_clip(words, len(x) / SR, spec["captions"][lang]) for lang in langs}
        print(f"insert {name}: {len(x) / SR:.2f}s, {len(words)} words")

for lang in langs:
    clips = json.loads((ROOT / f"audio/vo_clean/{film}/{lang}/clips.json").read_text())
    script = {c["id"]: c for c in json.loads((ROOT / f"data/{film}/script-{lang}.json").read_text())["clips"]}
    vo = {}
    for cid, info in clips.items():
        src = ROOT / f"audio/vo_clean/{film}/{lang}/{cid}.wav"
        # lines cut from one continuous take share one gain, so their relative levels stay natural
        g = info["gain_db"] if "gain_db" in info else -23.0 - lufs(src)
        x = decode(src) * 10 ** (g / 20)
        peak = np.abs(x).max()
        if peak > 0.89: x *= 0.89 / peak
        write(ROOT / f"public/audio/vo/{film}/{lang}/{cid}.wav", x)
        vo[cid] = {"duration": round(len(x) / SR, 3), "chars": "".join(info["chars"]), "starts": info["starts"], "ends": info["ends"],
                   "caption": script[cid]["caption"]}
    for name, per_lang in inserts.items():
        vo[f"@{name}"] = per_lang[lang]
    # splits: a line cut at its own pauses into <id>_1, <id>_2, … so the picture can give each part its own beat
    splits_file = ROOT / f"data/{film}/splits.json"
    if splits_file.exists():
        for cid, spec in json.loads(splits_file.read_text()).items():
            clip = vo[cid]
            chars = clip["chars"]
            plain_idx = [i for i, c in enumerate(chars) if not re.match(r"[\u064B-\u0652\u0670\u0640]", c)]
            plain = "".join(chars[i] for i in plain_idx)
            x = decode(ROOT / f"public/audio/vo/{film}/{lang}/{cid}.wav")
            cuts = [0.0]
            bounds = [0]
            for needle in spec[lang]:
                at = plain.find(needle)
                assert at >= 0, f"split needle {needle!r} not in {cid}/{lang}"
                ci = plain_idx[at]
                # from the end of the last letter said before it: the timings give the punctuation after a word the
                # whole pause, so starting at its end left only the next word's onset to cut in (the /s/ of "sum" and
                # "save" ended up at the end of the line before)
                prev = ci - 1
                while prev > 0 and not chars[prev].isalnum():
                    prev -= 1
                a, b = clip["ends"][prev], clip["starts"][ci]
                # the quietest 20 ms between the two words
                lo, hi = int(a * SR), max(int(a * SR) + 1, int(b * SR))
                win = int(0.02 * SR)
                energy = [np.mean(x[k:k + win] ** 2) for k in range(lo, max(lo + 1, hi - win), int(0.005 * SR))]
                cut = (lo + int(np.argmin(energy)) * int(0.005 * SR) + win // 2) / SR if energy else (a + b) / 2
                cuts.append(cut)
                bounds.append(ci)
            cuts.append(len(x) / SR)
            bounds.append(len(chars))
            for n in range(len(cuts) - 1):
                t0, t1 = cuts[n], cuts[n + 1]
                i0, i1 = bounds[n], bounds[n + 1]
                while i0 < i1 and not chars[i0].strip(): i0 += 1
                while i1 > i0 and not chars[i1 - 1].strip(): i1 -= 1
                part = fade(x[int(t0 * SR):int(t1 * SR)].copy(), 0.004, 0.02)
                write(ROOT / f"public/audio/vo/{film}/{lang}/{cid}_{n + 1}.wav", part)
                text = "".join(chars[i0:i1])
                vo[f"{cid}_{n + 1}"] = {"duration": round(len(part) / SR, 3), "chars": text,
                                        "starts": [round(v - t0, 3) for v in clip["starts"][i0:i1]],
                                        "ends": [round(v - t0, 3) for v in clip["ends"][i0:i1]], "caption": text}
            print(f"split {cid}/{lang}:", [f"{cuts[k]:.2f}-{cuts[k + 1]:.2f}" for k in range(len(cuts) - 1)])
    (ROOT / "src/data").mkdir(parents=True, exist_ok=True)
    (ROOT / f"src/data/vo-{film}-{lang}.json").write_text(json.dumps(vo, ensure_ascii=False))
    print(film, lang, len(vo), "clips")

for p in sorted((ROOT / "audio/sfx_raw").glob("*.mp3")):
    x = decode(p)
    if p.stem in ("room", "night"):
        x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 0.05
        write(ROOT / f"public/audio/sfx/{p.stem}.wav", x)
        continue
    env = np.abs(x)
    swell = p.stem in ("whoosh", "wind", "breath", "cards", "rush", "swell", "air")
    onset = 0 if swell else max(int(np.argmax(env > env.max() * 0.05)) - int(0.004 * SR), 0)
    x = x[onset:]
    x = x / (np.abs(x).max() + 1e-9) * 0.7
    write(ROOT / f"public/audio/sfx/{p.stem}.wav", fade(x))
print("sfx done")
