"""BT.709 H.264 picture and loudness-managed AAC stereo from the offline mix."""

import json, pathlib, subprocess, sys

for name in sys.argv[1:] or ["ar-16x9", "ar-9x16", "en-16x9", "en-9x16"]:
    lang, aspect = name.split("-")
    info = json.loads(pathlib.Path(f"src/data/{lang}.json").read_text())
    source = pathlib.Path("out/frames") / name
    n = info["frames"]
    missing = [i for i in range(n) if not (source / f"{i:05d}.jpg").is_file()]
    if missing:
        raise SystemExit(f"missing {len(missing)} frames for {name}, first {missing[0]}")
    temp = pathlib.Path("out") / f"{name}-picture.mp4"
    print("Encoding", name, flush=True)
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-threads",
            "2",
            "-framerate",
            str(info["fps"]),
            "-i",
            str(source / "%05d.jpg"),
            "-frames:v",
            str(n),
            "-an",
            "-vf",
            "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p",
            "-c:v",
            "libx264",
            "-crf",
            "15",
            "-preset",
            "veryfast",
            "-threads",
            "4",
            "-x264-params",
            "colorprim=bt709:transfer=bt709:colormatrix=bt709",
            "-bsf:v",
            "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1",
            "-colorspace",
            "bt709",
            "-color_trc",
            "bt709",
            "-color_primaries",
            "bt709",
            str(temp),
        ],
        check=True,
    )
    subprocess.run(
        [
            sys.executable,
            "scripts/finalize.py",
            str(temp),
            f"out/waraqa-{name}.mp4",
            "ورقة | قراءة الكتب العربية دون اتصال" if lang == "ar" else "Waraqa | Offline Arabic OCR",
            f"public/audio/{lang}.wav",
            {"ar": "ara", "en": "eng"}[lang],
        ],
        check=True,
    )
    temp.unlink()
