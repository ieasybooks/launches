#!/usr/bin/env bash
# Mac side of capture/android/run.sh (copied to ~/faqieh-launch/android/ and run there).
#
# Builds the Debug app from a clone of faqieh-android at GitHub's main, boots the dedicated headless
# emulator, prepares Arabic/light/demo-mode, and runs capture.py. Idempotent: it creates the
# clone and AVD only when they are missing, and never touches the owner's checkout or AVDs.
#
# Environment: SHOTS (comma-separated, empty = all), FAQIEH_KEEP_EMULATOR=1 to leave it running,
# FAQIEH_STORE (play|huawei, default play), FAQIEH_LOCALE (ar|en, default ar: the device and the app's language).
set -euo pipefail

SDK="$HOME/Library/Android/sdk"
export ANDROID_HOME="$SDK"
export PATH="/opt/homebrew/bin:$HOME/.local/bin:$SDK/platform-tools:$SDK/emulator:$SDK/cmdline-tools/latest/bin:$PATH"
ROOT="$HOME/faqieh-launch"
HERE="$ROOT/android"
WT="$ROOT/faqieh-android"
OWNER_CHECKOUT="$HOME/Desktop/repositories/faqieh-android"
AVD=Faqieh_launch_phone
IMAGE="system-images;android-36.1;google_apis_playstore;arm64-v8a"
PORT=5584
export ANDROID_SERIAL="emulator-$PORT"
STORE="${FAQIEH_STORE:-play}"
if [ "$STORE" = huawei ]; then PACKAGE=com.ieasybooks.faqieh.debug; else PACKAGE=com.ieasybooks.baheth.debug; fi
export FAQIEH_PACKAGE="$PACKAGE"

say() { printf '[remote] %s\n' "$*"; }
sh_() { adb shell "$@" </dev/null; }

# 1. A clone of its own at GitHub's main: cloned from the owner's checkout (only read), then main fetched from GitHub
#    into the clone (the owner's checkout is never fetched into, switched or given a worktree).
if [ ! -d "$WT/.git" ]; then
  say "cloning $WT"
  git clone -q --no-checkout "$OWNER_CHECKOUT" "$WT"
fi
git -C "$WT" fetch -q "$(git -C "$OWNER_CHECKOUT" remote get-url origin)" main
git -C "$WT" checkout -q --detach FETCH_HEAD
cd "$WT"
mise trust -q >/dev/null 2>&1 || true
# Ignored build config: production origin with TLS verification (the app's default, made explicit).
printf 'sdk.dir=%s\nfaqieh.baseUrl=https://faqieh.com\n' "$SDK" > local.properties
say "building Debug ($STORE) at $(git rev-parse --short HEAD)"
mise exec -- ./gradlew -q --console=plain assembleDebug -Pfaqieh.store="$STORE" 2>&1 | grep -v "SDK XML versions" || true
APK="$WT/app/build/outputs/apk/debug/app-debug.apk"
[ -f "$APK" ] || { say "build produced no APK"; exit 1; }

# 2. Dedicated AVD: a 1080×2400 @ 420 dpi phone on the API 36.1 Play image, hardware keyboard on
#    (keeps the soft keyboard out of the search shot).
if [ ! -d "$HOME/.android/avd/$AVD.avd" ]; then
  say "creating AVD $AVD"
  echo no | mise exec -- avdmanager -s create avd -n "$AVD" -k "$IMAGE" -d medium_phone >/dev/null
  sed -i '' -e 's/^hw.keyboard=no/hw.keyboard=yes/' -e 's/^hw.gpu.enabled=no/hw.gpu.enabled=yes/' \
    -e 's/^hw.ramSize=.*/hw.ramSize=3G/' -e 's/^hw.audioInput=yes/hw.audioInput=no/' \
    "$HOME/.android/avd/$AVD.avd/config.ini"
fi

