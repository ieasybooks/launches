#!/usr/bin/env bash
# A personal مشايخ film from its spec (src/data/personal/<id>.json, its sources fetched: sources.py fetch), in steps:
#   scripts/personal/build.sh <id> media     the film's copy of his video and his voice; his narration; the composition
#   scripts/personal/build.sh <id> pages     the demo account set up for his lesson (note, bookmark, where it was
#                                            left, not watched); his nine live pages saved and measured as drawn
#   scripts/personal/build.sh <id> phones    the iPhone and Android captures, published (9:41 lock screen); the
#                                            demo account put back and checked after
#   scripts/personal/build.sh <id> render    the film (CPU, as the generic one) with its checks, into out/mashayikh-personal
set -euo pipefail
cd "$(dirname "$0")/../.."
id=$1
step=$2
json=src/data/personal/$id.json
get() { node -e "const d=require('./$json'); console.log($1)"; }
case "$step" in
  media)
    uv run -q --with numpy python -I scripts/personal/sources.py cut "$id"
    uv run -q --with numpy python -I scripts/personal/narration.py "$id"
    python3 scripts/personal/index.py
    ;;
  pages)
    node capture/setup_mashayikh.mjs "$id"
    # the lesson's pages since the site's watching and studying modes (2026-12); the search page is kept as approved
    # (the desktop search did not change): PAGES_ALL=1 saves it again too
    list="study study-note study-search watch resume devices speaker"
    [ "${PAGES_ALL:-0}" = 1 ] && list="search $list"
    pages=$(for p in $list; do printf "m%s-%s " "$id" "$p"; done)
    # shellcheck disable=SC2086
    node capture/snapshot.mjs $pages | cut -c1-90
    # the boxes of the pages the film scrolls itself (study, devices: follow() re-centres the playing line) stay as
    # measured live; the others are measured again on the saved copies, as the film draws them
    audited=$(for p in study-note study-search watch resume speaker; do printf "m%s-%s " "$id" "$p"; done)
    # shellcheck disable=SC2086
    node capture/audit_boxes.mjs --write $audited
    if [ "${PAGES_ALL:-0}" = 1 ]; then
      node capture/audit_boxes.mjs --write "m$id-search"
      node capture/measure_lift.mjs "m$id-search" "$(get d.liftWidth)"
    fi
    ;;
  phones)
    media=$(get d.lesson.id)
    resume=$(get "Math.round(d.lesson.noteLine + 24)")
    FAQIEH_M_TAG="m$id" FAQIEH_M_MEDIA="$media?t=$resume" capture/ios/run.sh "ios-m$id-media" | tail -3
    # studying, the video chosen: the app shows no comments on a lesson's page any more (nothing to rewrite)
    cp "capture/raw/ios-m$id-media.png" "public/capture/ios-media-film-m$id.png"
    FAQIEH_M="m$id,$media,$resume,$(get d.lesson.voiceFrom),$(get d.lesson.voiceTo)" capture/android/run.sh "android-m$id" | tail -5
    uv run -q --with pillow --with numpy python -I scripts/personal/phones.py "$id"
    node capture/setup_mashayikh.mjs "$id"
    ;;
  render)
    mkdir -p out/mashayikh-personal
    # Chrome keeps its shared memory in the temp dir (Remotion passes --disable-dev-shm-usage); /tmp is a RAM tmpfs
    # other work fills, and with too little room left the wall's frames crash the page («Page crashed!», 2026-11-16)
    mkdir -p "$HOME/faqieh-launch-src/tmp"
    CONCURRENCY=${CONCURRENCY:-4} RENDER_CPU=1 TMPDIR="$HOME/faqieh-launch-src/tmp" scripts/render.sh "Mashayikh-$id-9x16" out/mashayikh-personal
    f=out/mashayikh-personal/mashayikh-$id-9x16.mp4
    uv run -q --with numpy python -I scripts/qa_motion.py "$f" > "out/mashayikh-personal/mashayikh-$id-9x16.motion" 2>&1
    uv run -q --with numpy python -I scripts/qa_tabs.py "$f" > "out/mashayikh-personal/mashayikh-$id-9x16.tabs" 2>&1
    ;;
  *) echo "unknown step $step"; exit 1 ;;
esac
