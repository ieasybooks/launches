"""A personal مشايخ film's narration: the generic film's take, with his own lines re-recorded in it.

usage: uv run -q --with numpy python -I scripts/personal/narration.py <speaker id>

From src/data/personal/<id>.json ("narration": open, numbers, page, and series when his series is not a book's
commentary), it writes data/mashayikh-<id>/ (script, splits, his voice as the insert) and copies the generic take's
lines into audio/vo_clean/mashayikh-<id>/ar/. Then it re-records each of his lines with scripts/patch_line.py (same
voice and seed, the lines around it as context, Scribe must hear the given word; "page" is new, between the ask and
the close) and prepares the audio (scripts/prepare_audio.py): public/audio/vo/mashayikh-<id>/ar/,
public/audio/inserts/mashayikh-<id>/sheikh.wav and src/data/vo-mashayikh-<id>-ar.json. Lines already patched with the
same text are kept (rerun-safe)."""
import json, shutil, subprocess, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
sid = sys.argv[1]
spec = json.loads((ROOT / f"src/data/personal/{sid}.json").read_text())
film = f"mashayikh-{sid}"
lines = spec["narration"]  # {id: {"text", "caption", "must"}}

# the script: the generic film's, his lines in place, «وهذه صفحتكم فيه» after the ask
generic = json.loads((ROOT / "data/mashayikh/script-ar.json").read_text())
clips = []
for c in generic["clips"]:
    c = dict(c)
    if c["id"] in lines:
        c.update(text=lines[c["id"]]["text"], caption=lines[c["id"]]["caption"])
    clips.append(c)
    if c["id"] == "ask":
        clips.append({"id": "page", "text": lines["page"]["text"], "caption": lines["page"]["caption"]})
out = ROOT / f"data/{film}"
out.mkdir(parents=True, exist_ok=True)
script_path = out / "script-ar.json"
old_script = json.loads(script_path.read_text()) if script_path.exists() else None
script = {**generic, "take": f"the generic film's take (data/mashayikh), with {spec['speaker']['name']}'s own lines re-recorded in it (scripts/personal/narration.py)", "clips": clips}
shutil.copy2(ROOT / "data/mashayikh/splits.json", out / "splits.json")
L = spec["lesson"]
(out / "inserts.json").write_text(json.dumps({"sheikh": {
    "source": spec["insert"]["source"],
    "about": f"{spec['speaker']['name']}, «{L['title']}» (faqieh.com media {L['id']}), {L['voiceFrom']}–{L['voiceTo']} s of the lesson's hosted audio.",
    "language": "ara", "lufs": -23.0, "captions": {"ar": spec["insert"]["caption"], "en": ""},
}}, ensure_ascii=False, indent=2) + "\n")

# the take's lines: copied once from the generic film; "page" starts as a copy of "close" (its loudness reference)
src, dst = ROOT / "audio/vo_clean/mashayikh/ar", ROOT / f"audio/vo_clean/{film}/ar"
if not (dst / "clips.json").exists():
    dst.mkdir(parents=True, exist_ok=True)
    for p in src.glob("*.wav"):
        shutil.copy2(p, dst / p.name)
    taken = json.loads((src / "clips.json").read_text())
    taken["page"] = dict(taken["close"])
    shutil.copy2(src / "close.wav", dst / "page.wav")
    (dst / "clips.json").write_text(json.dumps(taken, ensure_ascii=False))
    (ROOT / f"audio/vo/{film}/ar").mkdir(parents=True, exist_ok=True)

taken = json.loads((dst / "clips.json").read_text())
done = {cid: c.get("patched", {}).get("text") for cid, c in taken.items()}
# patch_line reads the script for the lines around each one: write it with every new text first (patched lines
# rewrite their own entry with the seed used)
if old_script:
    seeds = {c["id"]: c.get("patch_seed") for c in old_script["clips"]}
    for c in clips:
        if seeds.get(c["id"]) and done.get(c["id"]) == c["text"]:
            c["patch_seed"] = seeds[c["id"]]
script_path.write_text(json.dumps(script, ensure_ascii=False, indent=2) + "\n")
def recorded_elsewhere(cid, text):
    """Another personal film's recording of the same line (the page line, the series line): copied, not re-recorded, so
    every film says it the same way."""
    for other in sorted((ROOT / "audio/vo_clean").glob("mashayikh-*/ar/clips.json")):
        if other.parent == dst:
            continue
        c = json.loads(other.read_text()).get(cid)
        if c and c.get("patched", {}).get("text") == text:
            return other.parent, c
    return None, None


for cid in ["open", "numbers", "series", "page"]:
    if cid not in lines:
        continue
    if done.get(cid) == lines[cid]["text"]:
        print(f"{cid}: already recorded")
        continue
    where, clip = recorded_elsewhere(cid, lines[cid]["text"])
    if where:
        shutil.copy2(where / f"{cid}.wav", dst / f"{cid}.wav")
        taken = json.loads((dst / "clips.json").read_text())
        taken[cid] = clip
        (dst / "clips.json").write_text(json.dumps(taken, ensure_ascii=False))
        for c in script["clips"]:
            if c["id"] == cid:
                c["patch_seed"] = clip["patched"]["seed"]
        script_path.write_text(json.dumps(script, ensure_ascii=False, indent=2) + "\n")
        print(f"{cid}: copied from {where.parent.name}")
        continue
    subprocess.run(["uv", "run", "-q", "--with", "numpy", "python", "-I", str(ROOT / "scripts/patch_line.py"), film, "ar", cid, lines[cid]["text"], lines[cid]["must"],
                    *[str(s) for s in lines[cid].get("seeds", [])]], check=True)
subprocess.run(["uv", "run", "-q", "--with", "numpy", "python", "-I", str(ROOT / "scripts/prepare_audio.py"), film, "ar"], check=True)
