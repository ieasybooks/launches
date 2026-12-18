"""Try a film's narration take with several seeds and hear how each line was read before keeping one.
Each take goes to audio/vo/<film>/<lang>/try/<seed>.mp3 (+ .json in gen_take.py's format). Every line is cut by the
take's character timings and read back two ways: Scribe (the words) and a phoneme recogniser (the short vowels and
tanween Scribe drops: ~/faqieh-launch-src/asr/phones.py, wav2vec2 XLSR-53 espeak). data/<film>/checks.json lists, per
line, regular expressions the line's phonemes (spaces removed) must match and must not match:
  {"s1": {"want": ["d[aɔ]rsun"], "not": ["d[aɔ]rsut"]}}
usage: try_take.py <film> <lang> <seed>…           (generates, reads back, prints a verdict per seed)
       try_take.py <film> <lang> --keep <seed>     (that take becomes take.mp3/take.json; then run gen_take.py --split-only)"""
import json, re, shutil, subprocess, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from eleven import tts, stt, ROOT

film, lang = sys.argv[1], sys.argv[2]
args = sys.argv[3:]
vo_dir = ROOT / f"audio/vo/{film}/{lang}"
try_dir = vo_dir / "try"
try_dir.mkdir(parents=True, exist_ok=True)

if args and args[0] == "--keep":
    seed = args[1]
    shutil.copy(try_dir / f"{seed}.mp3", vo_dir / "take.mp3")
    shutil.copy(try_dir / f"{seed}.json", vo_dir / "take.json")
    print(f"kept seed {seed}: now run scripts/gen_take.py {film} {lang} --split-only")
    sys.exit(0)

script = json.loads((ROOT / f"data/{film}/script-{lang}.json").read_text())
voice, clips = script["voice"], script["clips"]
checks_path = ROOT / f"data/{film}/checks-{lang}.json"
if not checks_path.exists():
    checks_path = ROOT / f"data/{film}/checks.json"
checks = json.loads(checks_path.read_text()) if checks_path.exists() else {}
text = " ".join(c["text"] for c in clips)
PHONES = pathlib.Path(__file__).resolve().parent / "asr"  # phones.py; its .venv: see scripts/asr/README.md
plain = lambda s: re.sub(r"[ً-ْٰـ]", "", s)


def norm(s):
    s = plain(s)
    s = re.sub(r"[إأآا]", "ا", s).replace("ة", "ه").replace("ى", "ي")
    return [w for w in re.sub(r"[^ء-ي\s]", " ", s).split() if w]


cut_files, meta = [], []
for seed in [int(s) for s in args]:
    mp3, js = try_dir / f"{seed}.mp3", try_dir / f"{seed}.json"
    if not mp3.exists():
        tag = voice.get("tag")
        data = tts(voice["id"], f"{tag} {text}" if tag else text, voice["model"], voice["settings"], mp3, extra={"seed": seed, "language_code": voice["language"]})
        al = data["alignment"]
        if tag and "".join(al["characters"]).startswith(tag):
            al = {key: v[len(tag) + 1:] for key, v in al.items()}
        js.write_text(json.dumps({"text": text, "tag": tag, "seed": seed, "lines": [{"id": c["id"], "text": c["text"]} for c in clips], "alignment": al}, ensure_ascii=False))
    doc = json.loads(js.read_text())
    al = doc["alignment"]
    pos, spans = 0, []
    for c in clips:
        spans.append((pos, pos + len(c["text"])))
        pos += len(c["text"]) + 1
    st, en = al["character_start_times_seconds"], al["character_end_times_seconds"]
    for n, (c, (i0, i1)) in enumerate(zip(clips, spans)):
        # from the middle of the gap before the line to the middle of the gap after it (the whole take at the ends)
        t0 = 0.0 if n == 0 else (en[spans[n - 1][1] - 1] + st[i0]) / 2
        t1 = en[i1 - 1] + 0.6 if n == len(clips) - 1 else (en[i1 - 1] + st[spans[n + 1][0]]) / 2
        out = try_dir / f"{seed}-{c['id']}.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ss", f"{t0:.3f}", "-to", f"{t1:.3f}", "-ac", "1", "-ar", "16000", str(out)], check=True)
        cut_files.append(str(out))
        meta.append((seed, c))

res = subprocess.run([str(PHONES / ".venv/bin/python"), str(PHONES / "phones.py"), *cut_files], capture_output=True, text=True)
phones = {}
for line in res.stdout.splitlines():
    if " | " in line:
        name, ph = line.split(" | ", 1)
        phones[name.split("/")[-1]] = ph
if not phones:
    print(res.stderr[-2000:])
    sys.exit(1)

verdict = {}
for seed in sorted({m[0] for m in meta}):
    mp3 = try_dir / f"{seed}.mp3"
    cache = mp3.with_suffix(".stt.json")
    if not cache.exists():
        cache.write_text(json.dumps(stt(mp3, {"ar": "ara", "en": "eng"}[lang]), ensure_ascii=False))
    heard = norm(json.loads(cache.read_text())["text"])
    import difflib
    ref = norm(text)
    sm = difflib.SequenceMatcher(None, ref, heard)
    diffs = [(" ".join(ref[a:b]), " ".join(heard[c2:d])) for op, a, b, c2, d in sm.get_opcodes() if op != "equal"]
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp3)]))
    bad = 0
    print(f"\n=== seed {seed}: {dur:.1f}s, words {sm.ratio():.3f}" + ("".join(f"\n  words: {d}" for d in diffs)))
    for s2, c in meta:
        if s2 != seed: continue
        ph = phones.get(f"{seed}-{c['id']}.wav", "")
        flat = ph.replace(" ", "")
        ch = checks.get(c["id"], {})
        miss = [w for w in ch.get("want", []) if not re.search(w, flat)]
        hit = [w for w in ch.get("not", []) if re.search(w, flat)]
        bad += len(miss) + len(hit)
        flag = "OK " if not (miss or hit) else "BAD"
        print(f"  {flag} {c['id']:5s} {ph}" + (f"\n        missing {miss}" if miss else "") + (f"\n        heard {hit}" if hit else ""))
    verdict[seed] = (bad, len(diffs))
print("\nverdict (phoneme faults, word diffs):", {s: v for s, v in sorted(verdict.items(), key=lambda kv: kv[1])})
