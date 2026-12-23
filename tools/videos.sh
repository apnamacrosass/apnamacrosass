#!/bin/bash
# Builds the videos section (Next.js source in ../video-library) into ./videos.
# On your own domain run: VIDEOS_BASE=/videos bash tools/videos.sh
set -e
HERE=$(cd "$(dirname "$0")/.." && pwd); SRC=${VIDEOS_SRC:-$HERE/tools/videos-app}
cd "$SRC"; NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_BASE_PATH=${VIDEOS_BASE:-/apnamacrosass/videos} npm run build
rm -rf "$HERE/videos"; cp -r out "$HERE/videos"; rm -rf "$HERE/videos/404" "$HERE/videos/404.html" "$HERE/videos/_not-found"
