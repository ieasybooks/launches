"""Frame sweep of a rendered film around its moving moments: sweep.py <video.mp4> [fps] → out/draft/sweep.jpg"""
import json, subprocess, sys, pathlib
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent
video = sys.argv[1]
fps = sys.argv[2] if len(sys.argv) > 2 else "5"
T = json.loads((ROOT / "out/dbg/director-ar.json").read_text())["T"]
wins = [(T["name"] - 0.5, T["name"] + 1.0), (T["sheikh"] - 0.3, T["sheikh"] + 1.1), (T["post"] - 0.8, T["post"] + 1.4), (T["always"] - 1.4, T["always"] + 0.4),
        (T["step"] - 0.2, T["step"] + 0.9), (T["followed"] - 0.4, T["many"] + 0.3), (T["back"] - 0.5, T["back"] + 1.5), (T["around"] - 0.1, T["around"] + 1.6),
        (T["top"] - 0.3, T["top"] + 1.6), (T["play"] - 0.1, T["play"] + 0.7), (T["text"] - 0.1, T["text"] + 2.6), (T["nightWord"] - 0.3, T["nightWord"] + 1.1),
        (T["download"], T["download"] + 1.9), (T["search"] - 0.35, T["questions"] + 0.6), (T["resume"] - 0.3, T["resume"] + 0.4),
        (T["free"] - 0.8, T["free"] + 0.4), (T["cta"] - 0.4, T["cta"] + 1.5)]
out = ROOT / "out/draft/sweep"
out.mkdir(parents=True, exist_ok=True)
for f in out.glob("*.jpg"): f.unlink()
rows = []
for i, (a, b) in enumerate(wins):
    subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", video, "-vf", f"fps={fps},scale=180:-2,drawtext=text='%{{pts\\:hms}}':x=4:y=4:fontsize=14:fontcolor=red:box=1:boxcolor=white@0.7",
                    "-copyts", str(out / f"w{i:02d}-%03d.jpg")], check=True)
    rows.append(sorted(out.glob(f"w{i:02d}-*.jpg")))
w = max(len(r) for r in rows)
im0 = Image.open(rows[0][0])
sheet = Image.new("RGB", (w * im0.width, len(rows) * im0.height), "white")
for y, r in enumerate(rows):
    for x, p in enumerate(r):
        sheet.paste(Image.open(p), (x * im0.width, y * im0.height))
sheet.save(ROOT / "out/draft/sweep.jpg", quality=82)
print("out/draft/sweep.jpg", sheet.size)
