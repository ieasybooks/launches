"""Compare an original ElevenLabs take or the final narration review with its script.

Use --assembled for the saved post-edit Scribe report (entirely offline).
Use --transcribe to request a fresh Scribe check of the edited narration.
"""

import difflib
import json
import re
import sys

from eleven import ROOT, stt

lang = sys.argv[1]
assembled = "--assembled" in sys.argv or "--transcribe" in sys.argv
code = {"ar": "ara", "en": "eng"}[lang]
review = ROOT / f"data/voice-qa-{lang}.json"


def norm(s):
    s = re.sub(r"[ً-ْٰـ]", "", s).lower()
    s = re.sub(r"[إأآ]", "ا", s).replace("ة", "ه").replace("ى", "ي")
    # Normalize spelling of product names, initialisms, spoken numbers.
    for spoken, written in {
        "ورقه": "waraqa",
        "o c r": "ocr",
        "c p u": "cpu",
        "g p u": "gpu",
        "p d f": "pdf",
        "twenty-four": "24",
        "one percent": "1%",
        "eighty": "80",
        "e-book": "ebook",
        "arabi dot tools, slash ocr": "arabi.tools/ocr",
        "واحد بالمئه": "1%",
        "واحد في المئه": "1%",
        "alghaya": "al-ghayah",
        "اربعه وعشرين ميغابايت": "24 ميجا بايت",
        "ثمانين": "80",
        "جيت هب": "github",
        "جيت هاب": "github",
        "هاغينغ فيس": "hugging face",
        "راست": "رست",
        "بايثون": "python",
        "رست": "rust",
        "الشفره": "الشيفره",
        "سبع": "7",
        "اربع": "4",
    }.items():
        s = s.replace(spoken, written)
    return re.findall(r"[ء-يa-z0-9]+", s)


if assembled:
    if "--transcribe" in sys.argv:
        result = stt(ROOT / f"out/voice-{lang}.wav", code)
        words = [word for word in result["words"] if word["type"] == "word"]
        gap = max(b["start"] - a["end"] for a, b in zip(words, words[1:]))
        review.write_text(
            json.dumps(
                {
                    "language": lang,
                    "source": "assembled narration, before effects",
                    "transcriber": "scribe_v1",
                    "first_word": words[0]["start"],
                    "last_word_end": words[-1]["end"],
                    "max_word_gap_seconds": round(gap, 3),
                    "transcript": result["text"],
                },
                indent=2,
                ensure_ascii=False,
            )
            + "\n"
        )
    heard = json.loads(review.read_text())["transcript"]
    clips = json.loads((ROOT / f"data/script-{lang}.json").read_text())["clips"]
    expected = " ".join(c["text"] for c in clips)
else:
    take = ROOT / f"audio/vo/{lang}/take.mp3"
    cache = take.with_suffix(".stt.json")
    if not cache.exists() or cache.stat().st_mtime < take.stat().st_mtime:
        cache.write_text(json.dumps(stt(take, code), ensure_ascii=False))
    heard = json.loads(cache.read_text())["text"]
    expected = json.loads(take.with_suffix(".json").read_text())["text"]

ref, hyp = norm(expected), norm(heard)
sm = difflib.SequenceMatcher(None, ref, hyp, autojunk=False)
print(f"{lang}: {len(ref)} normalized words, match {sm.ratio():.3f}")
for op, a, b, c, d in sm.get_opcodes():
    if op != "equal":
        print("  diff:", ref[a:b], hyp[c:d])
