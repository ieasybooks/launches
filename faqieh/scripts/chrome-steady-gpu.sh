#!/bin/sh
# scripts/chrome-steady.sh's steady drawing on Chrome for Testing, which (unlike the headless shell) can use the GPU on
# Linux. Use with --gl angle-egl --chrome-mode chrome-for-testing (Remotion downloads the browser with
# ensureBrowser({ chromeMode: "chrome-for-testing" })).
DIR=$(cd "$(dirname "$0")/.." && pwd)
exec "$DIR/node_modules/.remotion/chrome-for-testing/linux64/chrome-linux64/chrome" \
  --run-all-compositor-stages-before-draw --disable-checker-imaging "$@"
