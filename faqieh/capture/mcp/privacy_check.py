"""Flags frames where a region that must stay empty (where private things would be) is not uniform.
usage: privacy_check.py <take-dir> x0,y0,x1,y1 [...]   (CSS px; frames are 2x)"""
import json, sys
from pathlib import Path
from PIL import Image, ImageStat
d = Path(sys.argv[1]); boxes = [tuple(int(v) * 2 for v in b.split(",")) for b in sys.argv[2:]]
tl = json.load(open(d / "timeline.json"))["frames"]
bad = []
for fr in tl:
    im = Image.open(d / fr["f"]).convert("L")
    for b in boxes:
        st = ImageStat.Stat(im.crop(b))
        if st.extrema[0][1] - st.extrema[0][0] > 24:
            bad.append((round(fr["t"], 2), fr["f"], b)); break
print(f"{len(tl)} frames checked, {len(bad)} with content in a private region")
for x in bad[:40]: print(x)
