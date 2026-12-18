# Usage: grab.py <xwd file> <out.mkv> — the tutorial's 60 fps grabber: Xvfb's memory-mapped screen into ffmpeg until
# SIGTERM arrives.
#
# v4 (12-13, for Chrome drawing on the GPU, TUT_GPU): Chrome renders on the RTX 4070 and its frames are read back into
# Xvfb at 60 a second, but at uneven moments (±8 ms). A grab on a fixed clock (v3, phase-locked to the redraws, right
# for the software renderer) then took some frames twice and skipped the next: a scroll stepping 13 px a frame was
# recorded as 13 13 27 0 26 … So v4 captures each frame as it lands: it watches a few rows about every 0.3 ms, waits
# until a redraw has finished (1 ms quiet), copies the screen (checking nothing changed meanwhile), and queues it. The
# 60 fps clock then takes the oldest queued frame on each tick (a small jitter buffer: a frame that comes a little late
# waits for the next tick instead of being skipped), repeats the last when none came (a still screen), and drops the
# oldest only when more than GRAB_DEPTH wait (a burst). A copy is a few ms; a writer thread feeds ffmpeg.
# GRAB_MODE=phase: v3's fixed clock, phase-locked (tmp/tut/grab.v3.py).
#
# v5 (12-17): the toasts' bars. A toast's progress bar (2 CSS px, at the page's top centre) lies between the 32 sampled
# rows, so while nothing else moved its draining reached the film only through the quarter-second fallback, in steps
# (owner 12-17: "the progress bar under the alert itself is jumping"; v4's takes are mended in the edit,
# scripts/tut/toastbars.py). The band the toasts sit in is watched too, every third row of it (the bar is 4 rows tall
# at 2×): GRAB_BAND="x0,x1,y0,y1" in screen device px, by default the tutorial's 1536 × 864 window at 2× (CSS x
# 470–1066, y 100–210); GRAB_BAND=0 leaves it out.
import collections, cmath, math, mmap, os, queue, signal, struct, subprocess, sys, threading, time
path, out = sys.argv[1], sys.argv[2]
ffmpeg = os.environ.get('FFMPEG', 'ffmpeg')
with open(path, 'rb') as f:
    m = mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ)
header_size, = struct.unpack('>I', m[0:4])
fields = struct.unpack('>25I', m[0:100])
width, height, bpp, bytes_per_line, ncolors = fields[4], fields[5], fields[11], fields[12], fields[19]
offset = header_size + ncolors * 12
size = bytes_per_line * height
assert bpp == 32, bpp
src = [ffmpeg, '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr0', '-s', f'{bytes_per_line // 4}x{height}', '-r', '60', '-i', '-']
if bytes_per_line // 4 != width:
    src += ['-vf', f'crop={width}:{height}:0:0']
if os.environ.get('GRAB_ENC', 'nvenc') == 'nvenc':
    enc = ['-c:v', 'h264_nvenc', '-preset', 'p1', '-tune', 'lossless', '-profile:v', 'high444p']
else:
    enc = ['-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0']
proc = subprocess.Popen(src + enc + [out], stdin=subprocess.PIPE, bufsize=0)
try:
    import fcntl
    fcntl.fcntl(proc.stdin.fileno(), 1031, 1 << 20)  # F_SETPIPE_SZ: a 1 MiB pipe
except OSError:
    pass
view = memoryview(m)[offset:offset + size]
frames_q = queue.Queue(maxsize=int(os.environ.get('GRAB_QUEUE', 180)))
def writer():
    while True:
        buf = frames_q.get()
        if buf is None:
            return
        proc.stdin.write(buf)
w = threading.Thread(target=writer, daemon=True)
w.start()
stop = False
def handle(*_):
    global stop
    stop = True
signal.signal(signal.SIGTERM, handle)

