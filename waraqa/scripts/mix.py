"""Assemble sample-accurate synchronized audio, scene cues and caption tracks."""

import json, math, re, subprocess
from pathlib import Path
import numpy as np
from captions import captions

RATE = 48000
FPS = 30
OUT = Path("out")
OUT.mkdir(exist_ok=True)
# Seconds of additional space for page turns, around a continuous performance.
BREATH = dict(
    mark=0.28,
    brand=0.33,
    network=0.15,
    test=0.22,
    score=0.18,
    size=0.16,
    export=0.14,
    code=0.28,
    models=0.12,
    web=0.30,
)
# Per-clip loudness trim (dB) and language-specific inner pauses (seconds into clip, extra silence).
TRIM = dict(choose=1.5)
INNER = {"ar": {"page": (1.22, 0.28)}}
# Cues reference the first character of the spoken word, indexed from zero.
WORDS = {
    "ring": ("mark", 2, 2),
    "thousand": ("hook", 4, 3),
    "keep": ("hook", 9, 8),
    "name": ("brand", 1, 1),
    "modern": ("brand", 7, 9),
    "classic": ("brand", 9, 11),
    "turn": ("layout", 6, 5),
    "body": ("types", 1, 3),
    "gloss": ("types", 3, 5),
    "notes": ("types", 4, 7),
    "verse": ("types", 5, 9),
    "ctc": ("network", 4, 4),
    "bidi": ("network", 6, 8),
    "find": ("text", 3, 2),
    "vowels": ("text", 5, 6),
    "glyph": ("text", 7, 10),
    "loops": ("local", 4, 4),
    "four": ("test", 6, 5),
    "half": ("score", 5, 5),
    "one": ("score", 13, 12),
    "small": ("size", 6, 5),
    "ms": ("line", 6, 10),
    "sec": ("page", 3, 3),
    "pdf": ("export", 3, 5),
    "docx": ("export", 7, 10),
    "epub": ("export", 10, 14),
    "python": ("code", 3, 3),
    "rust": ("code", 5, 5),
    "git": ("models", 4, 5),
    "hf": ("models", 7, 10),
    "url": ("web", 6, 8),
    "click": ("choose", 1, 1),
    "free": ("choose", 2, 2),
}


def read(path):
    return np.frombuffer(
        subprocess.check_output(
            ["ffmpeg", "-v", "error", "-i", str(path), "-ar", str(RATE), "-ac", "1", "-f", "f32le", "-"]
        ),
        np.float32,
    )


def write(path, a):
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-f",
            "f32le",
            "-ar",
            str(RATE),
            "-ac",
            str(a.shape[1] if a.ndim > 1 else 1),
            "-i",
            "-",
            "-c:a",
            "pcm_s24le",
            str(path),
        ],
        input=a.astype("f").tobytes(),
        check=True,
    )


