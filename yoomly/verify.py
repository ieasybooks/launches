"""Decode each export, check the key moments, then exercise the local player."""

import base64, hashlib, json, subprocess as sp
from pathlib import Path
import numpy as np
from playwright.sync_api import sync_playwright
from timing import (
    FPS,
    DURATION,
    WORD,
    COMMIT,
    TOAST,
    SPACE,
    CLOSE,
    LINK,
    FIRST,
    COPY,
    COPY_PROMPT,
)
from stage import key_at, ev
from render import OUT, REEL
from landscape import WIDE, DX, DY
from taps import CUES, SR


def cmd(*args):
    return sp.check_output(list(map(str, args)))


def check(file):
    a = file.read_bytes()
    assert a.find(b"moov") < a.find(b"mdat")
    streams = json.loads(
        cmd("ffprobe", "-v", "error", "-show_streams", "-of", "json", file)
    )["streams"]
    v, au = streams
    sizes = {
        OUT: (1080, 1350, "4:5"),
        REEL: (1080, 1920, "9:16"),
        WIDE: (1920, 1080, "16:9"),
    }
    assert (v["width"], v["height"], v["display_aspect_ratio"]) == sizes[file]
    assert v["sample_aspect_ratio"] == "1:1"
    assert (
        v["codec_name"],
        v["pix_fmt"],
        au["codec_name"],
        au["channels"],
        int(au["sample_rate"]),
    ) == ("h264", "yuv420p", "aac", 2, SR)
    assert v["color_space"] == v["color_transfer"] == v["color_primaries"] == "bt709"
    assert v["avg_frame_rate"] == f"{FPS}/1" and int(v["nb_frames"]) == DURATION * FPS
    assert float(v["duration"]) == float(au["duration"]) == DURATION
    pts = json.loads(
        cmd(
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v",
            "-show_entries",
            "frame=pts_time",
            "-of",
            "json",
            file,
        )
    )["frames"]
    assert len(pts) == DURATION * FPS and all(
        abs(float(f["pts_time"]) - i / FPS) < 0.000002 for i, f in enumerate(pts)
    )
    crop = "crop=1080:1350:0:285," if file == REEL else ""
    w, h = (384, 216) if file == WIDE else (216, 270)
    f = np.frombuffer(
        cmd(
            "ffmpeg",
            "-v",
            "error",
            "-xerror",
            "-i",
            file,
            "-an",
            "-vf",
            crop + f"scale={w}:{h}:flags=area",
            "-pix_fmt",
            "rgb24",
            "-f",
            "rawvideo",
            "-",
        ),
        np.uint8,
    ).reshape(-1, h, w, 3)
    assert len(f) == DURATION * FPS and min(frame.std() for frame in f) > 15
    assert np.mean(abs(f[round((CLOSE + 1.65) * FPS)].astype(float) - f[-1])) < 1.2
    if file == WIDE:
        # Put the browser back into local coordinates for the same pixel probes.
        # The wide and tall exports should share the entire editor performance.
        assert DX % 5 == DY % 5 == 0
        local = np.zeros((len(f), 270, 216, 3), np.uint8)
        local[:, -DY // 5 : -DY // 5 + h] = f[:, :, DX // 5 : DX // 5 + 216]
        f = local
    assert (
        np.mean(
            abs(
                f[round((COMMIT - 0.06) * FPS), 124:149, 96:181].astype(float)
                - f[round((COMMIT + 0.08) * FPS), 124:149, 96:181]
            )
        )
        > 14
    )
    assert f[round((SPACE - 0.14) * FPS), 234:241, 134:140, 2].mean() < 150
    assert f[round((TOAST + 0.32) * FPS), 157:171, 95:120, :].mean() < 115

    # The gold stroke should connect the key row with the Arabic letter
    # only while the result is held. Check the line in the decoded picture.
    def marker(t):
        roi = f[round(t * FPS), 157:192, 106:160].astype("int16")
        return np.count_nonzero(
            (roi[:, :, 0] - roi[:, :, 2] > 76) & (roi[:, :, 1] - roi[:, :, 2] > 28)
        )

    assert marker(LINK + 0.7) > 48 and marker(COPY) < 20, (
        marker(LINK + 0.7),
        marker(COPY),
    )
    audio = np.frombuffer(
        cmd(
            "ffmpeg",
            "-v",
            "error",
            "-xerror",
            "-i",
            file,
            "-vn",
            "-ar",
            SR,
            "-ac",
            2,
            "-f",
            "f32le",
            "-",
        ),
        "<f4",
    ).reshape(-1, 2)
    active = np.zeros(len(audio), dtype=bool)
    for t, k in CUES:
        i = round(t * SR)
        assert abs(audio[i : i + round(0.043 * SR)]).max() > 0.12, (k, t)
        active[i - 300 : i + int(0.19 * SR)] = True
    assert abs(audio[~active]).max() < 0.014 and abs(audio).max() < 0.9
    print(
        file,
        len(f),
        "frames",
        len(CUES),
        "taps",
        file.stat().st_size,
        "bytes",
        hashlib.sha256(a).hexdigest(),
    )
    return f, audio


def playback():
    pth = Path("out/watch.html")
    assert (
        base64.b64decode(
            pth.read_text().split("data:video/mp4;base64,")[1].split('"')[0]
        )
        == OUT.read_bytes()
    )
    with sync_playwright() as p, p.chromium.launch() as b:
        page = b.new_page(viewport={"width": 320, "height": 520}, offline=True)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(pth.resolve().as_uri())
        page.set_default_timeout(5000)
        page.wait_for_function(f"v.readyState>=1 && v.duration==={DURATION}")
        assert float(page.locator("#seek").get_attribute("max")) == DURATION
        assert page.locator("time").inner_text() == "0:00 / 0:12"
        page.locator("#sound").click()
        assert page.evaluate("v.muted")
        page.locator("#toggle").click()
        page.wait_for_function("v.currentTime>.15 && !v.paused")
        page.locator("#film").click()
        page.wait_for_function("v.paused")
        page.locator("#seek").evaluate(
            'el=>{el.value=3.6;el.dispatchEvent(new Event("input"))}'
        )
        page.wait_for_function(
            "v.currentTime>=3.59 && v.currentTime<=3.61 && !v.seeking"
        )
        page.locator("#film").click()
        page.wait_for_function("v.currentTime>3.74 && !v.paused")
        page.evaluate("v.currentTime=10.2")
        page.wait_for_function("!v.seeking && v.currentTime>=10.2")
        page.wait_for_function(
            "document.querySelector('time').textContent==='0:10 / 0:12'"
        )
        page.evaluate(f"v.currentTime={DURATION - 0.32}")
        page.wait_for_function("v.ended && !v.error")
        assert page.locator("time").inner_text() == "0:12 / 0:12"
        assert page.locator("#toggle").get_attribute("aria-label") == "Replay"
        page.locator("#toggle").click()
        page.wait_for_function("v.currentTime<.95 && !v.paused")
        for w in (245, 320, 390, 728):
            page.set_viewport_size({"width": w, "height": 524})
            assert page.evaluate(
                'document.documentElement.scrollWidth<=innerWidth && document.querySelector("nav").getBoundingClientRect().top>=v.getBoundingClientRect().bottom'
            )
        assert not errors, errors
    print("Playback, audio toggle, seek, replay and control placement passed offline.")


if __name__ == "__main__":
    stages = list(dict.fromkeys(key_at(i / FPS) for i in range(round(DURATION * FPS))))
    assert stages == list(ev["events"])[:-1] and ev["events"]["option0"] == WORD
    assert ev["events"]["result0"] == ev["copied"] == "مرحبا "
    x, s = check(OUT)
    y, t = check(REEL)
    assert (
        np.mean([np.abs(x[i].astype("i2") - y[i]).mean() for i in range(len(x))]) < 2.0
    )
    z, u = check(WIDE)
    assert np.array_equal(s, t) and np.array_equal(s, u)
    # Exclude the narrow outline of the browser and the background.
    errors = [
        np.abs(x[i, 76:180, 29:187].astype("i2") - z[i, 76:180, 29:187]).mean()
        for i in range(round((CLOSE - 0.02) * FPS))
    ]
    assert max(errors) < 3.0, max(errors)
    print(
        "All three soundtracks match. Worst mean browser pixel error:",
        round(max(errors), 3),
    )
    playback()
