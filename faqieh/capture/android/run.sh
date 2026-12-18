#!/usr/bin/env bash
# Runs the Android capture on the Mac over SSH and copies the PNGs to capture/raw/.
#
#   capture/android/run.sh [shot,shot…]        # default: every shot
#   shots: android-home, android-search, android-media, android-myspace
#   FAQIEH_LOCALE=en capture/android/run.sh android-media   # the media shot in English, saved as android-media-en.png
#
# Mac layout: a detached faqieh-android worktree at ~/faqieh-launch/faqieh-android, the dedicated
# headless AVD Faqieh_launch_phone (emulator-5584), demo credentials in ~/faqieh-launch/.env,
# and these helpers in ~/faqieh-launch/android/. remote.sh creates whatever is missing.
# FAQIEH_KEEP_EMULATOR=1 leaves the emulator running afterwards (faster reruns).
# FAQIEH_M="m113,274853,445,256,265" captures a personal مشايخ film's lesson (capture.py: FAQIEH_M) as android-m113-….
# FAQIEH_STORE=huawei builds the AppGallery variant (com.ieasybooks.faqieh.debug) instead of the
# default Play one (com.ieasybooks.baheth.debug); it has its own app data, so it signs in once too.
set -euo pipefail
MAC="${FAQIEH_MAC:?set FAQIEH_MAC to the Mac (user@host) that runs the simulator or emulator}"
HERE="$(cd "$(dirname "$0")" && pwd)"
RAW="$HERE/../raw"
SHOTS="${1:-}"

ssh -o BatchMode=yes "$MAC" 'mkdir -p ~/faqieh-launch/android'
scp -q "$HERE/remote.sh" "$HERE/capture.py" "$MAC:faqieh-launch/android/"
ssh -n -o BatchMode=yes "$MAC" \
  "SHOTS='$SHOTS' FAQIEH_M='${FAQIEH_M:-}' FAQIEH_KEEP_EMULATOR='${FAQIEH_KEEP_EMULATOR:-0}' FAQIEH_STORE='${FAQIEH_STORE:-play}' FAQIEH_LOCALE='${FAQIEH_LOCALE:-ar}' bash ~/faqieh-launch/android/remote.sh"
mkdir -p "$RAW"
scp -q "$MAC:faqieh-launch/android/shots/*.png" "$RAW/"
scp -q "$MAC:faqieh-launch/android/shots/*.json" "$RAW/" 2>/dev/null || true
