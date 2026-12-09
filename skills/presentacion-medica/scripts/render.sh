#!/usr/bin/env bash
# Uso: render.sh deck.pptx  -> genera deck.pdf y lamina-N.jpg junto al .pptx (para QA visual)
set -euo pipefail
f="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"; dir="$(dirname "$f")"; base="${f%.pptx}"
cd "$dir"
zip -dq "$f" '*/' 2>/dev/null || true   # quita entradas de carpeta (mejor compatibilidad)
wrap="$(find / -path '*pptx/scripts/office/soffice.py' 2>/dev/null | head -1 || true)"
if [ -n "$wrap" ]; then python3 "$wrap" --headless --convert-to pdf "$f" >/dev/null 2>&1
else timeout 180 soffice --headless --convert-to pdf "$f" >/dev/null 2>&1; fi
rm -f lamina-*.jpg
pdftoppm -jpeg -r 110 "$base.pdf" lamina
ls -1 "$dir"/lamina-*.jpg