P = 1 / 60
MODE = os.environ.get('GRAB_MODE', 'events')
NROWS = 16 if MODE == 'phase' else 32
ROWS = [int(height * (k + 0.5) / NROWS) for k in range(NROWS)]
BAND = os.environ.get('GRAB_BAND', '940,2132,200,420')
SPANS = [(r * bytes_per_line, (r + 1) * bytes_per_line) for r in ROWS]
if MODE != 'phase' and BAND != '0':
    bx0, bx1, by0, by1 = (int(v) for v in BAND.split(','))
    SPANS += [(r * bytes_per_line + bx0 * 4, r * bytes_per_line + bx1 * 4) for r in range(by0, min(by1, height), 3) if r not in ROWS]
def look():
    return b''.join(view[a:b] for a, b in SPANS)

t0 = time.perf_counter()
next_tick = t0
frames = late = 0

if MODE == 'phase':
    phasor, seen = 0j, 0
    last_look, last_change = look(), 0.0
    shift_total = 0.0
    while not stop:
        now = time.perf_counter()
        if now >= next_tick:
            frames_q.put(bytes(view))
            frames += 1
            if now - next_tick > 0.004:
                late += 1
            nxt = next_tick + P
            if seen >= 3:
                tgt = (cmath.phase(phasor) / (2 * math.pi) * P + P / 2) % P
                cur = (nxt - t0) % P
                d = (tgt - cur + P / 2) % P - P / 2
                step = max(-0.0004, min(0.0004, d))
                nxt += step
                shift_total += step
            next_tick = nxt
            continue
        s = look()
        if s != last_look:
            if now - last_change > 0.005:
                a = 2 * math.pi * (((now - t0) % P) / P)
                phasor = phasor * 0.95 + cmath.exp(1j * a) * 0.05 if seen else cmath.exp(1j * a)
                seen += 1
            last_change = now
            last_look = s
        time.sleep(0.0005 if next_tick - time.perf_counter() > 0.0015 else 0)
    stats = f'frames={frames} late={late} redraws={seen} shift={shift_total * 1000:.1f}ms'
else:
    SETTLE = float(os.environ.get('GRAB_SETTLE', 0.001))
    DEPTH = int(os.environ.get('GRAB_DEPTH', 3))
    fifo = collections.deque()
    last = bytes(view)
    last_look = look()
    changing, last_change, last_push = False, 0.0, t0
    captured = torn = repeats = drops = 0
    lat = []
    copy_ms = []
    while not stop:
        now = time.perf_counter()
        if now >= next_tick:
            # the clock's tick: the oldest frame waiting, else the last one again
            if fifo:
                while len(fifo) > DEPTH:
                    fifo.popleft()
                    drops += 1
                tc, last = fifo.popleft()
                lat.append(now - tc)
            else:
                repeats += 1
            frames_q.put(last)
            frames += 1
            if now - next_tick > 0.006:
                late += 1
            next_tick += P
            continue
        s = look()
        if s != last_look:
            if not changing:
                changing, t_first = True, now
            last_change, last_look = now, s
        elif changing and now - last_change >= SETTLE:
            c0 = time.perf_counter()
            buf = bytes(view)
            copy_ms.append(time.perf_counter() - c0)
            s2 = look()
            if s2 != last_look:
                # drawn over while it was copied: the next redraw's frame is taken once it settles
                torn += 1
                last_look, last_change = s2, time.perf_counter()
                t_first = last_change
                continue
            fifo.append((t_first, buf))
            captured += 1
            changing, last_push = False, time.perf_counter()
        elif not changing and now - last_push > 0.25:
            # a change the sampled rows did not see (a small spot between them) is still caught, within a quarter second
            buf = bytes(view)
            if look() == last_look:
                fifo.append((now, buf))
            last_push = time.perf_counter()
        time.sleep(0.0002)
    lat.sort()
    med = lat[len(lat) // 2] * 1000 if lat else 0
    copy_ms.sort()
    cm = copy_ms[len(copy_ms) // 2] * 1000 if copy_ms else 0
    stats = f'frames={frames} late={late} captured={captured} torn={torn} repeats={repeats} drops={drops} latency_med={med:.1f}ms copy_med={cm:.1f}ms'
frames_q.put(None)
w.join()
proc.stdin.close()
proc.wait()
print(stats, file=sys.stderr)
