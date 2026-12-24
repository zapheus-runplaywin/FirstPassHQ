#!/bin/bash
# retake-guide-shots.sh: retakes the three user guide screenshots that show the video list
# (docs/user-guide/video-tutorials.png, video-playlist.png, video-tutorials-admin.png), after
# the videos or their lengths in src/lib/videos.ts change. Sample people only.
# Needs node_modules (npm ci) and Pillow. Takes about five minutes.
set -euo pipefail
cd "$(dirname "$0")/../.."
WEB=${WEB:-/tmp/web-videos}; SHOTS=${SHOTS:-/tmp/video-shots}; PORT=${PORT:-8097}
EXPO_PUBLIC_CLUB_CODE=BAYSIDE EXPO_PUBLIC_CLUB_NAME='Bayside Netball Club' \
EXPO_PUBLIC_SUPABASE_URL=https://example.supabase.co EXPO_PUBLIC_SUPABASE_ANON_KEY=x EXPO_OFFLINE=1 \
  npx expo export -p web --clear --output-dir "$WEB" > /tmp/video-shots-export.log 2>&1
cd tools/screenshots
python3 serve.py "$WEB" "$PORT" > /dev/null 2>&1 &
server=$!; trap 'kill $server 2>/dev/null || true' EXIT
sleep 2
rm -rf "$SHOTS"
BASE=http://127.0.0.1:$PORT python3 guide-tabs.py "$SHOTS" video-tutorials video-playlist video-tutorials-admin
for name in video-tutorials video-playlist video-tutorials-admin; do
  test -s "$SHOTS/$name.png" || { echo "FAILED: $name.png was not taken"; exit 1; }
  cp "$SHOTS/$name.png" "../../docs/user-guide/$name.png"
done
echo "retook 3 screenshots into docs/user-guide"
