"""The toasts' progress bars, drawn smooth (owner 12-17, v4 review: "the progress bar under the alert itself is jumping
in cuts in the whole video"). The cause was the recorder, not the edit: capture/tut/grab.py v4 notices a new frame on
32 sampled rows of the screen, and a toast's bar (2 CSS px, the toast's foot: app/assets/stylesheets/toast.css) lies
between them, so while nothing else moved its draining was saved only by the grabber's quarter-second fallback and the
film showed it in steps of 15 frames.

Every bar in each take's "toasts" spans (scripts/tut/toasts.py) is found frame by frame (a run of the bar's green along
its rows), followed while it stays put (a toast entering, or pushed back by a newer one, moves: a new stretch), and its
moving end (the left one in Arabic: transform-origin right) fitted with the straight line the site draws (scaleX from
Date.now(), a constant rate). A toast the pointer rested on was paused by the site (toast_controller.js pauses under the
mouse); in the film such a bar drains in one steady line from its first step to its last instead (owner 12-17: "draw
it draining steadily over its whole time on screen"). Per stretch the bar's and the toast's colours are sampled row by
row (2× recording: a CSS px is two rows), and the lot goes into src/data/tut-takes.json as "bars"; src/tut/TutFilm.tsx
(ToastBar) paints the toast's background over the bar's whole moving range and the bar from the fitted line on top.

usage: uv run --with numpy python scripts/tut/toastbars.py <take> [<take> …]"""
import collections, json, math, pathlib, subprocess, sys
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / "src/data/tut-takes.json"
FFMPEG = "ffmpeg"
FPS = 60.0
X0, X1, Y0, Y1 = 470, 1066, 100, 210  # the band the toasts sit in (screen CSS px)
MIN_RUN = 8        # device px of green along a row that make a bar row
MIN_REST = 0.4     # s a bar must stay put to be redrawn
STEP = 0.4         # device px: a smaller change of the moving end is the video's noise
PAUSE = 0.6        # s between two steps: the site had paused the toast (the pointer on it)
MARGIN = 8         # device px kept as recorded at each end of the bar (the toast's rounded corners)


def green(f):
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    return (g > 150) & (g - r > 35) & (g - b > 12) & (r < 200)


def bars_in(mask, metric):
    """The bars in one frame: [(top row, bottom row, left, right, left_sub, right_sub)], device px of the band."""
    counts = mask.sum(1)
    rows = np.nonzero(counts >= MIN_RUN)[0]
    out, i = [], 0
    while i < len(rows):
        j = i
        while j + 1 < len(rows) and rows[j + 1] == rows[j] + 1:
            j += 1
        y0, y1 = int(rows[i]), int(rows[j])
        core = y0 + int(np.argmax(counts[y0:y1 + 1]))
        xs = np.nonzero(mask[core])[0]
        # the longest run along the core row
        cuts = np.nonzero(np.diff(xs) > 3)[0]
        starts = np.r_[0, cuts + 1]
        ends = np.r_[cuts, len(xs) - 1]
        k = int(np.argmax(xs[ends] - xs[starts]))
        left, right = int(xs[starts[k]]), int(xs[ends[k]])
        if right - left >= MIN_RUN:
            # the end pixels' coverage, from the green's strength (g − r) across the bar's rows
            m = metric[y0:y1 + 1].mean(0)
            full = float(np.median(m[left:right + 1]))
            def cov(i, side):
                if i < 0 or i >= len(m):
                    return 0.0
                near = m[max(0, i - 12):max(0, i - 3)] if side < 0 else m[i + 3:i + 12]
                base = float(np.median(near)) if len(near) else 4.0
                return min(1.0, max(0.0, (float(m[i]) - base) / max(1.0, full - base)))
            out.append((y0, y1, left, right, left - cov(left - 1, -1), right + 1 + cov(right + 1, 1)))
        i = j + 1
    return out


