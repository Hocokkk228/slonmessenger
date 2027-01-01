#!/bin/bash
# Запуск из корня репозитория: bash mac-app/build.sh [--test]
set -euo pipefail
cd "$(dirname "$0")"
arch="$(uname -m)"
mode=app
flags=(-O)
sources=(Sources/*.swift)
if [[ "${1:-}" == --test ]]; then
  mode=test
  flags=(-D SELF_TEST -Onone)
  sources+=(Tests/*.swift)
elif [[ $# != 0 ]]; then
  echo "bash mac-app/build.sh [--test]" >&2
  exit 2
fi
out="$PWD/.build/$mode"
app="$out/SLON.app"
res="$app/Contents/Resources"
mkdir -p "$res" "$app/Contents/MacOS"
cp Info.plist "$app/Contents/"
cp Resources/* "$res/"
# Не оставляем в повторной сборке старые обои из каталога ресурсов.
if [[ -d "$res/Wallpapers" ]]; then
  rm -f "$res/Wallpapers/"*.webp
  rmdir "$res/Wallpapers"
fi
if [[ "$mode" == test ]]; then
  plutil -replace CFBundleIdentifier -string net.slonmessenger.mac.offline "$app/Contents/Info.plist"
  cp Tests/*.js "$res/"
fi
setdir="$out/SLON.iconset"
if [[ ! -f "$res/SLON.icns" || ../icons/icon-512.png -nt "$res/SLON.icns" ]]; then
  mkdir -p "$setdir"
  for size in 16 32 128 256 512; do
    for factor in 1 2; do
      suffix=""
      if ((factor == 2)); then suffix="@2x"; fi
      sips -s format png -z "$((size*factor))" "$((size*factor))" ../icons/icon-512.png \
        --out "$setdir/icon_${size}x${size}${suffix}.png" >/dev/null
    done
  done
  iconutil -c icns "$setdir" -o "$res/SLON.icns"
fi
xcrun swiftc -swift-version 6 -target "$arch-apple-macosx26.0" -framework AppKit -framework WebKit \
  -framework QuartzCore "${flags[@]}" "${sources[@]}" -o "$app/Contents/MacOS/SLON"
codesign --force --sign - --timestamp=none "$app"
codesign --verify --strict --deep "$app"
echo "$app"
if [[ "$mode" == test ]]; then
  exec "$app/Contents/MacOS/SLON" "$(cd .. && pwd)" "$out"
fi
