#!/usr/bin/env python3
"""Drive and record the phone over ADB for the film's footage.

usage: phone.py <command> [args]
  dump                         list the screen's elements (text, id, centre, bounds)
  tap X Y [label]              tap, and log it in the running take
  tap-text TEXT [index]        tap the element whose text, description or id contains TEXT
  swipe X1 Y1 X2 Y2 MS         swipe, and log it
  key KEYCODE                  press a key (HOME, BACK, POWER, WAKEUP...), and log it
  text ASCII                   type ASCII text
  type-keys TEXT X,Y [X,Y...]  type TEXT on the on-screen keyboard (any script): one tap per key, all in one adb call, a short
                               pause between them, so they come at a typing pace; logged as one "text" event (its start, and "ms" long)
  shot NAME                    save a screenshot to footage/shots/NAME.png
  rec-start NAME [--audio]     start a take: the screen on the device (screenrecord, full quality), and with --audio
                               the playback sound over scrcpy; taps are logged from here
  rec-stop                     stop the take and pull footage/NAME.mp4 (+ NAME.wav, NAME.taps.json)
  mark LABEL                   log a named moment in the running take

Taps, swipes and keys in a take go to footage/NAME.taps.json, timed from the moment screenrecord was started; the
film draws its own touch discs from them. Set PHONE_SERIAL to choose the device (when more than one is connected), and
ADB and SCRCPY to use binaries that are not on the PATH.
"""
import json, os, re, signal, subprocess, sys, time, xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ADB = os.environ.get("ADB", "adb")
SCRCPY = os.environ.get("SCRCPY", "scrcpy")
DEVICE = ["-s", os.environ["PHONE_SERIAL"]] if os.environ.get("PHONE_SERIAL") else []
FOOT = ROOT / "footage"
STATE = FOOT / ".take.json"
FOOT.mkdir(exist_ok=True)


def adb(*args, check=True, timeout=40):
    return subprocess.run([ADB, *DEVICE, *args], check=check, capture_output=True, text=True, timeout=timeout).stdout


def take():
    return json.loads(STATE.read_text()) if STATE.exists() else None


def log(kind, at=None, **kw):
    t = take()
    if not t:
        return
    ev = {"t": round((at or time.time()) - t["start"], 3), "kind": kind, **kw}
    p = FOOT / f"{t['name']}.taps.json"
    evs = json.loads(p.read_text()) if p.exists() else []
    evs.append(ev)
    p.write_text(json.dumps(evs, ensure_ascii=False, indent=1))


