# Usage: grab.py <xwd file> <out.mkv> — copies Xvfb's memory-mapped screen 60 times a second
# into ffmpeg until stdin closes or SIGTERM arrives.
import mmap, os, signal, struct, subprocess, sys, time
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
# (lossless x264 keeps up at 1.5x, 2160 x 1350; at 2x every frame is late and the file runs fast)
# GRAB_ENC=nvenc (main-pc's RTX 4070): lossless 4:4:4 H.264 on the GPU, which keeps up at 2x (2880 x 1800)
src = [ffmpeg, '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr0', '-s', f'{bytes_per_line // 4}x{height}', '-r', '60', '-i', '-']
if bytes_per_line // 4 != width:
    src += ['-vf', f'crop={width}:{height}:0:0']
if os.environ.get('GRAB_ENC') == 'nvenc':
    # the GPU takes the screen's own bgr0 (no CPU colour conversion, which could not keep up at 2x)
    enc = ['-c:v', 'h264_nvenc', '-preset', 'p1', '-tune', 'lossless', '-profile:v', 'high444p']
else:
    enc = ['-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0']
proc = subprocess.Popen(src + enc + [out], stdin=subprocess.PIPE, bufsize=0)
try:
    import fcntl
    fcntl.fcntl(proc.stdin.fileno(), 1031, 1 << 20)  # F_SETPIPE_SZ: a 1 MiB pipe, fewer blocking writes
except OSError:
    pass
view = memoryview(m)[offset:offset + size]  # written straight from the mapped screen, no copy per frame
stop = False
def handle(*_):
    global stop
    stop = True
signal.signal(signal.SIGTERM, handle)
period = 1 / 60
next_tick = time.perf_counter()
late = 0
frames = 0
while not stop:
    proc.stdin.write(view)
    frames += 1
    next_tick += period
    delay = next_tick - time.perf_counter()
    if delay > 0:
        time.sleep(delay)
    else:
        late += 1
proc.stdin.close()
proc.wait()
print(f'frames={frames} late={late}', file=sys.stderr)
