#!/bin/bash
# Render, mix and finalize the film (Arabic, 9:16 1080×1920 and 4:5 1080×1350, 60 fps): scripts/render_all.sh [shape…]
set -euo pipefail
cd "$(dirname "$0")/.."
# Remotion's bundle and frames, and Chrome's shared memory, go to the temp directory. /tmp here is a RAM disk with a
# per-user quota: when it filled, every tab crashed. Use the main disk instead.
export TMPDIR=${RENDER_TMPDIR:-$HOME/.cache/islam200qa-render-tmp}
mkdir -p "$TMPDIR" out/final
node scripts/measure.mjs ar
uv run -q --with numpy python -I scripts/mix_audio.py ar out/final/mix-ar.wav
# one shape at a time (render.mjs reuses finished chunks in <output>.parts: never run two renders at once)
for shape in "${@:-9x16 4x5}"; do
  for s in $shape; do
    node scripts/render.mjs "Islam200qa-ar-$s" "out/video-ar-$s.mp4" --muted --crf=17 --concurrency="${CONCURRENCY:-3}" --chunk=12
    python3 scripts/finalize.py "out/video-ar-$s.mp4" "out/final/islam200qa-redesign-ar-$s.mp4" "الإسلام في ٢٠٠ سؤال وجواب — من ٢٠٢٢ إلى اليوم" out/final/mix-ar.wav ara
  done
done
