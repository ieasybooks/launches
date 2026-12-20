from math import *
from pathlib import Path
import numpy as np, skia as sk
from functools import lru_cache
from contextlib import contextmanager
from PIL import Image, ImageFont, ImageDraw, ImageFilter
from fontTools.svgLib.path import parse_path
from fontTools.pens.basePen import BasePen

W, H = 1080, 1920


def sat(x):
    return max(0, min(x, 1))


def mix(a, b, t):
    return a + (b - a) * t


def smooth(t):
    a = sat(t)
    return a * a * (3 - 2 * a)


def sm(t, a, b):
    return smooth((t - a) / (b - a))


def pulse(t, a, b, d):
    return sm(t, a, b) * (1 - sm(t, b, d))


def wind(t, a, b, c, d):
    return sm(t, a, b) * (1 - sm(t, c, d))


class PP(BasePen):
    def __init__(self):
        super().__init__(None)
        self.p = sk.Path()

    def _moveTo(self, p):
        self.p.moveTo(*p)

    def _lineTo(self, p):
        self.p.lineTo(*p)

    def _curveToOne(self, a, b, c):
        self.p.cubicTo(*a, *b, *c)

    def _qCurveToOne(self, a, b):
        self.p.quadTo(*a, *b)

    def _closePath(self):
        self.p.close()


@lru_cache(maxsize=2200)
def path(d):
    p = PP()
    parse_path(d, p)
    return p.p


def shape(d):
    if isinstance(d, sk.Path):
        return d
    if isinstance(d, str):
        return path(d)
    p = sk.Path()
    p.moveTo(*d[:2])
    for i in range(2, len(d), 2):
        p.lineTo(d[i], d[i + 1])
    return p


@lru_cache(512)
def rgba(c):
    if isinstance(c, int):
        return c
    c = c.strip("#")
    if len(c) == 3:
        c = "".join(v * 2 for v in c)
    return int((c[6:] or "ff") + c[:6], 16)


def alpha(c, a):
    return (int(255 * sat(a)) << 24) | (rgba(c) & 0xFFFFFF)


def grad(x1, y1, x2, y2, *cols):
    return sk.GradientShader.MakeLinear([(x1, y1), (x2, y2)], list(map(rgba, cols)))


def paint(color, w=0, blur=0):
    p = sk.Paint(AntiAlias=True)
    if isinstance(color, sk.Shader):
        p.setShader(color)
    else:
        p.setColor(rgba(color))
    if w:
        p.setStyle(sk.Paint.kStroke_Style)
        p.setStrokeWidth(w)
        p.setStrokeCap(sk.Paint.kRound_Cap)
        p.setStrokeJoin(sk.Paint.kRound_Join)
    if blur:
        p.setMaskFilter(sk.MaskFilter.MakeBlur(sk.BlurStyle.kNormal_BlurStyle, blur))
    return p


def rct(x, y, w, h):
    return sk.Rect.MakeXYWH(x, y, w, h)


def box(c, x, y, w, h, r, fill, stroke=0, blur=0):
    c.drawRoundRect(rct(x, y, w, h), r, r, paint(fill, stroke, blur))


def cir(c, x, y, r, color, stroke=0, blur=0):
    c.drawCircle(x, y, r, paint(color, stroke, blur))


def line(c, x, y, x2, y2, color, w=2):
    c.drawLine(x, y, x2, y2, paint(color, w))


def P(c, d, color, w=0, blur=0):
    c.drawPath(shape(d), paint(color, w, blur))


@contextmanager
def tx(c, x=0, y=0, s=1, a=0, sy=None):
    c.save()
    if x or y:
        c.translate(x, y)
    if a:
        c.rotate(a)
    if s != 1 or sy != None:
        c.scale(s, s if sy == None else sy)
    try:
        yield c
    finally:
        c.restore()


@contextmanager
def clip(c, path):
    c.save()
    if isinstance(path, tuple):
        if len(path) == 3:
            p = sk.Path().addCircle(*path)
        elif len(path) == 5:
            p = sk.Path().addRoundRect(rct(*path[:4]), path[4], path[4])
        else:
            p = sk.Path().addOval(rct(*path))
    else:
        p = shape(path)
    c.clipPath(p, doAntiAlias=True)
    try:
        yield c
    finally:
        c.restore()


