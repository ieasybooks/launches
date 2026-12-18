"""Re-record only the end of one line and splice it onto the line's own beginning, at the pause before the end.
For a line whose beginning is right and must stay as it is (a word that took many tries to get read right) while its
end has to change. The new end is generated with the beginning as context, checked with Scribe (every word of `must`)
and, when data/<film>/checks.json has an entry "<id>:tail", with the phoneme checks (see try_take.py); it is matched in
loudness to the end it replaces and placed after the same pause. The line's timings in
audio/vo_clean/<film>/<lang>/clips.json and its text in data/<film>/script-<lang>.json are updated. Then run
prepare_audio.py.
usage: patch_tail.py <film> <lang> <id> "<new end>" "<must-hear words>" [seeds…]
The line's current text must contain the beginning to keep: everything before its last part, which starts at the last
«، » before the end being replaced (PATCH_FROM="<the first word of the old end>" picks another place)."""
import json, os, re, subprocess, sys, pathlib
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from eleven import tts, stt, ROOT

film, lang, cid, tail, must = sys.argv[1:6]
seeds = [int(s) for s in sys.argv[6:]] or [2024, 2025, 2026, 2027, 2028, 2029]
SR = 44100
script_path = ROOT / f"data/{film}/script-{lang}.json"
script = json.loads(script_path.read_text())
voice = script["voice"]
clips_path = ROOT / f"audio/vo_clean/{film}/{lang}/clips.json"
clips = json.loads(clips_path.read_text())
old = clips[cid]
chars = "".join(old["chars"])
cut_word = os.environ.get("PATCH_FROM")
i = chars.index(cut_word) if cut_word else chars.rindex("، ") + 2
prefix_text = chars[:i].rstrip()
print(f"keeping «{prefix_text}», replacing «{chars[i:]}» with «{tail}»")
out_dir = ROOT / f"audio/vo/{film}/{lang}"
wav_path = ROOT / f"audio/vo_clean/{film}/{lang}/{cid}.wav"
plain = lambda s: re.sub(r"[ً-ْٰـ]", "", s)
checks_path = ROOT / f"data/{film}/checks.json"
check = (json.loads(checks_path.read_text()) if checks_path.exists() else {}).get(f"{cid}:tail")
PHONES = pathlib.Path(__file__).resolve().parent / "asr"  # phones.py; its .venv: see scripts/asr/README.md


def decode(path):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"])
    return np.frombuffer(raw, np.float32).astype(np.float64)


def write(path, y):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_s24le", str(path)], input=y.tobytes(), check=True)


