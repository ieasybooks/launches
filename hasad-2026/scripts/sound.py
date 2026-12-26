"""The film's sound: python3 scripts/sound.py <out.wav> [--ltr]   (needs numpy and soundfile)

Places the effects of audio/sfx on what happens in the picture. The slides, their pace and the data are read from the
source; the moments inside a slide are written here, so move them when its motion changes.
The English slides are the Arabic ones in a mirror: --ltr swaps the two ears for them.
"""
import re, sys, os, json, math, numpy as np, soundfile as sf
SR = 48000; LIB = "audio/sfx/"
film = open("src/Film.tsx").read()
quiet, two, burst, end = map(float, re.search(r"T = \{ quiet: ([\d.]+), two: ([\d.]+), burst: ([\d.]+), end: ([\d.]+) }", open("src/scenes/Launches.tsx").read()).groups())
cuts, at = {}, 0
for m in re.finditer(r'\{ id: "(\w+)", dur: ([\w.]+), view: \w+(?:, pace: ([\d.]+))?', film):
    d = end if m[2] == "T.end" else float(m[2]); cuts[m[1]] = (at, float(m[3] or 1)); at += d
TOTAL = at
year = json.load(open("src/data/year.json"))
rng = np.random.default_rng(7)
bank = {}
def load(n):
    if n not in bank:
        x, sr = sf.read(LIB + n + ".flac", always_2d=True); assert sr == SR; bank[n] = x.mean(1)
    return bank[n]
out = np.zeros((int((TOTAL + 1) * SR), 2)); log = []
def add(t, name, vol, hit=None, rate=1.0, pan=0.0, vary=0.05):
    """`t` is when the sound is heard: its peak (hit=None) or `hit` seconds into the file lands there."""
    x = load(name); r = rate * (1 + (rng.random() - .5) * 2 * vary)
    y = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)
    lead = (np.abs(x).argmax() if hit is None else hit * SR) / r
    i = int(t * SR - lead); y = y[max(0, -i):]; i = max(0, i)
    n = min(len(y), len(out) - i); a = (pan + 1) * math.pi / 4
    out[i:i + n, 0] += y[:n] * vol * math.cos(a) * 1.414; out[i:i + n, 1] += y[:n] * vol * math.sin(a) * 1.414
    log.append((round(t, 3), name, round(vol, 3)))
def G(cut):
    s, p = cuts[cut]; return lambda t: s + t / p
def bez(x1, y1, x2, y2):
    u = np.linspace(0, 1, 4001); X = 3*(1-u)**2*u*x1 + 3*(1-u)*u*u*x2 + u**3; Y = 3*(1-u)**2*u*y1 + 3*(1-u)*u*u*y2 + u**3
    return lambda k: float(np.interp(k, Y, X))  # when the ease reaches k

# the turns
for c, (s, _) in cuts.items():
    if c in ("launches", "faqieh", "musicless"): continue
    add(s + .36, "a_page_flip", .5, rate=1.0)
s = cuts["faqieh"][0]; add(s + .45, "lift", .28); add(s + .62, "a_page_flip", .6, rate=.78)
s = cuts["musicless"][0]; add(s + .3, "page", .4)

g = G("launches")
days = [31,28,31,30,31,30,31,31,30,31,30,31]; acc = 0
for m, d in enumerate(days):
    acc += d; add(g(.3 + 2.2 * math.acos(1 - 2 * min(1, acc / 365)) / math.pi), "tick", .13 + .01 * m, pan=.5 - m / 11)
add(g(quiet + .2), "page", .25)
for d in year["faqiehDays"].split()[::3]: add(g(quiet + .6 + (sum(days[:int(d[:2]) - 1]) + int(d[2:])) / 273 * 1.6), "tick", .07, pan=.5 - int(d[:2]) / 11)
add(g(two + .1), "page", .2)
for i in range(2): add(g(two + .15 + i * .14 + .16), "card", .42, pan=.15, rate=1 - .05 * i); add(g(two + .15 + i * .14 + .16), "tap", .2, pan=.15)
add(g(burst + .4), "card", .4, pan=.1); add(g(burst + .54), "card", .34, pan=.1, rate=.93)
add(g(burst + .22), "a_paper_gather", .3)
late = [l for l in year["launches"] if l["date"] >= "2026-10"]
for i, l in enumerate(late):
    add(g(burst + .5 + i * .23 + .3), "card", .5, rate=1 - .02 * (i % 3), pan={"10": .25, "11": -.15, "12": -.5}[l["date"][5:7]])
    add(g(burst + .5 + i * .23 + .3), "tap", .22)

