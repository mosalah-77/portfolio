#!/bin/sh
# Adds a picture to the site in the two sizes it needs. Take the screenshot at twice the size (2x), so that it stays sharp on a large monitor. Usage: npm run picture -- screenshot.png crm-review [width]
# Needs cwebp (brew install webp).
set -e
src=$1; name=$2; width=${3:-2400}
[ -f "$src" ] && [ -n "$name" ] || { echo "Usage: npm run picture -- <screenshot> <name> [width]"; exit 1; }
cwebp -quiet -q 84 -m 6 -sharp_yuv -resize "$width" 0 "$src" -o "public/img/$name.webp"
cwebp -quiet -q 80 -m 6 -sharp_yuv -resize $((width / 2)) 0 "$src" -o "public/img/$name-small.webp"
sips -g pixelWidth -g pixelHeight "public/img/$name.webp" | awk -v n="$name" '/Width/{w=$2}/Height/{h=$2}END{print "{ name: \"" n "\", width: " w ", height: " h ", alt: \"\" }"}'
