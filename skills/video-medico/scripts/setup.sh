#!/usr/bin/env bash
# Instala (una sola vez por sesión) lo que necesita video-medico. No hace nada si ya está.
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
# fuentes, react-icons y react: compartidos con presentacion-medica en ~/.cache/medslides
bash "$HERE/../../presentacion-medica/scripts/setup.sh"
python3 -c "import edge_tts" 2>/dev/null || pip install -q edge-tts
python3 -c "import numpy" 2>/dev/null || pip install -q numpy
command -v rubberband >/dev/null || (apt-get install -y -q rubberband-cli >/dev/null 2>&1 || (apt-get update -q >/dev/null 2>&1 && apt-get install -y -q rubberband-cli >/dev/null 2>&1)) || echo "Aviso: falta rubberband-cli: la voz saldrá sin acentos locales."
command -v ffmpeg >/dev/null || { echo "Falta ffmpeg (apt-get install -y ffmpeg)"; exit 1; }
node -e "require('playwright')" 2>/dev/null || echo "Aviso: falta playwright (Chromium) para renderizar."
python3 "$HERE/sfx.py" "$HOME/.cache/video-medico/sfx" >/dev/null
echo "OK: video-medico listo. Voz: Edge TTS (requiere el host speech.platform.bing.com permitido)."
