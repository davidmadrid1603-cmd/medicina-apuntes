#!/usr/bin/env bash
# Instala (una sola vez) las dependencias de medslides.js en ~/.cache/medslides
set -e
D="$HOME/.cache/medslides"
node -e "require('$D/node_modules/pptxgenjs');require('$D/node_modules/react-icons/fa');require('$D/node_modules/sharp')" 2>/dev/null && { echo "OK: dependencias ya instaladas"; exit 0; }
mkdir -p "$D" && npm install --prefix "$D" --no-audit --no-fund pptxgenjs react react-dom react-icons sharp >/dev/null && echo "OK: instalado en $D"
