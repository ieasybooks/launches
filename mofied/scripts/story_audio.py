"""Build the four final soundtracks, captions and the waveform from the same edit as Remotion.
Run from mofied with uv run --with numpy python scripts/story_audio.py. No API calls."""

import argparse
import json
import re
import subprocess
from functools import lru_cache
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / "audio/stories"
PUBLIC = ROOT / "public/stories"
OUT = ROOT / "out/stories"
OUT.mkdir(exist_ok=True, parents=True)
RATE = 48000
EDIT = json.loads((ROOT / "data/story-edit.json").read_text())
ORIGINALS = {"qanaah": PUBLIC / "qanaah.m4a", "iyad": PUBLIC / "iyad.wav"}


@lru_cache
def decode(path):
    pcm = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"]
    )
    return np.frombuffer(pcm, np.float32).astype(float)


def measure(path):
    log = subprocess.run(
        ["ffmpeg", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True,
        text=True,
        check=True,
    ).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1]), float(
        re.findall(r"Peak:\s+(-?[\d.]+) dBFS", log)[-1]
    )


def mix(film, lang, edit):
    track = np.zeros((round(edit["length"] * RATE), 2))

    def place(x, start, gain, pan=0, fades=(0.003, 0.012)):
        x = x.copy()
        a, b = (round(s * RATE) for s in fades)
        x[:a] *= np.linspace(0, 1, a)
        x[-b:] *= np.linspace(1, 0, b)
        i = round(start * RATE)
        assert i + len(x) <= len(track), (film, lang, start, len(x) / RATE)
        track[i : i + len(x)] += (x[:, None] * gain) * np.sqrt([1 - pan, 1 + pan])

    def sfx(name, t, peak, pan=0, length=None):
        path = (
            AUDIO / "foley" / f"{name}.mp3"
            if name in ("pour", "type")
            else ROOT / "public/audio/sfx" / f"{name}.wav"
        )
        x = decode(path)
        if length:
            x = x[: round(RATE * length)]
        place(x, t, peak / abs(x).max(), pan, (0.002, 0.04))

    prev = 0
    for line, start in edit["audio"].items():
        path = ORIGINALS.get(line, AUDIO / f"{film}-{lang}-{line}.mp3")
        x = decode(path)
        assert start >= prev, (line, start, prev)
        prev = start + len(x) / RATE
        place(x, start, 10 ** ((-20 - measure(path)[0]) / 20))

    room = decode(ROOT / "public/audio/sfx/room.wav")
    if film == "morning":
        cue = edit["audio"]
        place(room[: round(cue["qanaah"] * RATE)], 0, 0.22, fades=(0.1, 0.5))
        sfx("pour", 0.01, 0.11, -0.12)
        sfx("swipe", 1.87, 0.105, 0.1)
        sfx("flick", 2.76, 0.12, -0.15)
        sfx("flick", 3.36, 0.10, 0.15)
        sfx("swipe", cue["app"] - 0.45, 0.085)
        sfx("tap", cue["app"] + 1.1, 0.2)
        sfx("card", cue["app"] + 1.23, 0.06)
        # The speaker's entire recording plays on its own.
        return_at = cue["return"] - 0.02
        bed_frames = round((edit["length"] - return_at) * RATE)
        place(room[6 * RATE : 6 * RATE + bed_frames], return_at, 0.24, fades=(0.38, 1.1))
        sfx("wind", cue["return"] - 0.27, 0.065)
        sfx("paper", cue["tag"] - 0.19, 0.044)
    else:
        cues = edit["audio"]
        action = edit["actions"]
        # Keep the spoken memory clear. The typing leads into each complete message.
        place(room[: RATE * 14], cues["reason"] - 0.6, 0.12, fades=(0.38, 0.9))
        place(room[2 * RATE : 14 * RATE], 19.5, 0.1, fades=(0.9, 0.9))
        sfx("tap", action["pause"], 0.12)
        sfx("tap", action["share"], 0.2)
        sfx("swipe", action["share"] + 0.09, 0.066)
        sfx("tap", action["contact"], 0.17)
        sfx("paper", action["chat"] + 0.16, 0.08)
        sfx("type", cues["memory"] - 0.53, 0.1, -0.12, 0.48)
        sfx("card", cues["memory"], 0.08)
        sfx("type", cues["reveal"] - 0.45, 0.1, 0.09, 0.41)
        sfx("card", cues["reveal"], 0.08)
        sfx("whoosh", action["swap"] - 0.05, 0.045, 0.18)
        for offset in (0.42, 0.70, 1.0):
            sfx("card", action["swap"] + offset, 0.058, -0.05)
        sfx("tap", action["link"], 0.18)
        sfx("zip", action["link"] + 0.12, 0.055)
        sfx("swipe", cues["close"] + 0.05, 0.032)
        sfx("paper", cues["share"] - 0.17, 0.06)
    wav = OUT / f"{film}-{lang}.wav"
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
            "2",
            "-i",
            "-",
            "-c:a",
            "pcm_s24le",
            str(wav),
        ],
        input=track.astype(np.float32).tobytes(),
        check=True,
    )
    target = PUBLIC / f"{film}-{lang}.m4a"
    gain = -14 - measure(wav)[0]
    chain = (
        f"volume={gain}dB,aresample=192000,alimiter=limit=0.77:attack=4:release=80:level=0:latency=1,"
        f"aresample=48000,apad,atrim=end_sample={len(track)}"
    )
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-af", chain, "-c:a", "aac", "-b:a", "256k", str(target)],
        check=True,
    )
    lufs, peak = measure(target)
    print(target.name, lufs, "LUFS", peak, "dBTP")
    assert abs(lufs + 14) <= 0.5 and peak <= -0.9, (target, lufs, peak)
    wav.unlink()


def stamp(s, sep):
    mins, ms = divmod(round(s * 1000), 60000)
    sec, milli = divmod(ms, 1000)
    return f"00:{mins:02d}:{sec:02d}{sep}{milli:03d}"


def captions(film, lang, edit):
    for ext, sep in [("srt", ","), ("vtt", ".")]:
        lines = [] if ext == "srt" else ["WEBVTT", ""]
        last = 0
        for i, cue in enumerate(edit["cues"], 1):
            assert last <= cue["start"] < cue["end"] <= edit["length"]
            last = cue["end"]
            if ext == "srt":
                lines.append(str(i))
            text = cue[lang]
            if phrase := cue.get("wrapBefore", {}).get(lang):
                head, split, tail = text.partition(" " + phrase)
                assert split, (film, lang, phrase)
                text = head + "\n" + phrase + tail
            lines += [stamp(cue["start"], sep) + " --> " + stamp(last, sep), text, ""]
        (OUT / f"mofied-{film}-{lang}.{ext}").write_text("\n".join(lines) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--captions-only", action="store_true", help="Keep the current audio masters and waveform")
    args = parser.parse_args()
    if not args.captions_only:
        levels = np.array([np.sqrt(np.mean(s**2)) for s in np.array_split(decode(ORIGINALS["qanaah"]), 118)])
        bars = np.rint(100 * np.sqrt(levels / max(levels))).astype(int)
        (ROOT / "src/data/qanaah-wave.json").write_text(json.dumps(bars.tolist()) + "\n")
    for film, edit in EDIT.items():
        for lang in ("ar", "en"):
            captions(film, lang, edit)
            if not args.captions_only:
                mix(film, lang, edit)