def lufs(y):
    tmp = out_dir / f"lufs-{cid}.wav"
    write(tmp, y)
    err = subprocess.run(["ffmpeg", "-nostats", "-i", str(tmp), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    tmp.unlink()
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", err)[-1])


def levels(y):
    WIN, HOP = int(0.02 * SR), int(0.01 * SR)
    return 20 * np.log10(np.array([np.sqrt(np.mean(y[k:k + WIN] ** 2)) for k in range(0, len(y) - WIN, HOP)]) + 1e-9), HOP


def phones_ok(path):
    if not check: return True, ""
    out = subprocess.run([str(PHONES / ".venv/bin/python"), str(PHONES / "phones.py"), str(path)], capture_output=True, text=True).stdout
    ph = next((l.split(" | ", 1)[1] for l in out.splitlines() if " | " in l), "")
    flat = ph.replace(" ", "")
    ok = all(re.search(w, flat) for w in check.get("want", [])) and not any(re.search(w, flat) for w in check.get("not", []))
    return ok, ph


# the old line: where its end's first sound starts (the first voiced frame after the beginning's last character)
x = decode(wav_path)
lv, HOP = levels(x)
voiced = lv > -48.0
t_prev_end = old["ends"][len(prefix_text) - 1]
# the pause: the quietest frame within 0.4 s of where the alignment ends the beginning (it can be off by a syllable),
# then the next voiced one
a, b = int((t_prev_end - 0.4) / (HOP / SR)), int((t_prev_end + 0.4) / (HOP / SR))
k = a + int(np.argmin(lv[a:b]))
while k < len(voiced) and not voiced[k]: k += 1
t_next = k * HOP / SR
cut = t_next - 0.06
print(f"the old end starts at {t_next:.3f} s (beginning's last character ends at {t_prev_end:.3f} s)")
old_end_lufs = lufs(x[int(cut * SR):])

chosen = None
for seed in seeds:
    mp3 = out_dir / f"tail-{cid}-{seed}.mp3"
    extra = {"seed": seed, "language_code": voice["language"], "previous_text": prefix_text}
    tag = voice.get("tag")
    data = tts(voice["id"], f"{tag} {tail}" if tag else tail, voice["model"], voice["settings"], mp3, extra=extra)
    al = data["alignment"]
    if tag and "".join(al["characters"]).startswith(tag):
        al = {key: v[len(tag) + 1:] for key, v in al.items()}
    heard = stt(mp3, {"ar": "ara", "en": "eng"}[lang])["text"]
    words = re.sub(r"[^\w\s]", " ", plain(heard).lower()).split()
    ok = all(plain(w) in words for w in must.split())
    y0 = decode(mp3)
    lv0, _ = levels(y0)
    v0 = np.where(lv0 > -48.0)[0]
    tail_s = len(y0) / SR - (v0[-1] * HOP + int(0.02 * SR)) / SR
    if tail_s < 0.1:
        print(f"seed {seed}: ends without a pause ({tail_s:.2f}s) — {heard}"); continue
    ph = ""
    if ok:
        ok, ph = phones_ok(mp3)
    if ph: print(f"          phonemes: {ph}")
    print(f"seed {seed}: {'OK ' if ok else '   '} {heard}", flush=True)
    if ok:
        chosen = (seed, y0, al, v0); break
if not chosen:
    raise SystemExit("no candidate passed")
seed, y0, al, v0 = chosen
assert "".join(al["characters"]) == tail
t0 = max(0.0, v0[0] * HOP / SR - 0.06)
t1 = min(len(y0) / SR, (v0[-1] * HOP + int(0.02 * SR)) / SR + 0.12)
y = y0[int(t0 * SR): int(t1 * SR)].copy()
y *= 10 ** ((old_end_lufs - lufs(y)) / 20)
fade = int(0.005 * SR)
head = x[: int(cut * SR)].copy()
head[-fade:] *= np.linspace(1, 0, fade)
y[:fade] *= np.linspace(0, 1, fade)
y[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR))
write(wav_path, np.concatenate([head, y]))
text = f"{prefix_text} {tail}"
n = len(prefix_text) + 1  # the beginning and the space after it
clips[cid] = {**old, "duration": round((len(head) + len(y)) / SR, 3), "chars": list(text),
              "starts": old["starts"][:n] + [round(cut + max(0.0, s - t0), 3) for s in al["character_start_times_seconds"]],
              "ends": old["ends"][:n] + [round(cut + max(0.0, e - t0), 3) for e in al["character_end_times_seconds"]],
              "patched": {**old.get("patched", {}), "text": text, "tail": {"text": tail, "seed": seed, "file": f"tail-{cid}-{seed}.mp3"}}}
clips_path.write_text(json.dumps(clips, ensure_ascii=False))
for c in script["clips"]:
    if c["id"] == cid:
        c["text"] = text
        c["tail_seed"] = seed
script_path.write_text(json.dumps(script, ensure_ascii=False, indent=2) + "\n")
for p in out_dir.glob(f"tail-{cid}-*.mp3"):
    if p.name != f"tail-{cid}-{seed}.mp3": p.unlink()
print(f"spliced {lang}/{cid}: end from seed {seed}, {old['duration']:.2f}s → {clips[cid]['duration']:.2f}s")