def mix(lang):
    work = Path("audio/vo_clean") / lang
    clips = json.loads((work / "clips.json").read_text())
    script = json.loads(Path(f"data/script-{lang}.json").read_text())["clips"]
    main = []
    cue = {}
    samples = 0
    word_times = {}
    lines = []
    for c in script:
        k = c["id"]
        v = clips[k]
        assert "".join(v["chars"]) == c["text"]
        silence = round(BREATH.get(k, 0) * RATE)
        samples += silence
        cue[k] = round(samples / RATE, 4)
        a = read(work / f"{k}.wav") * 10 ** ((v["gain_db"] + TRIM.get(k, 0)) / 20)
        starts = v["starts"]
        if k in INNER.get(lang, {}):
            at, extra = INNER[lang][k]
            s = round(at * RATE)
            a = np.concatenate([a[:s], np.zeros(round(extra * RATE)), a[s:]])
            starts = [x + extra if x >= at else x for x in starts]
        main.extend([np.zeros(silence), a])
        words = [starts[m.start()] for m in re.finditer(r"\S+", c["text"])]
        word_times[k] = words
        for key, (line, i, j) in WORDS.items():
            if k == line:
                cue[key] = round(cue[k] + words[i if lang == "ar" else j], 4)
        samples += len(a)
        lines.append(
            {"id": k, "start": cue[k], "end": round(samples / RATE, 5), "duration": round(len(a) / RATE, 5)}
        )
    frames = math.ceil((samples / RATE + 2.15) * FPS)
    n = frames * RATE // FPS
    voice = np.pad(np.concatenate(main), (0, n - samples))
    write(OUT / f"voice-{lang}.wav", voice)
    stereo = np.column_stack((voice, voice))
    events = []

    def fx(t, name, gain=0.20, pan=0):
        s = round(t * RATE)
        a = read(f"public/audio/sfx/{name}.wav")
        stereo[s : s + len(a)] += a[:, None] * gain * np.array([1 - pan, 1 + pan])
        events.append(dict(at=round(t, 3), name=name, gain=gain))

    fx(0.06, "paper", 0.23)
    for spec in (
        ("ring", "tap", -0.06, 0.22),
        ("thousand", "page", -0.40, 0.32),
        ("keep", "card", -0.08, 0.18),
        ("brand", "whoosh", -0.68, 0.16),
        ("name", "thud", -0.20, 0.26),
        ("modern", "paper", -0.23, 0.15),
        ("layout", "page", -0.45, 0.30),
        ("turn", "swipe", -0.10, 0.20),
        ("body", "card", -0.14, 0.16),
        ("gloss", "card", -0.12, 0.15),
        ("notes", "card", -0.12, 0.14),
        ("verse", "zip", -0.02, 0.11),
        ("network", "whoosh", -0.68, 0.16),
        ("ctc", "swipe", -0.12, 0.13),
        ("bidi", "tap", -0.06, 0.24),
        ("text", "paper", -0.36, 0.19),
        ("find", "ui_click", 0, 0.35),
        ("vowels", "paper", -0.75, 0.12),
        ("glyph", "card", -0.15, 0.17),
        ("local", "swipe", -0.22, 0.15),
        ("loops", "tap", 0, 0.16),
        ("test", "page", -0.45, 0.32),
        ("four", "thud", -0.13, 0.28),
        ("score", "swipe", -0.12, 0.18),
        ("half", "card", -0.50, 0.25),
        ("one", "card", -0.50, 0.25),
        ("size", "whoosh", -0.68, 0.15),
        ("small", "thud", -0.28, 0.23),
        ("line", "zip", -0.16, 0.12),
        ("ms", "tap", -0.08, 0.20),
        ("page", "page", -0.45, 0.28),
        ("sec", "tap", -0.06, 0.24),
        ("export", "paper", -0.45, 0.22),
        ("pdf", "card", -0.15, 0.24),
        ("docx", "card", -0.15, 0.23),
        ("epub", "card", -0.17, 0.22),
        ("code", "swipe", -0.18, 0.16),
        ("rust", "tap", -0.15, 0.19),
        ("models", "paper", -0.12, 0.16),
        ("git", "card", -0.25, 0.15),
        ("hf", "card", -0.35, 0.17),
        ("web", "whoosh", -0.68, 0.16),
        ("url", "paper", -0.30, 0.18),
        ("click", "ui_click", -0.04, 0.55),
        ("free", "thud", -0.19, 0.24),
    ):
        key, name, offset, gain = spec
        fx(cue[key] + offset, name, gain)
    for i in range(12):
        fx(cue["code"] + 0.22 + 0.088 * i, f"key{i % 4}", 0.18, 0.06)
    for i in range(7):
        fx(cue["test"] + 0.24 + 0.143 * i, "ui_click", 0.26, (i - 3) / 12)
    write(f"public/audio/{lang}.wav", stereo)
    Path(f"src/data/{lang}.json").write_text(json.dumps(dict(fps=FPS, frames=frames, cue=cue), indent=2) + "\n")
    Path(f"data/timing-{lang}.json").write_text(
        json.dumps(
            dict(
                language=lang,
                lines=lines,
                effects=sorted(events, key=lambda x: x["at"]),
                speech_clips_seconds=round(sum(i["duration"] for i in lines), 5),
                seconds=frames / FPS,
            ),
            indent=2,
        )
        + "\n"
    )
    Path(f"data/words-{lang}.json").write_text(json.dumps(word_times, indent=2) + "\n")
    captions(lang)
    print(lang, frames, frames / FPS, "seconds", len(events), "effects")


for language in ("en", "ar"):
    mix(language)
