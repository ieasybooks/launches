"""Render one take in portrait and 4:5. Both files are progressive H.264."""

import hashlib
import subprocess as sp
from pathlib import Path

from stage import cover, frame, sk, snap, topil
from taps import mix
from timing import DURATION, FPS

OUT = Path("out/Yoomly-12s.mp4")
REEL = Path("out/Yoomly-12s-Vertical.mp4")
COVER = Path("out/Yoomly-12s.png")
TAGS = (
    "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1"
)


def opt(path, *, copy_audio=False):
    return [
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-vf",
        ("crop=1080:1350:0:285," if path == OUT else "")
        + "scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p,setsar=1",
        "-c:v",
        "libx264",
        "-threads",
        "2",
        "-preset",
        "slow",
        "-crf",
        "17.5",
        "-g",
        "450",
        "-profile:v",
        "high",
        "-level:v",
        "4.2",
        "-colorspace",
        "bt709",
        "-color_trc",
        "bt709",
        "-color_primaries",
        "bt709",
        "-bsf:v",
        TAGS,
        *(
            ["-c:a", "copy"]
            if copy_audio
            else ["-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2"]
        ),
        "-movflags",
        "+faststart",
        "-metadata",
        "title=يُملي · اكتب بالعربي بكيبورد إنجليزي",
        "-metadata",
        "artist=Yoom.ly",
        "-metadata:s:a:0",
        "language=ara",
        str(path),
    ]


def render():
    Path("out").mkdir(exist_ok=True)
    mix()
    poster = topil(snap(cover)).convert("RGB")
    poster.save(REEL.with_suffix(".png"), optimize=True)
    poster.crop((0, 285, 1080, 1635)).save(COVER, optimize=True)
    cmd = [
        "ffmpeg",
        "-nostdin",
        "-v",
        "error",
        "-y",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "bgra",
        "-s",
        "1080x1920",
        "-r",
        str(FPS),
        "-i",
        "pipe:0",
        "-i",
        "out/Mix.wav",
        *opt(OUT),
        *opt(REEL),
    ]
    with sp.Popen(cmd, stdin=sp.PIPE) as ff:
        for n in range(round(FPS * DURATION)):
            ff.stdin.write(
                snap(frame, n / FPS)
                .toarray(colorType=sk.ColorType.kBGRA_8888_ColorType)
                .data
            )
        ff.stdin.close()
        assert ff.wait() == 0
    for f in (OUT, REEL):
        print(f, f.stat().st_size, "bytes", hashlib.sha256(f.read_bytes()).hexdigest())


if __name__ == "__main__":
    render()
