#!/bin/sh
# Recut the included ElevenLabs takes and remaster them without external services.
set -eu
cd "$(dirname "$0")/.."
for lang in ar en; do python3 scripts/gen_take.py "$lang" --split-only; done
patch() {
  lang=$1; cid=$2; must=$3; file=$4
  line=$(python3 -c 'import json,sys; print(next(x["text"] for x in json.load(open(f"data/script-{sys.argv[1]}.json"))["clips"] if x["id"]==sys.argv[2]))' "$lang" "$cid")
  python3 scripts/patch_line.py "$lang" "$cid" "$line" "$must" "--take=$file"
}
patch ar brand هذا audio/vo/ar/patch-brand-2024.mp3
patch ar layout مقلوبة audio/vo/ar/patch-layout-2024.mp3
patch ar test ورقة audio/vo/ar/patch-test-2027.mp3
patch ar score هنداوي audio/vo/ar/patch-score-2025.mp3
patch ar size السطور audio/vo/ar/patch-size-2024.mp3
patch ar code python audio/vo/ar/patch-code-2024.mp3
patch ar models حمل audio/vo/ar/patch-models-2025.mp3
patch en score pages audio/vo/en/patch-score-2024.mp3
python3 scripts/qa_cuts.py ar
python3 scripts/qa_cuts.py en
python3 scripts/qa_sfx.py public/audio/sfx
python3 scripts/mix.py
