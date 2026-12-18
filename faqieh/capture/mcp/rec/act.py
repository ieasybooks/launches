"""Natural-paced input for takes. Every pointer position and action is logged on the Take (Mac clock), so the edit
can draw the cursor (CDP input draws none) and cut on actions."""
import json, math, time
import s

class Actor:
    def __init__(self, sess, take=None, start=(1100, 700), scale=2):
        # With DSF 2 emulated in a 1x window, Chrome reads dispatched mouse coordinates as device pixels, so they are
        # sent multiplied by the DSF; everything logged stays in CSS px.
        self.sess, self.take, self.pos, self.scale = sess, take, start, scale

    def calibrate(self):
        """Chrome reads dispatched coordinates as device px when the tab is the window's front tab and as CSS px
        otherwise; measure which by sending one move and reading what the page received."""
        s.js(self.sess, "window.__fqMove = null; window.addEventListener('mousemove', e => window.__fqMove = [e.clientX, e.clientY], {capture: true, once: true}); 1")
        s.mouse(self.sess, "mouseMoved", 400, 300)
        time.sleep(0.25)
        got = s.js(self.sess, "window.__fqMove")
        self.scale = 400 / got[0] if got and got[0] else 1
        self.scale = 2 if self.scale > 1.5 else 1
        self.pos = (400 / self.scale, 300 / self.scale)
        return self.scale

    def _mouse(self, kind, x, y, button="none", clicks=0):
        s.mouse(self.sess, kind, x * self.scale, y * self.scale, button, clicks)

    def mark(self, label, **extra):
        if self.take: self.take.mark(label, **extra)

    def glide(self, x, y, dur=None):
        x0, y0 = self.pos
        dist = math.hypot(x - x0, y - y0)
        dur = dur if dur is not None else min(0.85, 0.28 + dist / 1800)
        steps = max(8, int(dur * 60))
        t0 = time.time()
        self.mark("glide", x0=x0, y0=y0, x=x, y=y, dur=dur)
        for i in range(1, steps + 1):
            u = i / steps
            e = u * u * (3 - 2 * u)  # smoothstep
            self._mouse("mouseMoved", x0 + (x - x0) * e, y0 + (y - y0) * e)
            lag = t0 + dur * u - time.time()
            if lag > 0: time.sleep(lag)
        self.pos = (x, y)

    def click(self, x, y, label="click", pause=0.35):
        self.glide(x, y)
        time.sleep(0.12)
        self.mark("press", x=x, y=y, what=label)
        self._mouse("mousePressed", x, y, "left", 1)
        time.sleep(0.08)
        self._mouse("mouseReleased", x, y, "left", 1)
        self.mark("release", x=x, y=y, what=label)
        time.sleep(pause)

    def el(self, js_expr):
        """Centre of the element a JS expression returns (CSS px), scrolled into view instantly."""
        r = s.js(self.sess, f"(() => {{ const e = {js_expr}; if (!e) return null; e.scrollIntoView({{block: 'nearest', behavior: 'instant'}}); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width, r.height]; }})()")
        if not r: raise RuntimeError("no element: " + js_expr)
        return r

    def click_el(self, js_expr, label, pause=0.35):
        x, y, *_ = self.el(js_expr)
        self.click(x, y, label, pause)

    def wait_for(self, js_cond, timeout=30, step=0.15):
        t = time.time()
        while time.time() - t < timeout:
            if s.js(self.sess, f"!!({js_cond})"): return True
            time.sleep(step)
        raise RuntimeError("timed out waiting for: " + js_cond)

    def paste(self, text, label="paste"):
        self.mark("paste", text=text, what=label)
        s.insert(self.sess, text)

    def type(self, text, cps=14, label="type"):
        """Key-by-key typing with a little human jitter."""
        self.mark("type-start", text=text, what=label)
        for i, ch in enumerate(text):
            s.insert(self.sess, ch)
            time.sleep((1 / cps) * (0.75 + 0.5 * ((i * 7919) % 13) / 13))
        self.mark("type-end", what=label)

    def key(self, k, code=None, vk=None, mods=0, label=None):
        self.mark("key", key=k, what=label or k)
        s.key(self.sess, k, code, vk, mods)

def by_text(sel, text, exact=True):
    """JS expression: the smallest visible element matching sel whose text (icon glyphs dropped) is/contains text."""
    t = json.dumps(text)
    cmp = f"x === {t}" if exact else f"x.includes({t})"
    return (f"[...document.querySelectorAll({json.dumps(sel)})].filter(e => {{ const r = e.getBoundingClientRect(); "
            f"const x = (e.innerText || e.getAttribute('aria-label') || '').replace(/[\\uE000-\\uF8FF]/g, '').replace(/\\s+/g, ' ').trim(); "
            f"return r.width > 0 && r.height > 0 && ({cmp}); }}).sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height)[0]")
