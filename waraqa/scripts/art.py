"""Offline paper stocks and two cutouts, all from the included scan and seeded noise."""

from PIL import Image, ImageFilter, ImageOps
import numpy as np
from pathlib import Path

p = Path("public")
scan = Image.open(p / "scans/al_ghayah_00230.png").convert("L")
for name, rect, scale in [("word", (522, 140, 597, 192), 16), ("line", (281, 139, 598, 197), 4)]:
    a = scan.crop(rect)
    a = a.resize((a.width * scale, a.height * scale), Image.Resampling.LANCZOS)
    a = a.filter(ImageFilter.GaussianBlur(0.47 * scale)).point(lambda i: max(0, min(255, 128 + (i - 131) * 3.5)))
    ink = Image.new("RGBA", a.size, (12, 56, 50))
    ink.putalpha(ImageOps.invert(a))
    ink.save(p / f"{name}.png")
rng = np.random.default_rng(410)
w = 1920
y, x = np.mgrid[-1 : 1 : complex(w), -1 : 1 : complex(w)].astype("f")
v = np.clip(0.55 * (x + 0.18) ** 2 + 0.46 * (y + 0.3) ** 2, 0, 1)
for dark in [True, False]:
    c1, c2 = ((12, 76, 68), (3, 38, 36)) if dark else ((255, 253, 242), (236, 226, 204))
    a = np.stack([c1[i] * (1 - v) + c2[i] * v for i in range(3)], axis=-1)
    noise = rng.normal(0, 2 if dark else 3, (w, w))
    for s in [6, 40, 160]:
        noise += np.asarray(
            Image.fromarray(rng.normal(0, 0.62, (w // s, w // s)).astype("f")).resize(
                (w, w), Image.Resampling.BICUBIC
            )
        )
    Image.fromarray((a + noise[:, :, None]).clip(0, 255).astype("uint8")).save(
        p / ("ink.jpg" if dark else "stock.jpg"), quality=91
    )
