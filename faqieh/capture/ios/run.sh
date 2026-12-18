#!/usr/bin/env bash
# Runs the iOS capture on the Mac over SSH and copies the PNGs to capture/raw/.
#
#   capture/ios/run.sh [shot,shot…]        # default: every shot
#   FAQIEH_LOCALE=en capture/ios/run.sh ios-media   # the media shot in English, saved as ios-media-en.png
#   FAQIEH_M_TAG=m113 FAQIEH_M_MEDIA="274853?t=445" capture/ios/run.sh ios-m113-media   # a personal مشايخ film's lesson
#   FAQIEH_RECORD=ios-f1 capture/ios/run.sh ios-f1   # also records the simulator's screen while the shots run (<name>.mp4)
#
# Mac layout (see README): a detached faqieh-ios worktree at ~/faqieh-launch/faqieh-ios,
# the capture simulator's id in ~/faqieh-launch/device-id, demo credentials in ~/faqieh-launch/.env.
set -euo pipefail
MAC="${FAQIEH_MAC:?set FAQIEH_MAC to the Mac (user@host) that runs the simulator or emulator}"
HERE="$(cd "$(dirname "$0")" && pwd)"
RAW="$HERE/../raw"
SHOTS="${1:-}"

scp -q "$HERE/LaunchCaptureUITests.swift" "$MAC:faqieh-launch/faqieh-ios/UITests/LaunchCaptureUITests.swift"
ssh -o BatchMode=yes "$MAC" SHOTS="$SHOTS" RECORD="${FAQIEH_RECORD:-}" FILM_LOCALE="${FAQIEH_LOCALE:-ar}" M_TAG="${FAQIEH_M_TAG:-}" M_MEDIA="${FAQIEH_M_MEDIA:-}" bash -s <<'REMOTE'
set -euo pipefail
export PATH="/opt/homebrew/bin:$HOME/.local/bin:$PATH"
cd ~/faqieh-launch/faqieh-ios
xcodegen generate --spec project.yml --quiet
DEV=$(cat ~/faqieh-launch/device-id)
set -a; source ~/faqieh-launch/.env; set +a
rm -rf ~/faqieh-launch/shots ~/faqieh-launch/capture.xcresult
mkdir -p ~/faqieh-launch/shots
xcrun simctl boot "$DEV" 2>/dev/null || true
xcrun simctl bootstatus "$DEV" -b >/dev/null
# a headless simulator (Xcode 27 ships no Simulator.app) has a hardware keyboard attached, so iOS hides the on-screen
# keyboard; tools/simkbd (CoreSimulator's own switch, built on the Mac from simkbd.m) takes it off for this device
[ -x ~/faqieh-launch/tools/simkbd ] && ~/faqieh-launch/tools/simkbd "$DEV" 0 >/dev/null
xcrun simctl status_bar "$DEV" override --time "9:41" --dataNetwork wifi --wifiMode active --wifiBars 3 \
  --cellularMode active --cellularBars 4 --batteryState discharging --batteryLevel 100
if [ -n "$RECORD" ]; then
  xcrun simctl io "$DEV" recordVideo --codec h264 --force ~/faqieh-launch/shots/"$RECORD".mp4 >/dev/null 2>&1 &
  REC=$!
  python3 -c "import time; print(time.time())" > ~/faqieh-launch/shots/"$RECORD"-start.txt
  sleep 2
fi
TEST_RUNNER_FAQIEH_BASE_URL=https://faqieh.com \
TEST_RUNNER_FAQIEH_TEST_EMAIL="$FAQIEH_DEMO_EMAIL" \
TEST_RUNNER_FAQIEH_TEST_PASSWORD="$FAQIEH_DEMO_PASSWORD" \
TEST_RUNNER_FAQIEH_SHOT_DIR="$HOME/faqieh-launch/shots" \
TEST_RUNNER_FAQIEH_SHOTS="$SHOTS" \
TEST_RUNNER_FAQIEH_LOCALE="$FILM_LOCALE" \
TEST_RUNNER_FAQIEH_M_TAG="$M_TAG" \
TEST_RUNNER_FAQIEH_M_MEDIA="$M_MEDIA" \
xcodebuild test -project Faqieh.xcodeproj -scheme Faqieh -destination "platform=iOS Simulator,id=$DEV" \
  -derivedDataPath ~/faqieh-launch/DerivedData -resultBundlePath ~/faqieh-launch/capture.xcresult \
  -only-testing:FaqiehUITests/LaunchCaptureUITests CODE_SIGNING_ALLOWED=NO -quiet 2>&1 \
  | grep -vE "^\s*$|xcresulttool|IDETestOperationsObserverDebug" | tail -25 || echo "xcodebuild: a test failed (the shots it reached are kept)"
if [ -n "$RECORD" ]; then kill -INT "$REC"; wait "$REC" 2>/dev/null || true; fi
ls ~/faqieh-launch/shots
REMOTE
mkdir -p "$RAW"
scp -q "$MAC:faqieh-launch/shots/*.png" "$RAW/" 2>/dev/null || echo "no screenshots"
if [ -n "${FAQIEH_RECORD:-}" ]; then
  scp -q "$MAC:faqieh-launch/shots/$FAQIEH_RECORD.mp4" "$MAC:faqieh-launch/shots/$FAQIEH_RECORD-start.txt" "$RAW/"
  scp -q "$MAC:faqieh-launch/shots/marks.txt" "$RAW/$FAQIEH_RECORD-marks.txt" 2>/dev/null || true
fi
