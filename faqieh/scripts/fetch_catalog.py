"""Fetch the real catalogue the films show, from the public Faqieh API.

usage: fetch_catalog.py
Writes src/data/speakers.json (every speaker with an image) and public/images/speakers/<id>.webp (600 px card
images), plus src/data/lessons.json and public/images/media/<id>.<ext>: long lessons from the speakers with the
most media, used for the hook's flicking cards."""
import hashlib, json, pathlib, time, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
API = "https://faqieh.com/api/v1"
# the site's generic silhouette, served for speakers without a photo
PLACEHOLDERS = {"bdc3a6f55d614dc74057ad71673c24ea"}
UA = {"Accept": "application/json", "User-Agent": "faqieh-launch-films"}


def get(path, **params):
    url = f"{API}{path}?{urllib.parse.urlencode(params)}"
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        time.sleep(0.25)
        return json.load(r)


def download(url, dest):
    if dest.exists():
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA["User-Agent"]}), timeout=60) as r:
        dest.write_bytes(r.read())
    time.sleep(0.1)


speakers, page = [], 1
while page:
    d = get("/speakers", page=page, per_page=100, locale="ar")
    speakers += d["data"]
    page = d["pagination"]["next_page"]
print("speakers", len(speakers))

out = []
for s in sorted(speakers, key=lambda s: -s["media_count"]):
    card = (s.get("image_urls") or {}).get("card")
    if not card:
        continue
    dest = ROOT / f"public/images/speakers/{s['id']}.webp"
    download(card, dest)
    if hashlib.md5(dest.read_bytes()).hexdigest() in PLACEHOLDERS:  # the generic silhouette is not a picture
        continue
    out.append({k: s[k] for k in ("id", "name", "media_count", "hours_count", "playlists_count", "channels_count")})
(ROOT / "src/data").mkdir(parents=True, exist_ok=True)
(ROOT / "src/data/speakers.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print("speakers with images", len(out))

lessons = []
for s in out[:24]:
    d = get("/media", speaker_id=s["id"], per_page=12, locale="ar")
    for m in d["data"]:
        thumb = (m.get("thumbnail_urls") or {})
        url = thumb.get("card") or thumb.get("large") or next(iter(thumb.values()), None)
        if not url or (m.get("duration") or 0) < 40 * 60:
            continue
        ext = "webp" if "webp" in url else "jpg"
        dest = ROOT / f"public/images/media/{m['id']}.{ext}"
        download(url, dest)
        lessons.append({"id": m["id"], "title": m["title"], "duration": m["duration"], "duration_label": m.get("duration_label"),
                        "speaker_id": s["id"], "speaker": s["name"], "image": f"images/media/{m['id']}.{ext}"})
        if sum(1 for l in lessons if l["speaker_id"] == s["id"]) >= 3:
            break
# src/data/lessons.json is the curated list the night shows (clean titles of real lessons); this only proposes
(ROOT / "src/data/lessons-latest.json").write_text(json.dumps(lessons, ensure_ascii=False, indent=1))
print("lessons", len(lessons))
