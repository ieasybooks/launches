"""Puts back the in-page url(#id) references (an SVG's mask, filter, gradient) that capture/snapshot.mjs once
rewrote as if they were files: a fragment resolved against the site became https://faqieh.com/#id and was saved as
public/dom/assets/<sha1 of that URL, 16 hex>.bin. Each such name is recomputed from the page's own ids and the
reference restored. (snapshot.mjs now leaves url(#…) alone.)

    python3 scripts/fix_fragment_refs.py [public/dom/*/index.html …]
"""
import glob, hashlib, re, sys

BASE = "https://faqieh.com"
files = sys.argv[1:] or sorted(glob.glob("public/dom/*/index.html"))
for path in files:
    html = open(path, encoding="utf-8").read()
    names = {}
    for ident in set(re.findall(r'\sid="([^"]+)"', html)):
        names[hashlib.sha1(f"{BASE}/#{ident}".encode()).hexdigest()[:16] + ".bin"] = ident
    count = 0
    def back(m):
        global count
        ident = names.get(m.group(2))
        if not ident:
            return m.group(0)
        count += 1
        return f"url({m.group(1)}#{ident}{m.group(1)})"
    fixed = re.sub(r"url\((&quot;|['\"]?)\.\./assets/([0-9a-f]{16}\.bin)\1\)", back, html)
    left = len(re.findall(r"url\((?:&quot;|['\"]?)\.\./assets/[0-9a-f]{16}\.bin", fixed))
    if count:
        open(path, "w", encoding="utf-8").write(fixed)
    print(f"{path}: {count} restored, {left} .bin url() refs left")