g = G("aljam3")
for r in range(3):
    for j in range(0, 21, 2): add(g(1.05 + r * .62 + .95 * (j + 2.5) / 25), "card", .13 + .06 * rng.random(), pan=.5 - j / 20, vary=.14)
    add(g(1.05 + r * .62 + .93), "a_book_close", .16)

g = G("arabi")
for i in range(3): add(g(.82 + i * .12), "card", .25, rate=.95)
add(g(1.15), "pen", .75, hit=0)
add(g(2.6), "page", .2); add(g(2.62), "pen", .75, hit=0)
for j in range(7): add(g(3.75 + j * .17 + .12), "tick", .24, pan=.45 - j * .15)

g = G("baheth")
for i in range(3): add(g(.75 + i * .32 + .3), "page", .34); add(g(.75 + i * .32 + .1), "strike", .7, hit=.1)
for i in range(4): add(g(1.85 + i * .24 + .26), "page", .2, rate=1.08); add(g(1.85 + i * .24 + .08), "strike", .45, hit=.1)

g = G("faqieh"); f = lambda t: g(t + 2.3)
add(g(.95), "a_book_close", .22); add(g(2.15), "page", .2)
inv = bez(.3, 0, .12, 1)
for c in range(3, 137, 3):
    row = c % 12 == 0; add(f(1.35 + 3 * inv(c / 136.9)), "tick", .2 if row else .08, vary=.03, pan=.4 - .8 * (c % 12) / 12)
add(f(4.42), "card", .4)

g = G("mofied")
for i in range(3): add(g(.52 + i * .08), "card", .2)
for i in range(3): add(g(.65 + .62 * (i + 1) + .03), "tap", .42, pan=.3 - .3 * i)
add(g(2.72), "thud", .34)

g = G("musicless")
add(g(1.62), "rush", .6, hit=1.44, vary=0)   # it builds and is cut off as the bars drop
add(g(1.95), "a_paper_gather", .28)

g = G("free")
for i in range(6): add(g(.85 + i * .3 + .12), "a_slide", .26, rate=1.05, vary=.03); add(g(.85 + i * .3 + .23), "tick", .18)
add(g(3.4), "card", .42)

g = G("downloads"); inv = bez(.35, 0, .35, 1)
add(g(1.0), "card", .3, pan=.4)
for i in range(len(year["apps"])): add(g(1.05 + i * .22 + .16), "tap", .24, pan=.35)
for i, v in enumerate(("prophetMosque", "waqfeya", "shamelaWaqfeya")):
    n = round(year["books"][v] / 1e5)
    for j in range(0, n, 2): add(g(1.45 + i * .16 + 2.3 * inv((j + 3) / (n + 5))), "card", .11 + .05 * rng.random(), rate=.9, pan=.05 - .3 * i, vary=.12)
    add(g(1.45 + i * .16 + 2.3 * inv((n + 2) / (n + 5))), "a_book_close", .2, pan=.05 - .3 * i)

g = G("readers"); posts = sorted(year["telegram"]["circles"], key=lambda c: c["date"]); big = max(c["r"] for c in posts)
for i, c in enumerate(posts): add(g(.75 + i * .045 + .09), "a_pop", .07 + .26 * (c["r"] / big) ** 1.3, rate=1.12 - .42 * c["r"] / big, pan=(c["x"] / 456 - 1) * .5, vary=.04)

g = G("words")
for i in range(3):
    add(g(1.12 + i * .95), "paper", .34, pan=.2 if i % 2 == 0 else -.2)
    for s in range(5): add(g(1 + i * .95 + .36 + s * .06), "tick", .1)

g = G("recap")
for i in range(6): add(g(.58 + i * .09), "card", .3, pan=.25 if i % 2 == 0 else -.25)

g = G("next")
for i in range(11): add(g(.75 + i * .14 + .36), "a_page_flip", .3 + .015 * i, rate=1.1, vary=.08)
add(g(3.3), "breath", .12)

# a quiet room under it all; it goes still when the music goes
room = load("room"); bed = np.tile(room, int(len(out) / len(room)) + 2)[:len(out)]; T = np.arange(len(out)) / SR
env = np.clip(T / 1.2, 0, 1) * np.clip((TOTAL - T) / 1.6, 0, 1)
q = G("musicless")(1.62); q2 = cuts["free"][0]; env *= 1 - np.clip((T - q) / .05, 0, 1) * np.clip((q2 + .4 - T) / .6, 0, 1)
out += (bed * env * .085)[:, None]
out = out[:int(TOTAL * SR)]
if "--ltr" in sys.argv: out = out[:, ::-1]
pk = np.abs(out).max(); out *= 10 ** (-5 / 20) / pk
sf.write(sys.argv[1], out, SR, subtype="PCM_24"); print("events", len(log), "seconds", round(TOTAL, 1))
