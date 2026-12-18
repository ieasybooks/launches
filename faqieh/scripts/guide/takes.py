"""The guide film's takes into footage (run where the raw takes are, main-pc): capture/raw/web-<take>.mkv (lossless
4:2:0 H.264 from grab.py, 2880 × 1800, 60 fps) from 2 s before its first mark to its end → public/guide/<take>.mp4
(CRF 14), and every take's marks → src/data/guide-takes.json: take seconds, the box of what each step is about and the
point the pointer went to (CSS px; the footage is CSS × dpr), and the typed letters' times (keys).

usage: python3 scripts/guide/takes.py <take> [<take> …]      (e.g. search-ar lesson-ar; updates the json in place)"""
import json, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "public/guide"
OUT.mkdir(parents=True, exist_ok=True)
DATA = ROOT / "src/data/guide-takes.json"
data = json.loads(DATA.read_text()) if DATA.exists() else {}

for take in sys.argv[1:]:
    raw = ROOT / f"capture/raw/web-{take}.mkv"
    start = float((ROOT / f"capture/raw/web-{take}-start.txt").read_text().split()[0])
    m = json.loads((ROOT / f"capture/raw/web-{take}-marks.json").read_text())
    dpr = m.get("dpr", 2)
    first = next(x for x in m["marks"] if x["name"] != "start")
    t0 = max(0.0, first["t"] - start - 2.0)
    out = OUT / f"{take}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t0:.3f}", "-i", str(raw), "-an", "-c:v", "libx264", "-crf", "14", "-preset", "slow",
                    "-pix_fmt", "yuv420p", "-r", "60", "-movflags", "+faststart", str(out)], check=True)
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)]).decode())
    marks, keys = [], []
    for x in m["marks"]:
        t = round(x["t"] - start - t0, 3)
        if t < 0:
            continue
        if "-k" in x["name"] and x["name"].rsplit("-k", 1)[1].isdigit():
            keys.append(t)
            continue
        e = {"name": x["name"], "t": t}
        b = x.get("box")
        if b:
            e["box"] = [round(b["x"], 1), round(b["y"], 1), round(b["w"], 1), round(b["h"], 1)]
        for k in ("x", "y", "dy", "lessonTime"):
            if x.get(k) is not None:
                e[k] = round(x[k], 2)
        marks.append(e)
    data[take] = {"file": f"guide/{take}.mp4", "duration": round(dur, 3), "dpr": dpr, "marks": marks, "keys": keys}
    print(take, round(dur, 2), "s,", len(marks), "marks,", len(keys), "keys")
DATA.write_text(json.dumps(data, ensure_ascii=False, indent=1))
