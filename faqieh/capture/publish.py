"""Copy the captures the films use from capture/raw/ to public/capture/, and their element boxes to
src/data/capture.json (with a few colours sampled from the pixels, e.g. the search field's fill).

usage: uv run --with pillow python capture/publish.py"""
import json, pathlib, shutil
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW, PUB = ROOT / "capture/raw", ROOT / "public/capture"
SHOTS = [
    "home-desktop", "search-empty-desktop", "search-desktop", "media-4748-desktop",
    "media-notes-desktop", "media-bookmarks-desktop", "media-notebook-desktop", "media-audio-clip-desktop",
    "ios-home", "ios-search", "ios-media", "ios-myspace",
    "android-home", "android-search", "android-media", "android-myspace",
    "ios-media-en", "android-media-en",  # the English film's devices shot
    # the مشايخ film (draft 2): its lesson on the phones, the Android phone listening, locked, cutting and sharing
    "ios-m-media", "android-m-media", "android-m-playing", "android-m-lock", "android-m-clip", "android-m-share",
]
PUB.mkdir(parents=True, exist_ok=True)
data = {}
for shot in SHOTS:
    png = RAW / f"{shot}.png"
    if not png.exists():
        print("missing", shot)
        continue
    shutil.copy2(png, PUB / png.name)
    im = Image.open(png).convert("RGB")
    entry = {"src": f"capture/{png.name}", "px": list(im.size)}
    meta = RAW / f"{shot}.json"
    if meta.exists():
        m = json.loads(meta.read_text())
        entry.update(viewport=m["viewport"], scale=m["scale"], boxes=m["boxes"])
        # the search field's own fill, taken just inside its left end (clear of the placeholder and icon)
        if "input" in m["boxes"]:
            b, s = m["boxes"]["input"], m["scale"]
            entry["inputFill"] = "#%02x%02x%02x" % im.getpixel((int((b["x"] + 30) * s), int((b["y"] + b["h"] / 2) * s)))
    data[shot] = entry
(ROOT / "src/data").mkdir(parents=True, exist_ok=True)
(ROOT / "src/data/capture.json").write_text(json.dumps(data, ensure_ascii=False, indent=1))
print(len(data), "captures published")
