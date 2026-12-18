#!/usr/bin/env bash
# record.sh <take>: a 60 fps recording of capture/tut/tut.mjs's take on a virtual laptop screen (TUT_W × TUT_H CSS px,
# default 1536 × 864, at TUT_DPR, default 2: 3072 × 1728). Writes capture/raw/tut-<take>.mkv (lossless),
# tut-<take>-start.txt (the wall-clock time of its first frame) and tut-<take>-marks.json. Xvfb memory-maps its screen
# (-fbdir); capture/web/grab.py copies it 60 times a second into ffmpeg.
set -euo pipefail
TAKE=$1
HERE="$(cd "$(dirname "$0")" && pwd)"
RAW="$HERE/../raw"; mkdir -p "$RAW"
SW=${TUT_W:-1536}; SH=${TUT_H:-864}; DPR=${TUT_DPR:-2}
W=$((SW*DPR)); H=$((SH*DPR))
FB=$(mktemp -d /tmp/faqieh-fb-XXXX)
DISP=
for n in $(seq 213 240); do
  if ! xdpyinfo -display :$n >/dev/null 2>&1 && [ ! -e /tmp/.X$n-lock ]; then DISP=:$n; break; fi
done
[ -n "$DISP" ] || { echo "no free X display"; exit 1; }
XVFB_BIN=${XVFB_BIN:-Xvfb}
$XVFB_BIN $DISP -screen 0 ${W}x${H}x24 -fbdir "$FB" -nocursor >/dev/null 2>&1 &
XVFB=$!
trap 'kill $XVFB 2>/dev/null || true; rm -rf "$FB"' EXIT
for _ in $(seq 50); do [ -s "$FB/Xvfb_screen0" ] && break; sleep 0.1; done
if [ ! -s "$FB/Xvfb_screen0" ] || ! kill -0 $XVFB 2>/dev/null; then echo "Xvfb did not start on $DISP"; exit 1; fi
echo "display $DISP"
# a compositing manager (TUT_COMPOSITOR, an xcompmgr binary): without one Chrome draws its own popups (the download
# bubble) as flat rectangles, with no rounded corners or shadow (owner 12-12: "enhance the design for the downloads popup")
if [ -n "${TUT_COMPOSITOR:-}" ]; then
  DISPLAY=$DISP "$TUT_COMPOSITOR" -n >/dev/null 2>&1 &
  CM=$!
  trap 'kill $CM 2>/dev/null || true; kill $XVFB 2>/dev/null || true; rm -rf "$FB"' EXIT
  sleep 0.5
fi
python3 -c "import time; print(time.time())" > "$RAW/tut-$TAKE-start.txt"
python3 "$HERE/grab.py" "$FB/Xvfb_screen0" "$RAW/tut-$TAKE.mkv" &
GRAB=$!
sleep 1
cd "$HERE/../.."
# (exit 75: the take's video stalled; it runs again on the same recording, its marks replaced: up to 6 attempts)
for attempt in 1 2 3 4 5 6; do
  rc=0
  DISPLAY=$DISP TUT_W=$SW TUT_H=$SH TUT_DPR=$DPR TUT_LANG=${TAKE##*-} node capture/tut/tut.mjs "$TAKE" "$RAW/tut-$TAKE-marks.json" || rc=$?
  [ $rc = 75 ] || break
  echo "retake $attempt"
  sleep 2
done
[ $rc = 0 ] || echo "tut.mjs failed ($rc)"
sleep 1
kill -TERM $GRAB; wait $GRAB || true
ls -la "$RAW/tut-$TAKE.mkv"
