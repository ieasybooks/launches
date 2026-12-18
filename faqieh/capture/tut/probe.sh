#!/usr/bin/env bash
# probe.sh <lang> <url> <out.png>: probe.mjs on a virtual screen, the whole screen saved as a picture
set -euo pipefail
cd "$(dirname "$0")/../.."
W=${TUT_W:-1536}; H=${TUT_H:-864}; DPR=${TUT_DPR:-2}
PW=$((W*DPR)); PH=$((H*DPR))
FB=$(mktemp -d /tmp/tut-fb-XXXX)
for n in $(seq 241 260); do if [ ! -e /tmp/.X$n-lock ]; then DISP=:$n; break; fi; done
${XVFB_BIN:-Xvfb} $DISP -screen 0 ${PW}x${PH}x24 -fbdir "$FB" -nocursor >/dev/null 2>&1 & XV=$!
trap 'kill $XV 2>/dev/null || true; rm -rf "$FB"' EXIT
sleep 1
DISPLAY=$DISP node capture/tut/probe.mjs "$1" "$2" &
NP=$!
sleep ${PROBE_AT:-9}
python3 - "$FB/Xvfb_screen0" "$3" <<'PY'
import mmap, struct, subprocess, sys
f = open(sys.argv[1], 'rb'); m = mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ)
hs, = struct.unpack('>I', m[0:4]); fl = struct.unpack('>25I', m[0:100])
w, h, bpl, nc = fl[4], fl[5], fl[12], fl[19]
off = hs + nc * 12
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr0', '-s', f'{bpl//4}x{h}', '-i', '-', '-frames:v', '1', '-vf', f'crop={w}:{h}:0:0', sys.argv[2]], input=bytes(m[off:off + bpl * h]), check=True)
PY
wait $NP
