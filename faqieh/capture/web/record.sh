#!/usr/bin/env bash
# record.sh <take> [dpr]: a 60 fps recording of capture/web/record.mjs's take on a virtual screen.
# Writes capture/raw/web-<take>.mkv (lossless), web-<take>-start.txt (the wall-clock time of its first frame) and
# web-<take>-marks.json. Xvfb memory-maps its screen (-fbdir); grab.py copies it 60 times a second into ffmpeg
# (this ffmpeg has no x11grab). The screen is 1440 × 900 CSS px at the device scale factor.
set -euo pipefail
TAKE=$1; DPR=${2:-1.5}
HERE="$(cd "$(dirname "$0")" && pwd)"
RAW="$HERE/../raw"; mkdir -p "$RAW"
W=$(python3 -c "print(round(1440*$DPR))"); H=$(python3 -c "print(round(900*$DPR))")
FB=$(mktemp -d /tmp/faqieh-fb-XXXX)
# a display no one else holds (another program's Xvfb took :97 on 2026-12-09; Chrome then ran on its screen)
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
python3 -c "import time; print(time.time())" > "$RAW/web-$TAKE-start.txt"
python3 "$HERE/grab.py" "$FB/Xvfb_screen0" "$RAW/web-$TAKE.mkv" &
GRAB=$!
sleep 1
cd "$HERE/../.."
DISPLAY=$DISP FAQIEH_DPR=$DPR GUIDE_DPR=$DPR node ${REC_DRIVER:-capture/web/record.mjs} "$TAKE" "$RAW/web-$TAKE-marks.json" || echo "record.mjs failed"
sleep 1
kill -TERM $GRAB; wait $GRAB || true
ls -la "$RAW/web-$TAKE.mkv"
