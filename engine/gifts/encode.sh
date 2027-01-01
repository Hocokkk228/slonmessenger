#!/usr/bin/env bash
# python winter_plush.py --out /tmp/frames --frames 0:168 --size 512 --samples 18
# bash encode.sh /tmp/frames
set -euo pipefail
frames="${1:?Pass a directory with rendered RGBA frames}"
target="${2:-$(dirname "$0")/../../img/gifts}"
ff="${FFMPEG:-ffmpeg}"
for ((i=0;i<168;i++)); do
    src=$(printf "%s/%04d.png" "$frames" "$i")
    if [[ ! -s "$src" ]]; then echo "Missing frame $src" >&2; exit 1; fi
done
mkdir -p "$target"
# Animated AVIF needs a separate monochrome stream for transparency.
avif() {
    local size=$1 quality=$2 name=$3
    "$ff" -loglevel error -y -framerate 30 -i "$frames/%04d.png" -filter_complex_threads 2 \
        -filter_complex "[0:v]trim=end_frame=168,scale=$size:$size:flags=lanczos,format=yuva420p,split[rgb][matte]; [rgb]format=yuv420p[c];[matte]alphaextract[a]" \
        -an -map "[c]" -map "[a]" -c:v libaom-av1 -crf:v:0 "$quality" -crf:v:1 26 \
        -b:v 0 -cpu-used 6 -row-mt 1 -threads 2 -g 60 -loop 0 "$target/ny-plush-$name.avif"
}
avif 256 24 small
avif 464 21 full
# One compatible loop for old WebViews, plus a poster for reduced motion.
"$ff" -loglevel error -y -framerate 30 -i "$frames/%04d.png" -an -filter_threads 2 \
    -vf "trim=end_frame=168,fps=24,format=bgra,scale=248:248:flags=lanczos,lutrgb=a='round(val/8)*8'" \
    -c:v libwebp_anim -compression_level 5 -quality 62 -loop 0 -threads 2 "$target/ny-plush-loop.webp"
"$ff" -loglevel error -y -i "$frames/0059.png" -pix_fmt bgra -c:v libwebp -compression_level 5 \
    -quality 91 -frames:v 1 "$target/ny-plush-still.webp"
