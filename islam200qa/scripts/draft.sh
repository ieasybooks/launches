#!/bin/bash
# A half-size draft with the mixed sound, for review: scripts/draft.sh [9x16|4x5] → out/draft/ar-<shape>.mp4
set -euo pipefail
cd "$(dirname "$0")/.."
export TMPDIR=${RENDER_TMPDIR:-$HOME/.cache/islam200qa-render-tmp}
mkdir -p "$TMPDIR" out/draft out/final
node scripts/measure.mjs ar > /dev/null
uv run -q --with numpy python -I scripts/mix_audio.py ar out/final/mix-ar.wav
SHAPE=${1:-9x16}
node scripts/render.mjs "Islam200qa-ar-$SHAPE" "out/draft/raw-ar-$SHAPE.mp4" --muted --scale=0.5 --crf=22 --concurrency=5 --chunk=30 | tail -1
python3 scripts/finalize.py "out/draft/raw-ar-$SHAPE.mp4" "out/draft/ar-$SHAPE.mp4" "draft" out/final/mix-ar.wav ara | tail -1
