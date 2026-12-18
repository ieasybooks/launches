"""Audition delivery tags for the tutorial voice: one paragraph per language read with each tag; prints duration,
words/s, pauses and pitch spread (a wider spread is a livelier, less flat read), and Scribe's word match.
usage: tut_audition.py <lang> <out_dir> "<tag or ->"…"""
import json, re, subprocess, sys, pathlib, difflib
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from eleven import tts, stt
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "data/tut"))
from make_scripts import LINES, BASE

lang, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
ids = ["search_1", "search_2", "search_3", "search_4", "search_5"]
text = " ".join((a if lang == "ar" else e) for c, i, a, e in LINES if i in ids)
plain = lambda s: re.sub(r"[ً-ْٰـ]", "", s)
def norm(s):
    s = plain(s); s = re.sub(r"[إأآا]", "ا", s).replace("ة", "ه").replace("ى", "ي")
    return [w for w in re.sub(r"[^\w\s]", " ", s.lower()).split() if w]
for n, tag in enumerate(sys.argv[3:]):
    tag = None if tag == "-" else tag
    mp3 = out / f"{lang}-{n}.mp3"
    if not mp3.exists():
        tts(BASE["id"], f"{tag} {text}" if tag else text, BASE["model"], BASE["settings"], mp3, extra={"seed": BASE["seed"], "language_code": lang})
    sr = 16000
    x = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"]), np.float32)
    dur = len(x) / sr
    hop, win = 160, 640
    f0, lv = [], []
    for i in range(0, len(x) - win, hop):
        w = x[i:i + win] * np.hanning(win)
        e = np.sqrt(np.mean(w ** 2)); lv.append(20 * np.log10(e + 1e-9))
        if e < 0.01: continue
        ac = np.correlate(w, w, "full")[win - 1:]
        lo, hi = sr // 300, sr // 70
        k = lo + int(np.argmax(ac[lo:hi]))
        if ac[k] > 0.35 * ac[0]: f0.append(sr / k)
    lv = np.array(lv); silent = lv < -45
    pauses, run = 0, 0
    for s in silent:
        run = run + 1 if s else 0
        if run == 25: pauses += 1  # 0.25 s of silence
    f0 = np.array(f0); semis = 12 * np.log2(f0 / np.median(f0))
    cache = mp3.with_suffix(".stt.json")
    if not cache.exists(): cache.write_text(json.dumps(stt(mp3, {"ar": "ara", "en": "eng"}[lang]), ensure_ascii=False))
    heard = norm(json.loads(cache.read_text())["text"]); ref = norm(text)
    sm = difflib.SequenceMatcher(None, ref, heard)
    diffs = [(" ".join(ref[a:b]), " ".join(heard[c:d])) for op, a, b, c, d in sm.get_opcodes() if op != "equal"]
    print(f"{n} {tag!s:40s} {dur:5.1f}s {len(ref) / dur:4.2f} w/s  pauses {pauses:2d}  pitch spread {np.percentile(semis, 90) - np.percentile(semis, 10):4.1f} st  words {sm.ratio():.3f} {diffs[:4]}")
