"""Find the moment each logged tap reached the screen, from the recording itself, and write it into the take's log
(footage/<lang>/<take>.taps.json, field "seen": video seconds; for a swipe, when the stroke starts). The film times
touches and edit keys from "seen".

A tap is logged when adb returns: usually about 0.2 s after the screen answers, but sometimes seconds later when the
network to the phone stalls. screenrecord writes a frame only when the screen changes, so a screen that answers a tap
after being still starts a burst of frames. For each tap this takes the latest such start within a few seconds before
the log line. Where a tap's answer comes in two steps inside that window (a button presses, then a dialog opens), or
the screen never rests, the moment was read off the frames by eye and is listed in CHECKED. A tap with neither keeps
the usual offset. Text typed on the keyboard (one "text" event) is timed only when CHECKED. usage: sync_taps.py <lang> <take> [<lang> <take> ...]"""
import json, subprocess, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
USUAL = -0.22  # seconds from the log line back to the screen's answer, when adb is quick
LOOK = 5.0  # how far before the log line to look
STILL = 0.2  # seconds without a frame that count as a still screen
CHECKED = {  # (lang, take, label): video seconds, read off the frames
    ("en", "extras", "plus_vbpf"): 101.81,  # the plus presses at 101.83; the dialog follows at 103.3
    ("en", "mless", "add"): 144.99,  # the same: the usual offset fits the frames
    ("ar", "mless", "type"): 33.96,  # typed on the keyboard: the first letter shows at 33.96, the last at 36.19
}


def bursts(mp4):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "frame=pts_time", "-of", "csv=p=0", str(mp4)],
                         capture_output=True, text=True, check=True).stdout
    times = [float(x.split(",")[0]) for x in out.split() if x.strip()]
    return [t for i, t in enumerate(times) if i > 0 and t - times[i - 1] > STILL]


for lang, take in zip(sys.argv[1::2], sys.argv[2::2]):
    path = ROOT / "footage" / lang / f"{take}.taps.json"
    starts = bursts(ROOT / "footage" / lang / f"{take}.mp4")
    evs = json.loads(path.read_text())
    for e in evs:
        if e["kind"] not in ("tap", "swipe") and (lang, take, e.get("label")) not in CHECKED:
            continue
        usual = USUAL - (e.get("ms", 0) / 1000 if e["kind"] == "swipe" else 0)
        key = (lang, take, e.get("label"))
        near = [b for b in starts if e["t"] - LOOK <= b <= e["t"] + 0.15]
        if key in CHECKED:
            s, how = CHECKED[key], "checked by eye"
        elif near:
            s, how = round(near[-1] - 0.02, 3), "frames"
        else:
            s, how = round(e["t"] + usual, 3), "usual offset"
        e["seen"] = s
        flag = "  <- adb was slow" if s - e["t"] < usual - 0.3 else ""
        print(f"{lang}/{take} {e.get('label', '')[:14]:14s} log {e['t']:7.2f}  seen {s:7.2f}  ({s - e['t']:+.2f}, {how}){flag}")
    path.write_text(json.dumps(evs, ensure_ascii=False, indent=1))
