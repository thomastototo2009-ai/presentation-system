#!/usr/bin/env bash
# Render the manual with local Google Chrome: PDF, one PNG preview per page, and the layout check.
# Usage: docs/manual/render.sh   (no network, no npm packages needed)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="$here/dist"
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
url="file://$here/index.html"
mkdir -p "$out"
flags=(--headless=new --disable-gpu --hide-scrollbars --no-first-run --no-default-browser-check
       --allow-file-access-from-files --virtual-time-budget=3000 --run-all-compositor-stages-before-draw)

"$chrome" "${flags[@]}" --no-pdf-header-footer --print-to-pdf="$out/gesture-manual.pdf" "$url" 2>/dev/null

for p in 1 2 3; do
  "$chrome" "${flags[@]}" --window-size=1600,900 --force-device-scale-factor=2 \
    --screenshot="$out/page-$p.png" "$url#p$p" 2>/dev/null
done

"$chrome" "${flags[@]}" --dump-dom "$url#qa" 2>/dev/null \
  | sed -n '/QA-BEGIN/,/QA-END/p' | sed -e 's/<[^>]*>//g' -e 's/&gt;/>/g' -e 's/&lt;/</g' -e 's/&amp;/\&/g' -e 's/&quot;/"/g'
ls -la "$out"
