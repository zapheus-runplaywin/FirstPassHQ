#!/bin/bash
# setup.sh: gets the voice ready, once per machine. The voice is Kokoro 82M (Apache 2.0), a
# free, open-source text-to-speech model that runs offline: no account, no cost.
set -euo pipefail
VO=${KOKORO_DIR:-/tmp/vo}
mkdir -p "$VO"
[ -x "$VO/venv/bin/python" ] || python3 -m venv "$VO/venv"
"$VO/venv/bin/pip" install -q kokoro-onnx soundfile numpy
REL=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
[ -s "$VO/kokoro-v1.0.onnx" ] || curl -sSL -o "$VO/kokoro-v1.0.onnx" "$REL/kokoro-v1.0.onnx"
[ -s "$VO/voices-v1.0.bin" ] || curl -sSL -o "$VO/voices-v1.0.bin" "$REL/voices-v1.0.bin"
command -v ffmpeg > /dev/null || { echo "ffmpeg is missing: install it first"; exit 1; }
(cd "$(dirname "$0")/source" && node -e "require('playwright')") || { echo "Playwright is missing: run npm ci in the repo"; exit 1; }
python3 -c "import PIL" 2>/dev/null || pip install -q pillow
"$VO/venv/bin/python" -c "from kokoro_onnx import Kokoro; Kokoro('$VO/kokoro-v1.0.onnx', '$VO/voices-v1.0.bin'); print('voice ready')"
