"""Read one passage with several ElevenLabs voices so the owner can choose a narrator.
Every voice uses the same model, settings and seed; each take is checked with Scribe.
usage: audition.py <name> <passage-file> <voice_id[:label]>…
Writes audio/auditions/<name>/<n>-<label>.mp3 and report.json."""
import difflib, json, re, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from eleven import tts, stt, ROOT

name, passage_file, voices = sys.argv[1], sys.argv[2], sys.argv[3:]
text = pathlib.Path(passage_file).read_text().strip()
out = ROOT / "audio/auditions" / name
out.mkdir(parents=True, exist_ok=True)
MODEL, SETTINGS, SEED = "eleven_v4", {"stability": 0.55, "similarity_boost": 0.8}, 2024

def norm(s):
    s = re.sub(r"[ً-ْٰـ]", "", s)
    s = re.sub(r"[إأآا]", "ا", s).replace("ة", "ه").replace("ى", "ي")
    return re.sub(r"[^ء-ي\s]", " ", s).split()

report = []
for n, spec in enumerate(voices, 1):
    voice_id, _, label = spec.partition(":")
    label = label or voice_id
    mp3 = out / f"{n}-{label}.mp3"
    tts(voice_id, text, MODEL, SETTINGS, mp3, extra={"seed": SEED, "language_code": "ar"})
    heard = stt(mp3)["text"]
    match = difflib.SequenceMatcher(None, norm(text), norm(heard)).ratio()
    report.append({"n": n, "label": label, "voice_id": voice_id, "file": mp3.name, "match": round(match, 3), "heard": heard})
    print(f"{n}. {label:12s} match {match:.3f}  {mp3.relative_to(ROOT)}")
(out / "report.json").write_text(json.dumps({"text": text, "model": MODEL, "settings": SETTINGS, "seed": SEED, "takes": report}, ensure_ascii=False, indent=2))