def frompil(im):
    return sk.Image.fromarray(
        np.asarray(im.convert("RGBA")), colorType=sk.ColorType.kRGBA_8888_ColorType
    )


def topil(im):
    return Image.fromarray(im.toarray(colorType=sk.ColorType.kRGBA_8888_ColorType))


bilin = sk.SamplingOptions(sk.FilterMode.kLinear)
bic = sk.SamplingOptions(sk.CubicResampler.Mitchell())


def photo(c, im, x, y, w=None, h=None, a=1, hi=False):
    if w == None:
        w = im.width()
    if h == None:
        h = w * im.height() / im.width()
    c.drawImageRect(
        im,
        rct(x, y, w, h),
        bic if hi else bilin,
        sk.Paint(Alphaf=sat(a), AntiAlias=True),
    )


def snap(fn, *args, w=W, h=H, **kw):
    off = sk.Surface(w, h)
    c = off.getCanvas()
    c.clear(0)
    fn(c, *args, **kw)
    return off.makeImageSnapshot()


@lru_cache(72)
def fontFile(font, size):
    filename = {
        "ui": "plex400",
        "u": "copy",
        "n": "naskh620",
        "b": "naskh700",
        "nl": "naskh400",
        "i": "inter600",
        "ib": "inter720",
        "ix": "inter720",
        "il": "inter500",
    }[font]
    return ImageFont.truetype("art/fonts/" + filename + ".ttf", size)


@lru_cache(260)
def glyphs(t, size, font, color):
    density = 2 if size >= 52 else 3
    f = fontFile(font, int(size * density))
    l, top, r, b = f.getbbox(t)
    im = Image.new("RGBA", (r - l + 20, b - top + 20))
    k = rgba(color)
    ImageDraw.Draw(im).text(
        (10 - l, 10 - top),
        t,
        font=f,
        fill=((k >> 16) & 255, (k >> 8) & 255, k & 255, (k >> 24) & 255),
    )
    im = im.crop(im.getbbox())
    return frompil(im), im.width / density, im.height / density


def text(c, t, x, y, size, color, font="u", align=0, mw=None, opacity=1):
    if not t or opacity < 0.01:
        return
    im, w, h = glyphs(t, size, font, color)
    if mw and w > mw:
        h = h * mw / w
        w = mw
    photo(c, im, x - w * (1 - align) / 2, y - h / 2, w, h, opacity)
    return w


def brand(c, x, y, size, col="0c675d", dots="bb7226"):
    with tx(c, x - size / 2, y - size / 2, size / 64):
        P(
            c,
            "M56 4c-2 12-8 19-20 22l11 3c6 2 8 7 3 12-7 7-20 11-31 8C8 46 4 38 7 26l3-7c0 15 7 23 22 20l9-3-15-4c-5-2-6-6-2-11C33 11 44 7 56 4Z",
            col,
        )
        P(c, "m22 55 5-4 5 5-5 5Zm12 0 5-5 5 5-5 5Z", dots)


def ease(q):
    q = sat(q)
    return q**3 * (10 + q * (6 * q - 15))


def step(t, a, b):
    return ease((t - a) / (b - a))


def out(t, a, b):
    return 1 - (1 - sat((t - a) / (b - a))) ** 4


def around(c, x, y, s):
    k = tx(c, x * (1 - s), y * (1 - s), s)
    return k


def fade(c, a):
    return _fade(c, sat(a))


@contextmanager
def _fade(c, a):
    if a >= 0.999:
        yield
    else:
        c.saveLayerAlpha(None, round(a * 255))
        yield
        c.restore()


def texture(c, im, opacity=1):
    c.drawImage(im, 0, 0, bilin, sk.Paint(Alphaf=sat(opacity)))


def stroke(c, pts, t, width, color):
    if t <= 0:
        return
    p = shape(pts)
    m = sk.PathMeasure(p, False)
    dist = m.getLength()
    pp = sk.Path()
    m.getSegment(0, min(dist * t, dist), pp, True)
    c.drawPath(pp, paint(color, width))
