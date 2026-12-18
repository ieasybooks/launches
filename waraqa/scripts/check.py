"""Check encoded streams and extract review frames *from the delivered MP4s*."""

import hashlib, json, subprocess, sys
from fractions import Fraction
from pathlib import Path
from PIL import Image, ImageDraw

names = sys.argv[1:] or ["ar-16x9", "en-16x9", "ar-9x16", "en-9x16"]
for name in names:
    lang, aspect = name.split("-")
    portrait = aspect == "9x16"
    path = Path(f"out/waraqa-{name}.mp4")
    out = Path(f"out/qa/{name}")
    out.mkdir(parents=True, exist_ok=True)
    tl = json.loads(Path(f"src/data/{lang}.json").read_text())
    c = tl["cue"]
    streams = json.loads(
        subprocess.check_output(["ffprobe", "-v", "error", "-of", "json", "-show_streams", path])
    )["streams"]
    vid, aud = streams
    assert (vid["width"], vid["height"]) == ((1080, 1920) if portrait else (1920, 1080))
    assert (
        vid["codec_name"] == "h264"
        and vid["pix_fmt"] == "yuv420p"
        and vid["color_space"] == "bt709"
        and vid["color_primaries"] == "bt709"
        and vid["color_transfer"] == "bt709"
    )
    assert Fraction(vid["avg_frame_rate"]) == tl["fps"] and int(vid["nb_frames"]) == tl["frames"]
    assert abs(float(aud["duration"]) - float(vid["duration"])) < 1 / tl["fps"]
    assert aud["codec_name"] == "aac" and aud["sample_rate"] == "48000" and aud["channels"] == 2
    assert aud["tags"]["language"] == ("ara" if lang == "ar" else "eng")
    samples = [
        c["ring"] + 0.47,
        c["brand"] - 0.45,
        c["layout"] - 0.46,
        c["turn"] - 0.61,
        c["network"] - 0.48,
        c["text"] - 0.47,
        c["local"] - 0.45,
        c["test"] - 0.44,
        c["score"] - 0.51,
        c["size"] - 0.58,
        c["line"] - 0.6,
        c["page"] - 0.49,
        c["export"] - 0.5,
        c["code"] - 0.45,
        c["web"] - 0.51,
        float(vid["duration"]) - 0.65,
    ]
    frames = [round(t * tl["fps"]) for t in samples]
    selector = "+".join(f"eq(n\\,{i})" for i in frames)
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-threads",
            "3",
            "-i",
            path,
            "-vf",
            f"select={selector}",
            "-fps_mode",
            "vfr",
            "-threads",
            "2",
            "-compression_level",
            "2",
            out / "%02d.png",
        ],
        check=True,
    )
    cols = 4 if portrait else 3
    x, y = (324, 576) if portrait else (560, 315)
    canvas = Image.new("RGB", ((x + 8) * cols + 8, (y + 33) * ((len(samples) + cols - 1) // cols) + 8), "#062b27")
    pen = ImageDraw.Draw(canvas)
    for i, n in enumerate(frames):
        ox = 8 + (i % cols) * (x + 8)
        oy = 8 + (i // cols) * (y + 33)
        with Image.open(out / f"{i + 1:02}.png") as still:
            canvas.paste(still.convert("RGB").resize((x, y), Image.Resampling.LANCZOS), (ox, oy))
        pen.text((ox + 3, oy + y + 5), f"{name}     {n / tl['fps']:.2f}s", fill="#f8ecd0")
    canvas.save(f"out/contact-{name}.jpg", quality=94)
    details = {
        "filename": path.name,
        "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        "seconds": float(vid["duration"]),
        "audio_seconds": float(aud["duration"]),
        "frames": tl["frames"],
        "dimensions": [vid["width"], vid["height"]],
        "fps": tl["fps"],
        "stills": frames,
    }
    (out / "streams.json").write_text(json.dumps(details, indent=2) + "\n")
    print(details, flush=True)
