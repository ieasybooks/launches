"""Bundle just the sources and assets needed to repeat the edit."""

from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED


def package():
    out = Path("out/Yoomly-12s-Studio-All-Formats.zip")
    out.parent.mkdir(exist_ok=True)
    paths = [
        Path(f)
        for f in (".gitignore", "watch.html", "env.sh", "requirements.txt", "README.md")
    ]
    paths.extend(sorted(Path(".").glob("*.py")))
    for directory in ("art", "notices"):
        paths.extend(sorted(p for p in Path(directory).rglob("*") if p.is_file()))
    with ZipFile(out, "w", compression=ZIP_DEFLATED, compresslevel=7) as z:
        for p in paths:
            z.write(p, Path("studio") / p)
    with ZipFile(out) as z:
        assert z.testzip() is None
        print(
            len(z.namelist()), "source files and assets.", out.stat().st_size, "bytes"
        )


if __name__ == "__main__":
    package()