def nodes():
    adb("shell", "rm", "-f", "/sdcard/mfa_ui.xml", check=False)
    adb("shell", "uiautomator", "dump", "/sdcard/mfa_ui.xml", check=False)
    x = adb("shell", "cat", "/sdcard/mfa_ui.xml", check=False)
    if not x.strip().startswith("<"):
        return []
    out = []
    for e in ET.fromstring(x).iter("node"):
        m = re.match(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", e.attrib.get("bounds", ""))
        if not m:
            continue
        x1, y1, x2, y2 = map(int, m.groups())
        rid = e.attrib.get("resource-id", "")
        n = {"text": e.attrib.get("text", ""), "desc": e.attrib.get("content-desc", ""), "id": rid.split("/")[-1],
             "clk": e.attrib.get("clickable") == "true", "b": [x1, y1, x2, y2], "c": [(x1 + x2) // 2, (y1 + y2) // 2]}
        if n["text"] or n["desc"] or (n["clk"] and rid):
            out.append(n)
    return out


def tap(x, y, label=""):
    adb("shell", "input", "tap", str(x), str(y))
    log("tap", x=int(x), y=int(y), label=label)


def main():
    cmd, args = sys.argv[1], sys.argv[2:]
    if cmd == "dump":
        for i, n in enumerate(nodes()):
            print(f"{i:2d} {tuple(n['c'])} {n['b']} clk={int(n['clk'])} id={n['id']} text={n['text']!r} desc={n['desc']!r}")
    elif cmd == "tap":
        tap(args[0], args[1], args[2] if len(args) > 2 else "")
    elif cmd == "tap-text":
        sub = args[0].lower()
        ms = [n for n in nodes() if sub in n["text"].lower() or sub in n["desc"].lower() or sub in n["id"].lower()]
        if not ms:
            sys.exit(f"not found: {args[0]}")
        n = ms[min(int(args[1]) if len(args) > 1 else 0, len(ms) - 1)]
        print("tap", n["text"] or n["desc"] or n["id"], n["c"])
        tap(*n["c"], label=args[0])
    elif cmd == "swipe":
        adb("shell", "input", "swipe", *args[:5])
        log("swipe", x1=int(args[0]), y1=int(args[1]), x2=int(args[2]), y2=int(args[3]), ms=int(args[4]))
    elif cmd == "key":
        adb("shell", "input", "keyevent", args[0])
        log("key", key=args[0])
    elif cmd == "text":
        adb("shell", "input", "text", args[0].replace(" ", "%s"))
        log("text", text=args[0])
    elif cmd == "type-keys":
        t0 = time.time()
        adb("shell", "; sleep 0.16; ".join(f"input tap {xy.replace(',', ' ')}" for xy in args[1:]))
        log("text", at=t0, text=args[0], ms=round((time.time() - t0) * 1000), keys=len(args) - 1)
    elif cmd == "mark":
        log("mark", label=" ".join(args))
    elif cmd == "shot":
        p = FOOT / "shots" / f"{args[0]}.png"
        p.parent.mkdir(exist_ok=True)
        with open(p, "wb") as f:
            subprocess.run([ADB, *DEVICE, "exec-out", "screencap", "-p"], stdout=f, check=True, timeout=30)
        print(p)
    elif cmd == "rec-start":
        if take():
            sys.exit("a take is already running")
        name = args[0]  # e.g. ar/play → footage/ar/play.mp4
        (FOOT / name).parent.mkdir(parents=True, exist_ok=True)
        for suffix in (".mp4", ".wav", ".taps.json"):
            (FOOT / f"{name}{suffix}").unlink(missing_ok=True)
        adb("shell", "rm", "-f", f"/sdcard/mfa_{name.replace('/', '_')}.mp4", check=False)
        st = {"name": name}
        if "--audio" in args:
            # the sound Firefox plays, captured on the device (not played aloud there) and sent over scrcpy
            a = subprocess.Popen([SCRCPY, *DEVICE, "--no-video", "--no-window", "--no-playback", "--audio-source=playback",
                                  "--audio-codec=flac", f"--record={FOOT / (name + '.mka')}"],
                                 env={**os.environ, "ADB": ADB}, stdout=subprocess.DEVNULL, stderr=open(FOOT / f"{name}.scrcpy.log", "w"),
                                 start_new_session=True)
            st["audio_pid"] = a.pid
            st["audio_launched"] = time.time()
            time.sleep(2.5)
        v = subprocess.Popen([ADB, *DEVICE, "shell", "screenrecord", "--bit-rate", "24000000", "--time-limit", "180",
                              f"/sdcard/mfa_{name.replace('/', '_')}.mp4"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        st["start"] = time.time()
        st["video_pid"] = v.pid
        STATE.write_text(json.dumps(st))
        print("recording", name)
    elif cmd == "rec-stop":
        t = take()
        if not t:
            sys.exit("no take running")
        name = t["name"]
        dur = time.time() - t["start"]
        adb("shell", "pkill", "-INT", "screenrecord", check=False)
        time.sleep(2.0)
        try:
            os.killpg(t["video_pid"], signal.SIGTERM)
        except ProcessLookupError:
            pass
        if t.get("audio_pid"):
            try:
                os.killpg(t["audio_pid"], signal.SIGINT)
            except ProcessLookupError:
                pass
            time.sleep(1.5)
        adb("pull", f"/sdcard/mfa_{name.replace('/', '_')}.mp4", str(FOOT / f"{name}.mp4"), timeout=600)
        adb("shell", "rm", "-f", f"/sdcard/mfa_{name.replace('/', '_')}.mp4", check=False)
        mka = FOOT / f"{name}.mka"
        if mka.exists() and mka.stat().st_size:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mka), "-ar", "48000", "-ac", "2", str(FOOT / f"{name}.wav")], check=True)
        meta = {"video_launched": t["start"], "audio_launched": t.get("audio_launched"), "duration": round(dur, 2)}
        (FOOT / f"{name}.take.json").write_text(json.dumps(meta, indent=1))
        STATE.unlink()
        print(f"stopped {name} after {dur:.1f}s")
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
