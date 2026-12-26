"""Refresh src/data/year.json: python3 scripts/year.py [--dry]

Reads the open book data (Hugging Face), the programs' downloads and the channel's posts (t.me). The launches and the readers' words
(five-star reviews on Google Play, quoted as written) are kept by hand.
"""
import datetime as dt, json, math, os, re, sys, urllib.request

ORG, YEAR = "ieasybooks", 2026
FILE = os.path.join(os.path.dirname(__file__), "..", "src", "data", "year.json")
TZ = dt.timezone(dt.timedelta(hours=3))
year = json.load(open(FILE))


def get(url):
    for _ in range(8):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=110).read().decode()
        except OSError:
            pass
    raise SystemExit(f"no answer from {url}")


# Hugging Face
hf = lambda kind, name="": json.loads(get(f"https://huggingface.co/api/{kind}{name}expand[]=downloadsAllTime"))
sets = {d["id"].split("/")[1]: d["downloadsAllTime"] for d in hf("datasets", f"?author={ORG}-org&limit=200&")}
year["books"] = {"total": sum(sets.values()), "prophetMosque": sets["prophet-mosque-library"], "waqfeya": sets["waqfeya-library"], "shamelaWaqfeya": sets["shamela-waqfeya-library"]}

# The programs: installs on Google Play (exact, as the page carries them), packages, and installers on GitHub
play = lambda app: int(re.search(r'\["[\d,]+\+",\d+,(\d+),', get(f"https://play.google.com/store/apps/details?id={app}&hl=en&gl=US")).group(1))
pypi = lambda name: json.loads(get(f"https://pepy.tech/api/v2/projects/{name}"))["total_downloads"]
gem = lambda name: json.loads(get(f"https://rubygems.org/api/v1/gems/{name}.json"))["downloads"]
setup = lambda repo: sum(a["download_count"] for r in json.loads(get(f"https://api.github.com/repos/{ORG}/{repo}/releases?per_page=100")) for a in r["assets"] if re.search(r"\.(exe|msi|dmg|deb|AppImage)$", a["name"]))
year["apps"] = [{"name": name, "downloads": n} for name, n in (
    ("تفريغ", pypi("tafrigh")),
    ("تحويل", pypi("tahweel") + gem("tahweel") + setup("tahweel-tauri")),
    ("الجامع", play("com.ieasybooks.aljam3") + setup("aljam3-desktop")),
    ("فقيه", play("com.ieasybooks.baheth")),  # باحث's page on the store became فقيه's
    ("مفيد", play("com.mofied.app")),
)]

# Telegram
NAMES = {105: "الجامع لسطح المكتب", 108: "أدوات العربية", 120: "فقيه", 103: "تحويل", 104: "موقع الكتب المُيسّرة"}
WITH = {109: 108, 110: 108}  # arabi.tools was announced tool by tool: its three posts share a circle
num = lambda v: int(float(v[:-1]) * {"K": 1e3, "M": 1e6}[v[-1]]) if v[-1] in "KM" else int(v)
posts, before = {}, ""
while True:
    page = get(f"https://t.me/s/{ORG}" + (f"?before={before}" if before else ""))
    ids = []
    for x in re.split(r'(?=data-post="%s/\d+")' % ORG, page)[1:]:
        i, at, views = int(re.search(r"/(\d+)", x).group(1)), re.findall(r'<time datetime="([^"]+)"', x), re.findall(r'message_views">([^<]+)', x)
        ids.append((i, at[-1] if at else ""))
        if at and views and at[-1][:4] == str(YEAR):
            posts[i] = {"date": at[-1][:10], "views": num(views[0]), **({"name": NAMES[i]} if i in NAMES else {})}
    if not ids or min(ids)[1][:4] < str(YEAR) or min(ids)[0] == before:
        break
    before = min(ids)[0]

circles = {i: dict(p) for i, p in posts.items() if i not in WITH}
for i, home in WITH.items():
    circles[home]["views"] += posts[i]["views"]


def pack(W, H, keys, least, gap, scales):
    """Pack the circles (area = views) around the middle of a W × H box, at the largest scale that fits."""
    for scale in scales:
        placed = []
        for p in sorted(circles.values(), key=lambda p: -p["views"]):
            r, spots = max(least, math.sqrt(p["views"] * scale / math.pi)), []
            for a in range(0, 360, 4):
                for d in range(0, int(W * 0.7), max(1, round(W / 228))):
                    x, y = W / 2 + d * math.cos(math.radians(a)), H / 2 + d * math.sin(math.radians(a))
                    if x - r < 0 or x + r > W or y - r < 0 or y + r > H:
                        break
                    if all((x - q[0]) ** 2 + (y - q[1]) ** 2 >= (r + q[2] + gap) ** 2 for q in placed):
                        spots.append(((x - W / 2) ** 2 + ((y - H / 2) * 1.12) ** 2, x, y))
                        break
            if not spots:
                break
            _, x, y = min(spots)
            placed.append((x, y, r))
            p.update(zip(keys, (round(x, 1), round(y, 1), round(r, 1))))
        if len(placed) == len(circles):
            return


pack(912, 800, ("x", "y", "r"), 14, 6, [x / 100 for x in range(170, 60, -2)])  # the slide
pack(396, 156, ("tx", "ty", "tr"), 4, 3, [x / 1000 for x in range(130, 40, -3)])  # its tile on the last card
year["telegram"] = {"views": sum(p["views"] for p in posts.values()), "posts": len(posts), "circles": [circles[i] for i in sorted(circles)]}
year["until"] = dt.datetime.now(TZ).date().isoformat()

print(sum(a["downloads"] for a in year["apps"]), json.dumps({k: year[k] for k in ("until", "books", "apps")}, ensure_ascii=False), "telegram", year["telegram"]["views"], len(posts))
if "--dry" not in sys.argv:
    open(FILE, "w").write(json.dumps(year, ensure_ascii=False, indent=2) + "\n")
