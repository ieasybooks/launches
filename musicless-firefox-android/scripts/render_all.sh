#!/bin/bash
# Render, mix and finalize the film: scripts/render_all.sh [en] [ar]   (default: both)
# Each language renders 9:16 (1080×1920) at 60 fps.
set -euo pipefail
cd "$(dirname "$0")/.."
LANGS=("$@"); [ ${#LANGS[@]} -eq 0 ] && LANGS=(en ar)
CONC=${CONCURRENCY:-2}
# Remotion's bundle and frames, and Chrome's shared memory, go to the temp directory. /tmp here is a RAM disk with a
# per-user quota: when it filled, every tab crashed ("ran out of memory or disk space"). Use the main disk instead.
export TMPDIR=${RENDER_TMPDIR:-$HOME/.cache/musicless-render-tmp}
mkdir -p "$TMPDIR" out/final
UV=${UV:-uv}
for lang in "${LANGS[@]}"; do
  title="Musicless on your Android phone: set it up in Firefox, with uBlock Origin and Video Background Play Fix"; code=eng
  [ "$lang" = ar ] && { title="«بلا موسيقى» على هاتفك الأندرويد: جهّزها في Firefox، مع uBlock Origin وVideo Background Play Fix"; code=ara; }
  node scripts/measure.mjs "$lang"
  $UV run -q --with numpy python -I scripts/mix_audio.py "$lang" "out/final/mix-$lang.wav"
  node scripts/render.mjs "FirefoxSetup-$lang-9x16" "out/video-$lang-9x16.mp4" --muted --crf=17 --concurrency="$CONC" --chunk=12
  python3 scripts/finalize.py "out/video-$lang-9x16.mp4" "out/final/musicless-firefox-android-$lang-9x16.mp4" "$title" "out/final/mix-$lang.wav" "$code"
done
