"""A personal مشايخ film's lesson: its sources, how they line up, and the film's copies.

usage: uv run -q --with numpy python -I scripts/personal/sources.py <command> …
  fetch <media id>             the site's hosted audio, the YouTube video (best ≤1080p, no audio) and its audio, into
                               ~/faqieh-launch-src/<media id>/
  lead <media id> <seconds>    how far the YouTube video runs ahead of the hosted audio (the transcript's clock) near
                               <seconds>, by cross-correlating the two soundtracks
  words <media id> <from> <to> Scribe's words in the hosted audio between two times (absolute seconds), to place his
                               voice exactly
  cut <speaker id>             from src/data/personal/<id>.json: the film's copy of the video (lesson.video: from/to,
                               YouTube time, frame-exact, CRF 15, no audio) and his voice (insert.source: the hosted
                               audio from lesson.voiceFrom to lesson.voiceTo)"""
import json, subprocess, sys, pathlib, urllib.request
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
WORK = pathlib.Path.home() / "faqieh-launch-src"  # on disk: /tmp is in memory on this machine, and renders need it
UA = "Mozilla/5.0 (X11; Linux x86_64) faqieh-launch"
YTDLP = ["mise", "exec", "yt-dlp@2026.10.10.233141", "--", "yt-dlp", "-q", "--no-warnings"]


def api(path):
    req = urllib.request.Request(f"https://faqieh.com/api/v1/{path}", headers={"User-Agent": UA})
    data = json.loads(urllib.request.urlopen(req, timeout=60).read())
    return data.get("data", data)


def decode(path, sr, start=None, dur=None):
    cmd = ["ffmpeg", "-v", "error"]
    if start is not None:
        cmd += ["-ss", f"{start:.3f}"]
    cmd += ["-i", str(path)]
    if dur is not None:
        cmd += ["-t", f"{dur:.3f}"]
    cmd += ["-ac", "1", "-ar", str(sr), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.check_output(cmd), np.float32).astype(np.float64)


def files(media):
    d = WORK / str(media)
    def one(stem):
        found = sorted(p for p in d.glob(f"{stem}.*") if p.suffix not in (".part", ".ytdl", ".json"))
        return found[0] if found else None
    return d, one("hosted"), one("video"), one("ytaudio")


def fetch(media):
    m = api(f"media/{media}")
    d, hosted, video, ytaudio = files(media)
    d.mkdir(parents=True, exist_ok=True)
    if not hosted and m.get("audio_url"):  # a lesson without hosted audio yet: YouTube's own soundtrack only
        req = urllib.request.Request(m["audio_url"], headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=600) as r:
            kind = r.headers.get("Content-Type", "")
            ext = {"audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/ogg": "ogg", "audio/webm": "webm", "audio/x-m4a": "m4a", "audio/aac": "aac"}.get(kind.split(";")[0], "bin")
            (d / f"hosted.{ext}").write_bytes(r.read())
    url = f"https://www.youtube.com/watch?v={m['platform_id']}"
    if not video:
        subprocess.run([*YTDLP, "-f", "bv*[height<=1080][vcodec^=avc1]/bv*[height<=1080]", "-o", str(d / "video.%(ext)s"), url], check=True)
    if not ytaudio:
        subprocess.run([*YTDLP, "-f", "ba[ext=m4a]/ba", "-o", str(d / "ytaudio.%(ext)s"), url], check=True)
    d, hosted, video, ytaudio = files(media)
    probe = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate,codec_name", "-of", "json", str(video)]))
    print(json.dumps({"title": m["title"], "duration": m["duration"], "youtube": m["platform_id"], "hosted": str(hosted), "video": str(video), "ytaudio": str(ytaudio), "stream": probe["streams"][0]}, ensure_ascii=False, indent=1))


def lead(media, at):
    _, hosted, _, ytaudio = files(media)
    sr = 8000
    h = decode(hosted, sr, at - 12, 24)
    y = decode(ytaudio, sr, at - 15, 30)
    # lag k: y[k + i] ≈ h[i], y starting 3 s before h; YouTube time of hosted t = t + (k / sr - 3)
    n = len(y) + len(h)
    corr = np.fft.irfft(np.fft.rfft(y, n) * np.conj(np.fft.rfft(h, n)), n)[: len(y) - len(h) + 1]
    k = int(np.argmax(corr))
    norm = corr[k] / (np.linalg.norm(h) * np.linalg.norm(y[k:k + len(h)]) + 1e-9)
    print(f"lead {k / sr - 3:+.4f} s (correlation {norm:.3f})")


def words(media, a, b):
    from eleven import stt
    _, hosted, _, _ = files(media)
    clip = WORK / str(media) / f"window-{a:.2f}-{b:.2f}.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-i", str(hosted), "-t", f"{b - a:.3f}", "-ac", "1", "-ar", "48000", str(clip)], check=True)
    cache = clip.with_suffix(".stt.json")
    if not cache.exists():
        cache.write_text(json.dumps(stt(clip, "ara"), ensure_ascii=False))
    for w in json.loads(cache.read_text())["words"]:
        if w.get("type") == "word":
            print(f"{a + w['start']:9.3f} {a + w['end']:9.3f}  {w['text']}")


def cut(sid):
    spec = json.loads((ROOT / f"src/data/personal/{sid}.json").read_text())
    L = spec["lesson"]
    _, hosted, video, _ = files(L["id"])
    v = L["video"]
    out = ROOT / "public" / v["file"]
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{v['from']:.3f}", "-i", str(video), "-t", f"{v['to'] - v['from']:.3f}", "-an",
                    "-c:v", "libx264", "-crf", "15", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)], check=True)
    print("video", out)
    ins = ROOT / spec["insert"]["source"]
    ins.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{L['voiceFrom']:.3f}", "-i", str(hosted), "-t", f"{L['voiceTo'] - L['voiceFrom']:.3f}",
                    "-ac", "1", "-ar", "48000", "-c:a", "pcm_s24le", str(ins)], check=True)
    print("voice", ins)


cmd = sys.argv[1]
if cmd == "fetch":
    fetch(int(sys.argv[2]))
elif cmd == "lead":
    lead(int(sys.argv[2]), float(sys.argv[3]))
elif cmd == "words":
    words(int(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]))
elif cmd == "cut":
    cut(sys.argv[2])
else:
    sys.exit(__doc__)
