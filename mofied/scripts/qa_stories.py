"""Check the twelve release files, their caption tracks and the AAC audio used by Studio.
Pass --frames to run the original film's glitch and clipping scan on every export as well."""

import argparse
import hashlib
import json
import subprocess
import sys
from fractions import Fraction
from pathlib import Path
from zipfile import ZipFile

from story_audio import EDIT, OUT, PUBLIC, measure, stamp

SIZES = {"9x16": (1080, 1920), "4x5": (1080, 1350), "16x9": (1920, 1080)}
FPS = 60


def audio_hash(path):
    return subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(path),
            "-map",
            "0:a",
            "-c:a",
            "copy",
            "-f",
            "hash",
            "-hash",
            "sha256",
            "-",
        ]
    )


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def check_video(path, size, length, language, sound, scan_frames):
    probe = json.loads(
        subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-of", "json", str(path)])
    )
    video, audio = probe["streams"]
    frames = round(length * FPS)
    assert (video["width"], video["height"]) == size, path
    assert int(video["nb_frames"]) == frames and Fraction(video["r_frame_rate"]) == FPS, path
    assert video["codec_name"] == "h264" and video["pix_fmt"] == "yuv420p", path
    assert video["color_space"] == "bt709" and float(video["start_time"]) == 0, path
    assert abs(float(video["duration"]) - length) < 0.001, path
    assert abs(float(audio["duration"]) - length) < 0.025, path
    assert audio["codec_name"] == "aac" and audio["sample_rate"] == "48000" and audio["channels"] == 2, path
    assert audio["tags"]["language"] == language and abs(float(audio["start_time"])) < 0.005, path
    assert audio_hash(path) == sound, f"Stale audio: {path}"
    data = path.read_bytes()
    assert 0 < data.find(b"moov") < data.find(b"mdat"), path
    if scan_frames:
        subprocess.run([sys.executable, str(Path(__file__).with_name("qa_video.py")), str(path)], check=True)
    print("PASS", path.name, frames, "frames", flush=True)
    return {
        "file": path.name,
        "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
        "width": size[0],
        "height": size[1],
        "durationSeconds": length,
        "frames": frames,
        "language": language,
    }


def check_caption(path, edit, lang):
    sep = "." if path.suffix == ".vtt" else ","
    blocks = path.read_text().strip().split("\n\n")
    if sep == ".":
        assert blocks.pop(0) == "WEBVTT"
    last = 0
    for index, (block, cue) in enumerate(zip(blocks, edit["cues"], strict=True), 1):
        assert last <= cue["start"] < cue["end"] <= edit["length"], path
        last = cue["end"]
        lines = block.splitlines()
        if sep == ",":
            assert lines.pop(0) == str(index), path
        timing, *text = lines
        assert timing == stamp(cue["start"], sep) + " --> " + stamp(cue["end"], sep)
        assert 1 <= len(text) <= 2 and all(0 < len(row) <= 42 for row in text), (path, text)
        assert " ".join(text) == cue[lang], path
    return {"file": path.name, "sha256": digest(path), "cues": len(blocks)}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--frames", action="store_true", help="Check each frame and scan for audio clipping")
    parser.add_argument("--zip", action="store_true", help="Package the verified MP4s, captions and manifest")
    args = parser.parse_args()
    manifest = {"fps": FPS, "videos": [], "captions": []}
    for film, edit in EDIT.items():
        for lang, language in [("ar", "ara"), ("en", "eng")]:
            master = PUBLIC / f"{film}-{lang}.m4a"
            sound = audio_hash(master)
            lufs, peak = measure(master)
            assert abs(lufs + 14) <= 0.5 and peak <= -0.9, master
            for shape, size in SIZES.items():
                path = OUT / f"mofied-{film}-{lang}-{shape}.mp4"
                video = check_video(path, size, edit["length"], language, sound, args.frames)
                manifest["videos"].append(dict(video, loudnessLUFS=lufs, truePeakDBTP=peak))
            for ext in ("srt", "vtt"):
                path = OUT / f"mofied-{film}-{lang}.{ext}"
                manifest["captions"].append(check_caption(path, edit, lang))
    report = OUT / "delivery.json"
    report.write_text(json.dumps(manifest, indent=2) + "\n")
    print("Verified", len(manifest["videos"]), "videos and", len(manifest["captions"]), "caption files")
    if args.zip:
        archive = OUT.parent / "mofied-stories.zip"
        with ZipFile(archive, "w") as bundle:
            for item in manifest["videos"] + manifest["captions"]:
                bundle.write(OUT / item["file"], item["file"])
            bundle.write(report, report.name)
        print("Packaged", archive)
