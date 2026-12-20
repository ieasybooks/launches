from pathlib import Path
from io import BytesIO
from PIL import Image
from base64 import b64encode
from render import OUT, COVER
from timing import DURATION


def inline(b):
    return b64encode(b).decode("ascii")


def assemble():
    buf = BytesIO()
    Image.open(COVER).resize((576, 720), Image.Resampling.LANCZOS).save(
        buf, format="JPEG", quality=94, subsampling=0
    )
    html = (
        Path("watch.html")
        .read_text()
        .replace("{{SOURCE}}", inline(OUT.read_bytes()))
        .replace("{{POSTER}}", inline(buf.getvalue()))
        .replace("{{SECONDS}}", str(int(DURATION)))
        .replace("{{LENGTH}}", f"{int(DURATION) // 60}:{int(DURATION) % 60:02d}")
    )
    Path("out/watch.html").write_text(html)
    print("Offline player", len(html), "bytes")


if __name__ == "__main__":
    assemble()
