"""The sheikh's voice as bars, for the card that shows his line while it plays (src/v2/scenes/Room.tsx).

    uv run -q --with numpy python -I scripts/waveform.py public/audio/source/albadr-149745-2880.wav src/data/sheikh-wave.json [bars]

Each bar is the loudness (RMS, on a perceptual curve) of an equal slice of the clip, from 0.12 (silence still shows as
a stub, as a voice note's waveform does) to 1.
"""
import json
import subprocess
import sys

import numpy as np

src, dst = sys.argv[1], sys.argv[2]
bars = int(sys.argv[3]) if len(sys.argv) > 3 else 64
rate = 48000
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(rate), "-f", "f32le", "-"], capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.float32).astype(np.float64)
rms = np.array([np.sqrt(np.mean(s ** 2)) for s in np.array_split(x, bars)])
level = np.sqrt(rms / rms.max())  # a perceptual curve: quiet syllables still read
level = 0.12 + 0.88 * (level - level.min()) / (level.max() - level.min())
json.dump({"duration": len(x) / rate, "bars": [round(float(v), 3) for v in level]}, open(dst, "w"))
print(f"{dst}: {bars} bars over {len(x) / rate:.2f}s")
