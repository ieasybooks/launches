"""Only contacts on the depicted keys and Copy. All sounds are made here."""

from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt
import soundfile as sf
import soxr
from pyloudnorm import Meter
from timing import FIRST, WORD, SPACE, COPY, DURATION

SR = 48000
CUES = [*zip(FIRST, WORD), (SPACE, "space"), (COPY, "copy")]


def db(v):
    return 10 ** (v / 20)


def norm(x):
    return x / np.max(np.abs(x))


def mix():
    random = np.random.default_rng(714268)
    render = np.zeros((int(DURATION * SR), 2))
    t = np.arange(round(0.215 * SR)) / SR

    def noise(lo, hi):
        return sosfilt(
            butter(2, (lo, hi), btype="bandpass", fs=SR, output="sos"),
            random.normal(size=t.size),
        )

    def contact(at, level, mass, pan, force=1):
        s = t / mass
        tip = 0.29 * noise(1450 / mass, 6540 / mass) * np.exp(-292 * s)
        shell = 0.60 * noise(730 / mass, 2420 / mass) * np.exp(-137 * s)
        pad = 1.15 * noise(325 / mass, 1030 / mass) * np.exp(-114 * s)
        body = 1.9 * noise(203 / mass, 531 / mass) * np.exp(-93 * s)
        skin = 0.36 * noise(265 / mass, 1410 / mass) * np.exp(-152 * np.abs(s - 0.015))
        click = (tip + shell + pad + force * body + skin) * (1 - np.exp(-s * 2600))
        click = norm(np.tanh(1.38 * norm(click)))
        offset = round(at * SR)
        render[offset : offset + t.size] += (
            click[:, None] * db(level) * np.sqrt([1 - pan, 1 + pan])
        )

    for at, ch in CUES:
        if ch == "space":
            contact(at, -3.0, 1.31, 0.015, 1.29)
            contact(at + 0.070, -15.8, 1.12, 0.021)
        elif ch == "copy":
            contact(at, -5.1, 1.15, -0.089)
            contact(at + 0.058, -16.2, 0.875, -0.072, 0.6)
        else:
            pan = ((at - FIRST[0]) / (FIRST[-1] - FIRST[0]) - 0.5) * 0.15
            contact(
                at,
                -6.30 + random.uniform(-0.54, 0.49),
                random.uniform(0.975, 1.095),
                pan,
            )
    # A little early reflection from the desk, limited to the key contacts.
    dry = render.copy()
    for delay, gain in ((0.0043, 0.078), (0.0115, 0.052), (0.0192, 0.029)):
        n = round(delay * SR)
        render[n:] += dry[:-n, ::-1] * gain
    meter = Meter(SR)
    render *= db(-24.0 - meter.integrated_loudness(render))
    tp = 20 * np.log10(abs(soxr.resample(render, SR, SR * 4)).max())
    render *= db(min(0, -2.15 - tp))
    print(
        "LUFS",
        round(meter.integrated_loudness(render), 2),
        "true peak",
        round(20 * np.log10(abs(soxr.resample(render, SR, SR * 4)).max()), 2),
    )
    Path("out").mkdir(exist_ok=True)
    sf.write("out/Mix.wav", render, SR, subtype="PCM_24")


if __name__ == "__main__":
    mix()
