"""One browser window, no camera movement. Each step has a single cue."""

from ink import *
from timing import *
import json

CREAM = "fff8e8"
PAPER = "f8f5ee"
INK = "28241f"
DEEP = "09594f"
HONEY = "ffbb66"
L = 121
R = W - L
X = 540
SW = R - L
U = SW / 360
TOP = 365
BAR = TOP + 102
BOTTOM = 920
DPR = 6
HERO = 1350
site = Path("art/site/hello")
ev = json.loads((site / "evidence.json").read_text())
AR = ev["copied"].strip()
assert ev["events"]["option0"] == WORD and AR == "مرحبا"


@lru_cache(None)
def ground(width=W, height=H):
    y, x = np.mgrid[0:height, 0:width].astype("f")
    v = y / (height - 1)
    u = x / (width - 1)
    glow = np.exp(-1.65 * (((u - 0.46) / 0.66) ** 2 + ((v - 0.41) / 0.57) ** 2))
    a = (
        np.array([5.0, 60.0, 57.0])[None, None, :]
        + glow[:, :, None] * np.array([8.0, 45.0, 37.0])[None, None, :]
        + (1 - v[:, :, None]) * [0.55, 9, 10]
    )
    # Very faint ruled paper, as on the site's social card.
    lines = (y - height // 2 - 45) % 90 == 0
    a[lines] += [5.0, 9.0, 7.0]
    return frompil(Image.fromarray(np.uint8(np.clip(a, 0, 255))))


@lru_cache(32)
def take(src, rect, width):
    x, y, w, h = rect
    with Image.open(site / (src + ".png")) as raw:
        img = raw.crop(tuple(round(q * DPR) for q in (x, y, x + w, y + h)))
        return frompil(
            img.convert("RGB").resize(
                (round(width), round(width * h / w)), Image.Resampling.LANCZOS
            )
        )


def paste(c, src, rect, x, y, width, a=1):
    photo(c, take(src, rect, round(width)), round(x), round(y), a=a)


def titlemark(c, y, scale=1):
    with tx(c, X + 8, y, scale):
        brand(c, 82, -2, 100, CREAM, HONEY)
        text(c, "يُملي", -53, 3, 93, CREAM, "b")


def headline(c, t, intro=True):
    # Keep the instructions on one baseline. Each incoming line appears
    # only after the preceding letterforms have cleared it.
    captions = [
        (-1.0, SPACE_PROMPT, "اكتب بالعربي بكيبورد إنجليزي"),
        (SPACE_PROMPT, COPY_PROMPT, "اضغط زر المسافة"),
        (COPY_PROMPT, TOAST + 0.084, "انسخ النص العربي"),
        (TOAST + 0.084, CLOSE + 0.12, "تمّ النسخ"),
    ]
    for i, (a, b, label) in enumerate(captions):
        if i == 0 and not intro:
            continue
        entering = sm(t, a - 0.032, a + 0.167)
        leaving = sm(t, b - 0.16, b + 0.003)
        visible = entering * (1 - leaving)
        if visible < 0.002:
            continue
        y = 259 + 13 * (1 - entering) - 12 * leaving
        with fade(c, visible):
            text(
                c,
                label,
                583 if i == 3 else X,
                y,
                78 if i == 0 else 79,
                CREAM,
                "n",
                mw=822,
            )
            if i == 3:
                k = out(t, a + 0.04, a + 0.33)
                with tx(c, 403, y + 1, 0.83 + 0.17 * k):
                    cir(c, 0, 0, 28, HONEY)
                    stroke(
                        c, "M-12 -1 L-3 9 14 -11", sm(t, a + 0.08, a + 0.37), 5.75, DEEP
                    )


@lru_cache(None)
def window_base():
    def draw(c):
        for dy, bl, opacity in [(37, 46, 0.22), (13, 12, 0.1), (3, 4, 0.13)]:
            box(c, L, TOP + dy, SW, BOTTOM - TOP, 44, alpha("001e1b", opacity), blur=bl)
        box(c, L, TOP + 9, SW, BOTTOM - TOP, 44, "d7d1c3")
        with clip(c, (L, TOP, SW, BOTTOM - TOP, 44)):
            box(c, L, TOP, SW, BOTTOM - TOP, 0, PAPER)
            box(c, L, TOP, SW, 102, 0, grad(0, TOP, 0, BAR, "fffdf7", "efeae0"))
            line(c, L, BAR - 1, R, BAR - 1, "d8d2c4", 2)
            for i in range(3):
                cir(c, L + 50 + 26 * i, TOP + 51, 8, "bbb3a5")
            text(c, "yoom.ly", 562, TOP + 53, 55, DEEP, "i")
            with tx(c, 411, TOP + 51):
                box(c, -12, -2, 25, 19, 4, DEEP, 3.3)
                P(c, "M-8 -2 V-9 C-8 -22 8 -22 8 -9 V-2", DEEP, 3.3)
            with tx(c, R - 69, TOP + 53):
                P(c, "M14 -6 A16 16 0 1 0 14 7 M14 -16 V-5 H3", "8c8375", 3.6)
            paste(c, "result0", (0, 46, 360, 40), L, BAR + 16, SW)
            # Preserve the thin rule, with breathing room below the buttons.
            paste(c, "result0", (0, 86, 360, 5), L, BAR + 121, SW)
            # Keep the descenders from the site masthead out of this toolbar crop.
            box(c, L + 240 * U, BAR + 15, 44 * U, 5 * U, 0, PAPER)
        box(c, L, TOP, SW, BOTTOM - TOP, 44, "faeed5a0", 1.8)

    return snap(draw)


def key_at(t):
    if t < FIRST[0]:
        return "init"
    if t >= TOAST:
        return "copied"
    if t >= COMMIT:
        return "result0"
    if t >= MENU:
        return "option0"
    return f"0-{sum(t >= p for p in FIRST)}"


Y = 689
RIGHT = 879
WORD_X = 445
WORD_Y = 617
RATIO = 458 / 684
AR_X = WORD_X + (363 + 647) * 0.5 * RATIO
AR_Y = WORD_Y + (57 + 187) * 0.5 * RATIO
WORDRECT = (231, 100, 114, 37)
GOLDINK = "af570c"
PEN = "c6721d"


def shade(u, v, t):
    a, b = rgba(u), rgba(v)
    return 0xFF000000 | sum(
        (round(mix((a >> i) & 255, (b >> i) & 255, t)) << i) for i in (16, 8, 0)
    )


@lru_cache(None)
def imprint(key, part):
    """Lift the original glyphs off their paper. Keep the Arabic joining intact."""
    with Image.open(site / (key + ".png")) as raw:
        p = np.array(
            raw.crop((231 * 6, 100 * 6, 345 * 6, 137 * 6)).convert("RGB"),
            dtype=np.float32,
        )
    fg = np.array([40.0, 36.0, 31.0])
    bg = np.array([248.0, 245.0, 238.0])
    a = np.clip(((bg - p) / (bg - fg)).mean(2), 0, 1)
    h, w = a.shape
    if part == "ha":
        # This boundary is inside the connection to baa. Avoid its dot.
        r, c = np.mgrid[:h, :w]
        a *= (c >= 424) & (c < 522) & (r < 159)
    elif part == "seven":
        j = {
            "0-4": (383, 434),
            "0-5": (330, 382),
            "0-6": (270, 321),
            "0-7": (214, 265),
            "option0": (214, 265),
        }[key]
        a[:, : round(j[0] / RATIO)] = 0
        a[:, round(j[1] / RATIO) :] = 0
    # Raster alpha is retained separately so that the same captured letter
    # can be lit in the editor and carried to the end card.
    return a


@lru_cache(180)
def word_ink(key, part, color):
    mask = imprint(key, part)
    out = np.zeros((*mask.shape, 4), "uint8")
    out[:, :, :3] = [(rgba(color) >> i) & 255 for i in (16, 8, 0)]
    out[:, :, 3] = np.rint(255 * mask)
    return frompil(Image.fromarray(out))


def arabic(c, t, arrival=1.0, carry=0.0, finish=(X, 550, 1.0)):
    # The real output is visible continuously through to the final comparison.
    cx, cy, scale = finish
    progress = step(t, CLOSE + 0.055, CLOSE + 0.773)
    sz = RATIO * mix(1.0, 1.235 * scale, progress)
    mid_x = mix(AR_X, cx + 258 * scale, progress)
    mid_y = mix(AR_Y, cy, progress) + 11 * (1 - arrival)
    x = mid_x - 505 * sz
    y = mid_y - 122 * sz
    ink = CREAM if carry >= 0.59 else INK
    accent = HONEY if carry >= 0.60 else GOLDINK
    flash = sm(t, LINK + 0.281, LINK + 0.495)
    photo(c, word_ink("result0", "all", ink), x, y, 684 * sz, 222 * sz, arrival, True)
    if flash > 0:
        photo(
            c,
            word_ink("result0", "ha", accent),
            x,
            y,
            684 * sz,
            222 * sz,
            arrival * flash,
            True,
        )


def trace(c, t):
    # A brief visual explanation between Space and Copy. A single ink stroke
    # connects the numeral below the editor to the corresponding Arabic letter.
    f = sm(t, LINK, LINK + 0.535)
    release = sm(t, COPY_PROMPT - 0.075, COPY_PROMPT + 0.16)
    if f <= 0 or release >= 1:
        return
    linepath = "M540 958 C547 866 718 897 756 748"
    ink = grad(520, 966, 550, 743, "ffc476", "d48023", "b25f11")
    measure = sk.PathMeasure(path(linepath), False)
    length = measure.getLength()
    trace = sk.Path()
    measure.getSegment(release * length, sm(f, 0, 0.79) * length, trace, True)
    if release < 0.999:
        c.drawPath(trace, paint(ink, 7.6))
    if f > 0.58:
        with fade(c, 1 - sm(release, 0.54, 1)):
            stroke(
                c,
                "M722 765 Q748 750 757 741 Q760 756 773 778",
                sm(f, 0.57, 1),
                7.6,
                "b26012",
            )


def menu(c, t):
    p = out(t, MENU, MENU + 0.198)
    away = sm(t, SPACE + 0.003, COMMIT + 0.052)
    if p == 0 or away == 1:
        return
    with fade(c, p * (1 - away)), tx(c, 0, 12 * (1 - p) - 11 * away):
        box(c, 318, 767, 577, 125, 30, "754e2f20", blur=13)
        box(c, 318, 762, 577, 125, 30, "fffcf5")
        box(c, 318, 762, 577, 125, 30, "dcd6c6", 2)
        paste(c, "option0", (100, 161, 228, 44), 330, 771, 553)


def copy_button(c, t):
    start = COPY_PROMPT + 0.29
    p = sm(t, start, start + 0.71)
    a = wind(t, start, start + 0.211, COPY + 0.147, COPY + 0.481)
    if a <= 0.001:
        return
    w = 85.0625 * U
    h = 38 * U
    x = L + 18 * U
    y = BAR + 16 + 2 * U
    focus = wind(t, start + 0.179, start + 0.49, COPY + 0.087, TOAST + 0.212)
    if focus > 0:
        box(c, x - 5, y - 5, w + 10, h + 10, 24, alpha("c7761a", focus), 5)
    contact = pulse(t, COPY - 0.113, COPY + 0.01, COPY + 0.176)
    tipx = x + 139 + 192 * (1 - p) - 29 * sin(pi * p)
    tipy = y + 60 + 206 * (1 - p) + 15 * sin(pi * p)
    if COPY - 0.035 < t < COPY + 0.331:
        phase = out(t, COPY - 0.035, COPY + 0.324)
        cir(
            c,
            x + 139,
            y + 60,
            8 + 48 * phase,
            alpha("ffd685", 0.93 * (1 - sm(t, COPY + 0.04, COPY + 0.312))),
            5,
        )
    with fade(c, a), tx(c, tipx, tipy, 1 - 0.121 * contact, -4 + 3 * p):
        cursor = "M0 0 L9 59 22 46 35 69 47 62 34 40 55 36Z"
        P(c, cursor, "57401965", 6, 5)
        P(c, cursor, "fffcf4", 8)
        P(c, cursor, "1e302f")


def editor(c, t):
    name = key_at(t)
    if name == "init":
        line(c, RIGHT + 9, Y - 41, RIGHT + 9, Y + 41, "bf7425", 4)
        return
    if t < COMMIT:
        a = 1 - sm(t, SPACE + 0.016, COMMIT + 0.01)
        paste(c, name, WORDRECT, WORD_X, WORD_Y, 458, a)
        if t >= FIRST[3]:
            color = wind(t, FIRST[3] - 0.01, FIRST[3] + 0.102, SPACE, COMMIT)
            photo(
                c,
                word_ink(name, "seven", GOLDINK),
                WORD_X,
                WORD_Y,
                458,
                149,
                color * a,
                True,
            )
        line(c, RIGHT + 9, Y - 42, RIGHT + 9, Y + 42, alpha("bd6926", a), 4)
    if TOAST > t >= COMMIT:
        k = wind(t, COMMIT + 0.039, COMMIT + 0.167, COMMIT + 0.29, COMMIT + 0.498)
        line(c, RIGHT - 211, Y - 42, RIGHT - 211, Y + 42, alpha("bd6926", k), 4)
    if t >= COMMIT:
        trace(c, t)
        a = sm(t, COPY_PROMPT + 0.16, COPY_PROMPT + 0.33) * (
            1 - sm(t, TOAST - 0.091, TOAST + 0.23)
        )
        if a > 0:
            with fade(c, a):
                stroke(
                    c,
                    "M877 773 Q809 762 684 777",
                    out(t, COPY_PROMPT + 0.175, COPY_PROMPT + 0.645),
                    6,
                    PEN,
                )
    menu(c, t)
    copy_button(c, t)
    if TOAST <= t < CLOSE + 0.094:
        k = out(t, TOAST, TOAST + 0.268) * (1 - sm(t, CLOSE - 0.158, CLOSE + 0.094))
        with fade(c, k), tx(c, 0, 19 * (1 - k)):
            with clip(c, (465, 777, 150, 99, 22)):
                paste(c, "copied", (149, 312.5, 62, 41.2), 464, 776, 152)


def keybody(c, w, h, pressed, face):
    # Contact shadows contract as each key seats, then reopen on release.
    drop = 9.45 * pressed
    side = shade("b5a78f", "c57c2d", face)
    top = shade("fffbef", "ffcb7c", face)
    bottom = shade("fbf2dd", "ffb355", face)
    box(
        c,
        -w / 2,
        -h / 2 + 16 - 2 * pressed,
        w,
        h,
        20,
        alpha("011b17", 0.239 - 0.072 * pressed),
        blur=9,
    )
    box(c, -w / 2, -h / 2 + 10, w, h, 19, side)
    box(
        c,
        -w / 2,
        -h / 2 + drop,
        w,
        h,
        19,
        grad(0, -h / 2 + drop, 0, h / 2 + drop, top, bottom),
    )
    box(c, -w / 2 + 1.6, -h / 2 + drop + 1.4, w - 3.2, h - 3.2, 17.5, "ffffff80", 2)
    line(
        c, -w / 2 + 18, -h / 2 + drop + 2, w / 2 - 18, -h / 2 + drop + 2, "ffffff61", 2
    )


def keys(c, t, finish=(X, 550, 1.0)):
    # The key legends reform as the exact Latin input below the wordmark.
    cx, cy, scale = finish
    offsets = [
        (0, 60.5),
        (68.5, 105.5),
        (116.5, 141),
        (145.5, 184.5),
        (187.5, 224.5),
        (235, 275.5),
        (282.5, 319.5),
    ]
    for j, (ch, at) in enumerate(zip(WORD, FIRST)):
        x = 540 + 109 * (j - 3)
        pressed = sm(t, at - 0.058, at + 0.009)
        k = pulse(t, at - 0.071, at + 0.011, at + 0.166)
        face = wind(t, at - 0.046, at, at + 0.062, at + 0.203)
        if ch == "7":
            face = max(
                face,
                wind(t, at - 0.026, at, FIRST[-1] + 0.108, SPACE_PROMPT + 0.085),
                sm(t, COMMIT + 0.015, LINK + 0.092),
            )
        if pressed < 1:
            a = 1 - pressed
            box(c, x - 46, 982, 92, 95, 19, alpha("c6f4e5", 0.064 * a))
            box(c, x - 46, 982, 92, 95, 19, alpha("e2fff7", 0.329 * a), 2.4)
        start = CLOSE + 0.035 + 0.012 * j
        vanish = sm(t, start, start + 0.238)
        if pressed > 0.001 and vanish < 1:
            with tx(c, x, 1027), fade(c, pressed * (1 - vanish)):
                keybody(c, 92, 90, k, face)
        # Keep the stagger small so the letters stay in reading order.
        f = step(t, start + 0.101, start + 0.783)
        left, right = offsets[j]
        end_x = cx + (-405 + 0.5 * (left + right)) * scale
        end_y = cy + (-1.5 if ch in "7b" else 5.4) * scale
        fg = shade("e1f1e9", INK, pressed)
        if vanish >= 0.63:
            fg = HONEY if ch == "7" else CREAM
        size = mix(56, 79 * scale, f)
        with tx(c, mix(x, end_x, f), mix(1026 + 9.45 * k, end_y, f), size / 79):
            text(c, ch, 0, 0, 79, fg, "i")
    vanish = sm(t, CLOSE - 0.045, CLOSE + 0.195)
    if vanish >= 1:
        return
    glow = wind(
        t, SPACE_PROMPT + 0.005, SPACE_PROMPT + 0.338, SPACE + 0.129, COMMIT + 0.357
    )
    k = pulse(t, SPACE - 0.093, SPACE + 0.015, SPACE + 0.209)
    with tx(c, 540, 1183 + 16 * vanish), fade(c, 1 - vanish):
        if glow:
            box(c, -202, -54, 404, 121, 30, alpha("f4af48", glow * 0.224), blur=26)
            box(c, -200, -56, 400, 122, 30, alpha(HONEY, glow), 4)
        keybody(c, 374, 89, k, glow)
        text(c, "space", 0, 9.45 * k - 1, 47, INK, "i")
        if SPACE - 0.04 < t < SPACE + 0.305:
            spread = out(t, SPACE - 0.04, SPACE + 0.34)
            with fade(
                c, wind(t, SPACE - 0.04, SPACE + 0.005, SPACE + 0.03, SPACE + 0.305)
            ):
                cir(c, 122, 9 * k, spread * 52, "fffae2", 5)


def arrow(c, t):
    prog = sm(t, CLOSE + 0.70, CLOSE + 1.21)
    stroke(c, "M496 547 Q566 580 632 538", sm(prog, 0, 0.75), 7, HONEY)
    stroke(c, "M600 531 Q625 529 638 533 Q632 551 625 564", sm(prog, 0.55, 1), 7, HONEY)


def outro(c, t):
    arrow(c, t)
    show = out(t, CLOSE + 0.795, CLOSE + 1.29)
    text(c, "yoom.ly", 540, 804 + 22 * (1 - show), 120, CREAM, "i", opacity=show)
    free = out(t, CLOSE + 0.96, CLOSE + 1.47)
    text(
        c, "مجانًا وبدون تسجيل", 540, 967 + 18 * (1 - free), 71, CREAM, "n", opacity=free
    )


def frame(c, t):
    texture(c, ground())
    with tx(c, 0, (H - HERO) / 2):
        move = step(t, CLOSE + 0.067, CLOSE + 0.712)
        titlemark(c, mix(118, 319, move), mix(0.92, 1.06, move))
        carry = sm(t, CLOSE + 0.053, CLOSE + 0.402)
        if carry < 1:
            headline(c, t)
            with fade(c, 1 - carry):
                texture(c, window_base())
                editor(c, t)
        if t >= COMMIT:
            arabic(c, t, arrival=out(t, COMMIT - 0.021, COMMIT + 0.113), carry=carry)
        keys(c, t)
        if t >= CLOSE + 0.64:
            outro(c, t)


def cover(c):
    texture(c, ground())
    with tx(c, 0, 285):
        titlemark(c, 118, 0.92)
        headline(c, 0)
        texture(c, window_base())
        editor(c, 5.1)
        arabic(c, 5.1)
        keys(c, 5.1)