# 3. Boot it headless on its own port unless it is already running.
STARTED=0
if ! adb devices | grep -q "^$ANDROID_SERIAL[[:space:]]*device"; then
  say "booting $AVD"
  # -gpu host: headless API 36 otherwise falls back to SwANGLE/lavapipe, which leaves stale strips
  # of WebView content on screen (Chromium's own render of the same page is clean).
  nohup emulator -avd "$AVD" -port "$PORT" -no-window -no-audio -no-boot-anim -no-snapshot -gpu host \
    > "$ROOT/emulator.log" 2>&1 < /dev/null &
  STARTED=1
  adb wait-for-device </dev/null
  for _ in $(seq 1 120); do
    [ "$(sh_ getprop sys.boot_completed | tr -d '\r')" = 1 ] && break
    sleep 2
  done
  [ "$(sh_ getprop sys.boot_completed | tr -d '\r')" = 1 ] || { say "emulator did not boot"; exit 1; }
fi
stop_emulator() {
  if [ "$STARTED" = 1 ] && [ "${FAQIEH_KEEP_EMULATOR:-0}" != 1 ]; then
    say "stopping $AVD"
    adb emu kill </dev/null >/dev/null 2>&1 || true
  fi
}
trap stop_emulator EXIT

# 4. Device state: Arabic (Saudi Arabia, Latin digits), light, gesture navigation, no rotation.
LOCALE="${FAQIEH_LOCALE:-ar}"
if [ "$LOCALE" = ar ]; then DEVICE_LOCALE=ar-SA-u-nu-latn; else DEVICE_LOCALE=en-US; fi
sh_ cmd locale set-device-locale "$DEVICE_LOCALE" >/dev/null
sh_ cmd uimode night no >/dev/null
sh_ cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.gestural >/dev/null 2>&1 || true
sh_ settings put system accelerometer_rotation 0
sh_ settings put system user_rotation 0

# 5. Install (keeps app data, so the signed-in session survives), then pin the app's preferences.
adb install -r -g "$APK" </dev/null >/dev/null
sh_ am force-stop "$PACKAGE"
printf '%s\n' "<?xml version='1.0' encoding='utf-8' standalone='yes' ?>" '<map>' \
  '    <string name="theme">light</string>' "    <string name=\"locale\">$LOCALE</string>" '</map>' \
  | adb shell "run-as $PACKAGE sh -c 'mkdir -p shared_prefs && cat > shared_prefs/preferences.xml'"
sh_ cmd locale set-app-locales "$PACKAGE" --locales "$LOCALE" >/dev/null

# 6. Clean status bar (SystemUI demo mode): 9:41, full battery, full Wi-Fi, no other icons.
#    Cellular stays hidden: Android 16's demo pipeline labels any demo mobile signal "3G" whatever
#    datatype is sent. Entering demo mode while SystemUI is still starting duplicates the Wi-Fi
#    icon, so wait for the launcher and always re-enter from a clean exit.
demo() { sh_ am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null; }
for _ in $(seq 1 60); do
  sh_ dumpsys window | grep -qE "mCurrentFocus=.*([Ll]auncher|$PACKAGE)" && break
  sleep 1
done
[ "$STARTED" = 1 ] && sleep 8
sh_ settings put global sysui_demo_allowed 1
demo exit
sleep 2
demo enter
sleep 1
demo clock -e hhmm 0941
demo battery -e level 100 -e plugged false -e powersave false
demo network -e mobile hide
demo network -e wifi show -e level 4 -e fully true
demo network -e airplane hide
demo notifications -e visible false
demo status -e volume hide -e bluetooth hide -e location hide -e alarm hide -e zen hide -e sync hide \
  -e tty hide -e eri hide -e mute hide -e speakerphone hide -e cast hide -e hotspot hide

# 7. Capture.
set -a; source "$ROOT/.env"; set +a
rm -rf "$HERE/shots"
FAQIEH_SHOT_DIR="$HERE/shots" FAQIEH_SHOTS="${SHOTS:-}" FAQIEH_LOCALE="$LOCALE" python3 "$HERE/capture.py"
ls "$HERE/shots"
