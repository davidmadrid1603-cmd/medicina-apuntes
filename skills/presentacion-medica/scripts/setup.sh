#!/usr/bin/env bash
# Instala (una sola vez) dependencias y fuentes de póster en ~/.cache/medslides
set -e
D="$HOME/.cache/medslides"; M="$D/node_modules"
if [ -d "$M/pptxgenjs" ] && [ -d "$M/react-icons" ] && [ -d "$M/sharp" ] && [ -d "$M/@fontsource/bebas-neue" ] && [ -d "$M/@fontsource/caveat" ]; then echo "OK: dependencias ya instaladas"; exit 0; fi
mkdir -p "$D" && npm install --prefix "$D" --no-audit --no-fund pptxgenjs react react-dom react-icons sharp \
  @fontsource/bebas-neue @fontsource/montserrat @fontsource/poppins @fontsource/dm-serif-display @fontsource/caveat >/dev/null
node -e "require('playwright')" 2>/dev/null || echo "Aviso: falta playwright (necesario para infografías)."
echo "OK: instalado en $D"
