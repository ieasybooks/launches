"""The wide layout of the 12-second film. All contacts share the original clock."""

import subprocess as sp
from math import pi, sin
from pathlib import Path

import stage
from ink import fade, mix, out, sk, sm, snap, step, text, texture, topil, tx
from render import OUT, opt
from timing import CLOSE, COMMIT, DURATION, FPS, SPACE_PROMPT

W, H = 1920, 1080
DX, DY = 55, -260  # Keep the browser and keys together at their native scale.
RIGHT = 1430
MID = W // 2
LINE_Y = 439
LINE_SCALE = 1.22
FINISH = (MID - DX, LINE_Y - DY, LINE_SCALE)
WIDE = Path("out/Yoomly-12s-Landscape.mp4")
POSTER = WIDE.with_suffix(".png")


def instructions(c, t):
    # The benefit wraps across two lines, with one-line prompts in the same space.
    leave = sm(t, SPACE_PROMPT - 0.16, SPACE_PROMPT + 0.003)
    if leave < 1:
        with fade(c, 1 - leave):
            for line, y in (("اكتب بالعربي", 548), ("بكيبورد إنجليزي", 681)):
                text(c, line, RIGHT, y - 14 * leave, 99, stage.CREAM, "n")
    if t >= SPACE_PROMPT - 0.032:
        with tx(c, RIGHT, 600, 1.18), tx(c, -stage.X, -259):
            stage.headline(c, t, intro=False)


def end_card(c, t):
    with tx(c, MID, LINE_Y, LINE_SCALE), tx(c, -stage.X, -550):
        stage.arrow(c, t)
    # Use the same wordmark and closing message as the portrait version.
    show = out(t, CLOSE + 0.795, CLOSE + 1.29)
    free = out(t, CLOSE + 0.96, CLOSE + 1.47)
    text(c, "yoom.ly", MID, 691 + 22 * (1 - show), 130, stage.CREAM, "i", opacity=show)
    text(
        c,
        "مجانًا وبدون تسجيل",
        MID,
        862 + 18 * (1 - free),
        79,
        stage.CREAM,
        "n",
        opacity=free,
    )


def frame(c, t, poster=False):
    texture(c, stage.ground(W, H))
    move = step(t, CLOSE + 0.067, CLOSE + 0.712)
    carry = sm(t, CLOSE + 0.053, CLOSE + 0.402)
    with tx(c, mix(RIGHT, MID, move) - stage.X, 0):
        # Lift the mark clear of the Arabic word as they pass each other.
        stage.titlemark(c, mix(361, 202, move) - 44 * sin(pi * move), 1.22)
    if carry < 1:
        instructions(c, 0 if poster else t)
    # Work in the original editor coordinates up to the last beat. The physical
    # keys and captured Arabic then share a new, centered destination.
    with tx(c, DX, DY):
        if carry < 1:
            with fade(c, 1 - carry):
                texture(c, stage.window_base())
                stage.editor(c, t)
        if t >= COMMIT:
            arrival = out(t, COMMIT - 0.021, COMMIT + 0.113)
            stage.arabic(c, t, arrival=arrival, carry=carry, finish=FINISH)
        stage.keys(c, t, finish=FINISH)
    if t >= CLOSE + 0.64:
        end_card(c, t)


def shot(t, *, poster=False):
    return snap(frame, t, poster=poster, w=W, h=H)


def render():
    if not OUT.exists():
        raise SystemExit(
            "First run python render.py to create the compact film and its AAC track."
        )
    Path("out").mkdir(exist_ok=True)
    temporary = WIDE.with_suffix(".partial.mp4")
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
        f"{W}x{H}",
        "-r",
        str(FPS),
        "-i",
        "pipe:0",
        "-i",
        str(OUT),
        *opt(temporary, copy_audio=True),
    ]
    with sp.Popen(cmd, stdin=sp.PIPE) as ff:
        for n in range(round(FPS * DURATION)):
            ff.stdin.write(
                shot(n / FPS).toarray(colorType=sk.ColorType.kBGRA_8888_ColorType).data
            )
            if n % FPS == FPS - 1:
                print(f"{(n + 1) // FPS} / {int(DURATION)} s", flush=True)
        ff.stdin.close()
        if ff.wait() != 0:
            raise RuntimeError("Landscape encoding failed")
    temporary.replace(WIDE)
    topil(shot(5.1, poster=True)).convert("RGB").save(POSTER, optimize=True)
    print(WIDE, WIDE.stat().st_size, "bytes")


if __name__ == "__main__":
    render()
