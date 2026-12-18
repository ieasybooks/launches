#!/bin/sh
# Render a film composition the whole way: on the GPU in the steady browser, then the frame repair, then loudness.
#   scripts/render.sh Film-ar-9x16 out/v14
# Writes <dir>/<composition, lower case>-raw.mp4, -fixed.mp4, -repair.log and the final <composition>.mp4.
# Then check it: scripts/qa_motion.py and scripts/qa_tabs.py on the final file.
# RENDER_EXTRA: more flags for remotion (e.g. --offthreadvideo-cache-size-in-bytes 3000000000: the 3072 × 1728 takes'
# decoded frames filled 14 GB and swapped the 12-17 tutorial render to a crawl).
# CONCURRENCY=n sets the parallel tabs (default 5; Chrome once ran out of memory at 5 under memory pressure).
# RENDER_CPU=1 draws in software (the headless shell, --gl angle), as the repair stills then do too: on the GPU one of
# the parallel tabs drew a live page held still (the مشايخ film's transcript card) with different text anti-aliasing,
# a five-frame shimmer the software path doesn't have.
set -e
comp=$1
dir=$2
base=$(echo "$comp" | tr 'A-Z' 'a-z')
cd "$(dirname "$0")/.."
mkdir -p "$dir"
start=$(date +%s)
if [ "${RENDER_CPU:-0}" = 1 ]; then
  gl="--gl angle --browser-executable scripts/chrome-steady.sh"
else
  gl="--gl angle-egl --chrome-mode chrome-for-testing --browser-executable scripts/chrome-steady-gpu.sh"
fi
# shellcheck disable=SC2086
npx remotion render src/index.ts "$comp" "$dir/$base-raw.mp4" --concurrency "${CONCURRENCY:-5}" --codec h264 --crf 16 $gl --log error --timeout 120000 ${RENDER_EXTRA:-}
echo "$comp rendered in $(( $(date +%s) - start )) s"
uv run -q --with numpy python -I -u scripts/repair_frames.py "$dir/$base-raw.mp4" "$comp" "$dir/$base-fixed.mp4" > "$dir/$base-repair.log" 2>&1
tail -1 "$dir/$base-repair.log"
ffmpeg -v error -y -i "$dir/$base-fixed.mp4" -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$dir/$base.mp4"
echo "$comp done in $(( $(date +%s) - start )) s: $dir/$base.mp4"
