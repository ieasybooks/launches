"""Caption phrases follow speech boundaries. Expand neither acronyms nor the spoken URL."""

import json
from pathlib import Path

# Pair the first word in the new caption with its index in the narrated line.
# The English voice spells out OCR, GPU, PDF and CPU letter by letter.
BREAKS = {
    "ar": {
        "brand": [(2, 2), (8, 8)],
        "layout": [(2, 2)],
        "types": [(5, 5)],
        "network": [(6, 6)],
        "text": [(5, 5)],
        "test": [(5, 5), (8, 8)],
        "score": [(5, 5), (13, 13)],
        "line": [(3, 3)],
        "export": [(6, 6)],
        "models": [(5, 5)],
        "web": [(5, 5)],
    },
    "en": {
        "brand": [(5, 7)],
        "layout": [(6, 6)],
        "types": [(8, 8)],
        "network": [(7, 7)],
        "text": [(4, 4)],
        "test": [(4, 4), (10, 10)],
        "score": [(5, 5), (11, 11)],
        "line": [(4, 6)],
        "export": [(7, 9)],
        "models": [(6, 6)],
        "web": [(7, 7)],
    },
}


def stamp(s):
    m, ms = divmod(round(s * 1000), 1000)
    return f"00:{m // 60:02d}:{m % 60:02d}.{ms:03d}"


def captions(lang):
    data = json.loads(Path(f"data/script-{lang}.json").read_text())
    times = json.loads(Path(f"data/timing-{lang}.json").read_text())["lines"]
    words = json.loads(Path(f"data/words-{lang}.json").read_text())
    out = []
    for clip, line in zip(data["clips"], times, strict=True):
        key = clip["id"]
        assert key == line["id"]
        caption = clip["caption"].split()
        split = BREAKS[lang].get(key, [])
        points = (
            [(0, line["start"])]
            + [(n, line["start"] + words[key][i]) for n, i in split]
            + [(len(caption), line["end"])]
        )
        for (a, s), (b, e) in zip(points, points[1:]):
            value = " ".join(caption[a:b])
            if e - s < 1.0 or len(value) > 55:
                print(f"{key}: {e - s:.2f}s {value}")
            assert s < e and value
            out.append(f"{stamp(s)} --> {stamp(e)}\n{value}")
    Path("out").mkdir(exist_ok=True)
    Path(f"out/waraqa-{lang}.vtt").write_text("WEBVTT\n\n" + "\n\n".join(out) + "\n")
    Path(f"out/waraqa-{lang}.srt").write_text(
        "\n\n".join(f"{i}\n" + s[:29].replace(".", ",") + s[29:] for i, s in enumerate(out, 1)) + "\n"
    )


if __name__ == "__main__":
    for lang in ("ar", "en"):
        captions(lang)
