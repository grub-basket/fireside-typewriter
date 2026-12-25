#!/bin/sh
# Rebuild src/assets from a checkout of https://github.com/Aaryanverma/inkrail
# usage: scripts/build-assets.sh <inkrail checkout>     needs ffmpeg and cwebp
set -eu
up="$1/Sources/Inkrail/Resources"
web="$1/packaging/windows/ui/assets"
out="$(cd "$(dirname "$0")/.." && pwd)/src/assets"
mkdir -p "$out"

for name in desk-hearth-study desk-rain-study desk-rainy-window desk-fireplace; do
	cwebp -quiet -q 82 "$up/$name.png" -o "$out/$name.webp"
done
for name in desk-lamp-brass-body desk-lamp-brass-emitter desk-lamp-linen-body desk-lamp-linen-emitter; do
	cwebp -quiet -q 88 -alpha_q 95 "$up/$name.png" -o "$out/$name.webp"
done
cwebp -quiet -q 40 -alpha_q 60 "$up/paper-grain.png" -o "$out/paper-grain.webp"

ffmpeg -v error -y -i "$up/desk-fireplace.mp4" -an -vf scale=640:-2 -c:v libvpx-vp9 -crf 36 -b:v 0 -row-mt 1 "$out/desk-fireplace.webm" &
for name in fire ocean quiet-night rain-on-roof rain train; do
	ffmpeg -v error -y -i "$up/ambient-$name.wav" -c:a libopus -b:a 64k "$out/ambient-$name.ogg" &
done
wait

for kind in key-1 key-2 key-3 space erase return bell; do
	ffmpeg -v error -y -i "$up/$kind.wav" -c:a libopus -b:a 80k "$out/classic-$kind.ogg"
	for style in soft royal vintage portable electric; do
		ffmpeg -v error -y -i "$up/$style-$kind.wav" -c:a libopus -b:a 80k "$out/$style-$kind.ogg"
	done
done

for face in Regular Bold Italic BoldItalic; do
	cp "$web/fonts/CourierPrime-$face.ttf" "$out/"
done
