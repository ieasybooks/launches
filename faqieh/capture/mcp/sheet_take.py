"""Contact sheet of a take: frames at given seconds (from timeline.json), 3 per row at 640 px."""
import json, sys, bisect
from pathlib import Path
from PIL import Image, ImageDraw
d = Path(sys.argv[1]); out = sys.argv[2]; secs = [float(x) for x in sys.argv[3:]]
tl = json.load(open(d / "timeline.json"))["frames"]; ts = [f["t"] for f in tl]
W, H, cols = 640, 400, 3
rows = (len(secs) + cols - 1) // cols
sheet = Image.new("RGB", (cols * W, rows * (H + 18)), "white"); dr = ImageDraw.Draw(sheet)
for i, sec in enumerate(secs):
    k = max(0, bisect.bisect_right(ts, sec) - 1)
    im = Image.open(d / tl[k]["f"]).convert("RGB").resize((W, H))
    x, y = (i % cols) * W, (i // cols) * (H + 18)
    sheet.paste(im, (x, y + 18)); dr.text((x + 4, y + 3), f"{sec:.1f}s", fill="red")
sheet.save(out, quality=85)
