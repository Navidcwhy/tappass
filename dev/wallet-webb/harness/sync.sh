#!/bin/sh
# Kopierar webbkortets källkod (../src, samma filer som i Lovable) in i testmiljön
set -e
cd "$(dirname "$0")"
rm -rf src/app && mkdir -p src/app && cp -r ../src/components ../src/lib ../src/assets src/app/
mkdir -p src/app/assets/brand
cat > src/app/assets/brand/tappass-wordmark-dark-bg.svg <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="36" viewBox="0 0 120 36"><circle cx="14" cy="18" r="7" fill="#CBEB57"/><text x="30" y="25" font-family="sans-serif" font-size="20" font-weight="700" fill="#F0E9D9">TapPass</text></svg>
SVG