def frames(file, t0, t1, w, h, x, y):
    f0 = math.ceil(t0 * FPS)
    n = int(round((t1 - f0 / FPS) * FPS))
    p = subprocess.Popen([FFMPEG, "-v", "error", "-ss", f"{f0 / FPS:.6f}", "-i", str(file), "-frames:v", str(n), "-vf",
                          f"crop={w}:{h}:{x}:{y}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    k = 0
    while True:
        b = p.stdout.read(w * h * 3)
        if len(b) < w * h * 3:
            break
        yield (f0 + k) / FPS, np.frombuffer(b, np.uint8).reshape(h, w, 3).astype(np.int16)
        k += 1
    p.wait()


def stretches(file, t0, t1, dpr):
    w, h, x, y = (X1 - X0) * dpr, (Y1 - Y0) * dpr, X0 * dpr, Y0 * dpr
    live, done = [], []
    for t, f in frames(file, t0, t1, w, h, x, y):
        mask = green(f)
        metric = f[..., 1] - f[..., 0]
        seen = bars_in(mask, metric)
        nxt = []
        for b in seen:
            hit = None
            for s in live:
                last = s["f"][-1][1]
                if abs(b[0] - last[0]) <= 0 and abs(b[1] - last[1]) <= 1 and (abs(b[3] - last[3]) <= 2 or abs(b[2] - last[2]) <= 2) \
                        and (b[3] - b[2]) <= (last[3] - last[2]) + 3:
                    hit = s
                    break
            if hit is None:
                hit = {"f": [], "first": [], "last": collections.deque(maxlen=60)}
            else:
                live.remove(hit)
            hit["f"].append((t, b))
            if len(hit["first"]) < 6:
                hit["first"].append((t, b, f))
            hit["last"].append((t, b, f))
            nxt.append(hit)
        done += live
        live = nxt
    done += live
    # stretches long enough (a few frames of each kept for the colours)
    return [s for s in done if s["f"][-1][0] - s["f"][0][0] >= MIN_REST]


def fit(s, dpr):
    ts = np.array([q[0] for q in s["f"]])
    ls = np.array([q[1][4] for q in s["f"]])
    rs = np.array([q[1][5] for q in s["f"]])
    moving = "left" if np.std(ls) > np.std(rs) else "right"
    fixed = float(np.median(rs if moving == "left" else ls))
    # from the frame the toast has settled (its fixed end in place: an entering toast ends its scale-in)
    fx = rs if moving == "left" else ls
    k0 = next(i for i in range(len(fx)) if abs(fx[i] - fixed) <= 0.5)
    ts, ls, rs = ts[k0:], ls[k0:], rs[k0:]
    xs = ls if moving == "left" else rs
    on = [0] + [i for i in range(1, len(xs)) if abs(xs[i] - xs[i - 1]) > STEP]
    to, xo = ts[on], xs[on]
    gaps = np.diff(to) if len(to) > 1 else np.array([0.0])
    paused = bool(gaps.max() > PAUSE)
    if paused or len(to) < 3:
        slope = (xo[-1] - xo[0]) / max(1e-6, to[-1] - to[0])
        a = xo[0] - slope * to[0]
    else:
        slope, a = np.polyfit(to, xo, 1)
    res = float(np.abs(xo - (a + slope * to)).max())
    y0 = min(q[1][0] for q in s["f"])
    y1 = max(q[1][1] for q in s["f"])
    # rows: the bar's, and two either side (its anti-aliased edges, and the video's colour, which is stored for 2 × 2
    # pixels and spreads the green a row further)
    ra, rb = y0 - 2, y1 + 2
    start = float(xs[0]) if moving == "left" else float(fixed)
    end = float(fixed) if moving == "left" else float(xs[0])
    lo, hi = min(start, end) + MARGIN, max(start, end) - MARGIN
    # colours: the bar's from the first frames (long), the toast's where the bar has gone (late frames)
    bar_s, bg_s = [], []
    for t, b, f in s["first"]:
        c0, c1 = b[2] + 4, b[3] - 4
        if c1 - c0 >= 8:
            bar_s.append(f[ra:rb + 1, c0:c1])
    for t, b, f in reversed(s["last"]):
        c0, c1 = (int(lo) + 2, b[2] - 4) if moving == "left" else (b[3] + 4, int(hi) - 2)
        if c1 - c0 >= 10:
            bg_s.append(f[ra:rb + 1, c0:c1])
        if len(bg_s) >= 6:
            break
    if not bar_s or not bg_s:
        return None, f"no colour sample (bar {len(bar_s)}, toast {len(bg_s)})"
    bar = np.median(np.concatenate(bar_s, 1), 1).round().astype(int).tolist()
    bg = np.median(np.concatenate(bg_s, 1), 1).round().astype(int).tolist()
    k = 1 / dpr
    out = {
        "from": round(float(ts[0]), 4), "to": round(float(ts[-1]) + 1 / FPS, 4),
        "x": round(X0 + lo * k, 3), "x2": round(X0 + hi * k, 3), "y": round(Y0 + ra * k, 3), "row": k,
        "moving": moving, "a": round(float(X0 + a * k), 4), "b": round(float(slope * k), 5),
        # (the recorded end's distance from the line at the start: the drawn end eases from it onto the line)
        "r0": round(float((xs[0] - (a + slope * ts[0])) * k), 3),
        "bar": bar, "bg": bg, "paused": paused,
    }
    return out, f"{len(on)} steps, residual {res:.2f} px, rate {slope * k:.1f} css px/s{' (paused: one steady line)' if paused else ''}"


def main():
    data = json.loads(DATA.read_text())
    for take in sys.argv[1:]:
        T = data[take]
        dpr = T.get("dpr", 2)
        out = []
        for t0, t1 in T.get("toasts") or []:
            for s in stretches(ROOT / "public" / T["file"], t0, t1, dpr):
                bar, why = fit(s, dpr)
                print(f"{take} {s['f'][0][0]:8.3f}–{s['f'][-1][0]:8.3f} rows {s['f'][0][1][0]}–{s['f'][0][1][1]}: {why}")
                if bar:
                    out.append(bar)
        T["bars"] = out
    DATA.write_text(json.dumps(data, ensure_ascii=False))


if __name__ == "__main__":
    main()
