"""Puts the film's comment into the iOS media capture, where the app showed a real viewer's.

    node capture/ios/render_comment.mjs /ar/media/52633
    uv run --with pillow --with numpy python capture/ios/patch_comments.py [capture/raw/ios-media.png] [lang]

For another language (render_comment.mjs /en/media/…): patch_comments.py capture/raw/ios-media-en.png en, which uses
ios-comment-{before,after}-en.png and writes public/capture/ios-media-film-en.png.

Finds the published preview (ios-comment-before.png, WebKit at the app's size) in the capture by exhaustive
matching, refuses a poor match, and pastes the rewritten preview (ios-comment-after.png) over it. Writes
public/capture/ios-media-film.png, which the films use; the capture itself is left as it was.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "capture" / "raw"
shot = Path(sys.argv[1]) if len(sys.argv) > 1 else RAW / "ios-media.png"
sfx = ("" if len(sys.argv) < 3 or sys.argv[2] == "ar" else f"-{sys.argv[2]}") + (sys.argv[3] if len(sys.argv) > 3 else "")  # e.g. -m: the مشايخ film
before = Image.open(RAW / f"ios-comment-before{sfx}.png").convert("RGB")
after = Image.open(RAW / f"ios-comment-after{sfx}.png").convert("RGB")
capture = Image.open(shot).convert("RGB")
assert before.size == after.size, (before.size, after.size)


def grey(im, k=1):
    g = np.asarray(im.convert("L"), dtype=np.float32)
    return g[::k, ::k]


# coarse search at 1/4 scale over the whole capture, then exact search around the best coarse hit
def search(cap, tpl, ys, xs):
    th, tw = tpl.shape
    best = (1e9, 0, 0)
    for y in ys:
        for x in xs:
            if y < 0 or x < 0 or y + th > cap.shape[0] or x + tw > cap.shape[1]:
                continue
            err = float(np.mean(np.abs(cap[y:y + th, x:x + tw] - tpl)))
            if err < best[0]:
                best = (err, y, x)
    return best


k = 4
cap4, tpl4 = grey(capture, k), grey(before, k)
err, y4, x4 = search(cap4, tpl4, range(0, cap4.shape[0] - tpl4.shape[0]), range(0, cap4.shape[1] - tpl4.shape[1] + 1))
cap1, tpl1 = grey(capture), grey(before)
err, y, x = search(cap1, tpl1, range(y4 * k - 8, y4 * k + 9), range(x4 * k - 8, x4 * k + 9))
print(f"preview at ({x}, {y}) size {before.size}, mean difference {err:.2f}")
if err > 12:
    sys.exit(f"no confident match (mean difference {err:.2f}): the preview may have moved or changed; check the capture")
capture.paste(after, (x, y))
out = ROOT / "public" / "capture" / f"ios-media-film{sfx}.png"
capture.save(out)
print(out)
