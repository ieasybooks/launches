"""A personal مشايخ film's phone captures, from capture/raw/ to public/capture/ (spec.ts: shots).

usage: uv run -q --with pillow --with numpy python -I scripts/personal/phones.py <speaker id>

Android: android-m<id>-{media,playing,clip,share}.png as captured (capture/android/run.sh with FAQIEH_M; the page's
comment preview is the film's own, rewritten in the app). The lock screen's large clock is the phone's real time, so
the approved generic lock screen's top (status bar, 9:41 and the date, above the media card) is laid over this one's:
the same phone, wallpaper and layout; only the media card below it (his lesson) is this capture's own. The iOS
capture is published by capture/ios/patch_comments.py … -m<id> (public/capture/ios-media-film-m<id>.png)."""
import shutil, sys, pathlib
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW, PUB = ROOT / "capture/raw", ROOT / "public/capture"
sid = sys.argv[1]
tag = f"android-m{sid}"
for name in ["media", "playing", "clip", "share"]:
    shutil.copy2(RAW / f"{tag}-{name}.png", PUB / f"{tag}-{name}.png")
    print("published", f"{tag}-{name}.png")

lock = Image.open(RAW / f"{tag}-lock.png").convert("RGB")
generic = Image.open(PUB / "android-m-lock.png").convert("RGB")
assert lock.size == generic.size, (lock.size, generic.size)
a, g = np.asarray(lock, dtype=np.int16), np.asarray(generic, dtype=np.int16)
# the media card starts 534 px down on every lesson's lock screen (the same phone and layout; a card's artwork can
# match the wallpaper too closely to find its edge from the pixels), so the top 522 px are replaced
diff = np.abs(a - g).max(axis=2) > 24
card = 534
cut = card - 12
# the seam: just above the cut the two must agree (the status bar, clock and date above it are replaced whole)
seam = diff[cut - 40:cut].mean()
print(f"media card at y={card}; the top {cut} px taken from the approved lock screen (seam differences {seam:.4%})")
if seam > 0.001:
    sys.exit("the lock screens differ at the seam: check the capture")
out = lock.copy()
out.paste(generic.crop((0, 0, lock.width, cut)), (0, 0))
out.save(PUB / f"{tag}-lock.png")
print("published", f"{tag}-lock.png")
