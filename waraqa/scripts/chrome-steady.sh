#!/bin/sh
# Remotion's headless Chrome, made to finish every compositor stage (raster included) before it draws a frame:
#   npx remotion render … --browser-executable scripts/chrome-steady.sh
# Without it, a frame is now and then captured before a layer that changes every frame (a playing lesson's video, a
# large photo coming into view) has been rasterized, and the page under it shows through for that one frame.
DIR=$(cd "$(dirname "$0")/.." && pwd)
exec "$DIR/node_modules/.remotion/chrome-headless-shell/linux64/chrome-headless-shell-linux64/chrome-headless-shell" \
  --run-all-compositor-stages-before-draw --disable-checker-imaging "$@"
