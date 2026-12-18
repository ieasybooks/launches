#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ "$#" -eq 0 ]; then set -- en-16x9 ar-9x16 ar-16x9 en-9x16; fi
python3 scripts/captions.py
for name do
  mkdir -p "out/qa/$name"
  python3 scripts/encode.py "$name"
  python3 scripts/check.py "$name"
  python3 scripts/qa_video.py "out/waraqa-$name.mp4" > "out/qa/$name/quality.txt"
  cat "out/qa/$name/quality.txt"
done
