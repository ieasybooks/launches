"""The v3 narration put together (data/tut3/lines.json): each chapter's new lines as prepared from its take
(src/data/vo-tut3-<ch>-<lang>.json, public/audio/vo/tut3-<ch>/<lang>/<id>.wav, scripts/prepare_audio.py), and the v2
lines it keeps, copied in under their v3 ids ("tut-c07:series_2"; "tut-c04:acct_7@فنجد" keeps the line from that word
on, its first 40 ms faded in, its timings shifted). Run after prepare_audio.py tut3-<ch> for every chapter.
usage: python3 scripts/tut/assemble_vo.py <lang>"""
import json, pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]
lang = sys.argv[1]
man = json.loads((ROOT / "data/tut3/lines.json").read_text())
MARKS = re.compile(r"[ً-ْٰـ]")
by_ch = {}
for l in man["lines"]:
    by_ch.setdefault(l["chapter"], []).append(l)
for ch, lines in by_ch.items():
    vo_path = ROOT / f"src/data/vo-tut3-{ch}-{lang}.json"
    vo = json.loads(vo_path.read_text()) if vo_path.exists() else {}
    out = {}
    for l in lines:
        reuse = l.get("reuse_ar") if lang == "ar" else None
        dst = ROOT / f"public/audio/vo/tut3-{ch}/{lang}/{l['id']}.wav"
        if not reuse:
            if l["id"] not in vo:
                sys.exit(f"{ch} {l['id']}: not voiced yet")
            out[l["id"]] = vo[l["id"]]
            # (and its parts, where data/tut3-<ch>/splits.json cuts it at its pauses: <id>_1, <id>_2, …)
            for k in range(1, 10):
                if f"{l['id']}_{k}" in vo: out[f"{l['id']}_{k}"] = vo[f"{l['id']}_{k}"]
            continue
        src_ref, _, word = reuse.partition("@")
        film, oid = src_ref.split(":")
        old = json.loads((ROOT / f"src/data/vo-{film}-{lang}.json").read_text())[oid]
        src = ROOT / f"public/audio/vo/{film}/{lang}/{oid}.wav"
        dst.parent.mkdir(parents=True, exist_ok=True)
        if not word:
            subprocess.run(["cp", str(src), str(dst)], check=True)
            out[l["id"]] = old
            continue
        # from `word` on: its first character's start, less 60 ms
        chars = list(old["chars"])
        plain, idx = "", []
        for i, c in enumerate(chars):
            if not MARKS.match(c):
                plain += c; idx.append(i)
        k = plain.index(MARKS.sub("", word))
        i0 = idx[k]
        t0 = max(0.0, old["starts"][i0] - 0.06)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-ss", f"{t0:.3f}", "-af", "afade=t=in:d=0.04", "-c:a", "pcm_s24le", str(dst)], check=True)
        dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(dst)]))
        out[l["id"]] = {"duration": round(dur, 3), "chars": "".join(chars[i0:]), "starts": [round(s - t0, 3) for s in old["starts"][i0:]],
                        "ends": [round(e - t0, 3) for e in old["ends"][i0:]], "caption": MARKS.sub("", "".join(chars[i0:]))}
    vo_path.write_text(json.dumps(out, ensure_ascii=False))
    print(ch, len(out), "lines", sum(1 for l in lines if l.get("reuse_ar") and lang == "ar"), "kept from v2")
