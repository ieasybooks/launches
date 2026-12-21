"""Check and compress the film covers at their original dimensions, then package the PNGs."""

from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

from PIL import Image
from qa_stories import SIZES
from story_audio import EDIT

OUT = Path(__file__).resolve().parents[1] / "out"
LIMIT = 2_000_000


def pack_image(path, size):
    with Image.open(path) as image:
        assert image.format == "PNG" and image.mode == "RGB" and image.size == size, path
        image.load()
        buffer = BytesIO()
        image.save(buffer, format="PNG", compress_level=9)
        if buffer.tell() > LIMIT:
            # For grainy photos, round red and blue by at most one level out of 255.
            rounded = [round(n / 3) * 3 for n in range(256)]
            rgb = image.point(rounded + list(range(256)) + rounded)
            buffer = BytesIO()
            rgb.save(buffer, format="PNG", compress_level=9)
        assert buffer.tell() <= LIMIT, path
    path.write_bytes(buffer.getvalue())
    print(path.name, size, buffer.tell(), "bytes")


if __name__ == "__main__":
    covers = []
    for film in ("launch", *EDIT):
        for lang in ("ar", "en"):
            for shape, size in SIZES.items():
                if film == "launch" and shape == "4x5":
                    continue
                cover = OUT / "thumbnails" / f"mofied-{film}-{lang}-{shape}.png"
                pack_image(cover, size)
                covers.append(cover)
    archive = OUT / "mofied-thumbnails.zip"
    with ZipFile(archive, "w") as package:
        for cover in covers:
            package.write(cover, cover.name)
    print("Packaged", len(covers), "thumbnails in", archive)
