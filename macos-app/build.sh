#!/bin/bash
# Build script for 水やりカレンダー macOS app
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$SCRIPT_DIR/WateringCalendar.app"
CONTENTS="$APP_DIR/Contents"
MACOS_DIR="$CONTENTS/MacOS"
RESOURCES_DIR="$CONTENTS/Resources"
WEB_DIR="$RESOURCES_DIR/web"

echo "🌿 水やりカレンダー macOS App ビルド中..."

# 1. Compile Swift
echo "  ⚙️  Swift コンパイル中..."
swiftc -O \
    -o "$MACOS_DIR/WateringCalendar" \
    -import-objc-header /dev/null \
    "$SCRIPT_DIR/main.swift" \
    -framework Cocoa \
    -framework WebKit \
    2>&1

echo "  ✅ コンパイル完了"

# 2. Copy web files
echo "  📦 Web ファイルをコピー中..."
rm -rf "$WEB_DIR"
mkdir -p "$WEB_DIR/src/components"

cp "$SCRIPT_DIR/../index.html" "$WEB_DIR/"
cp "$SCRIPT_DIR/../default-plant.png" "$WEB_DIR/"
cp "$SCRIPT_DIR/../src/main.js" "$WEB_DIR/src/"
cp "$SCRIPT_DIR/../src/store.js" "$WEB_DIR/src/"
cp "$SCRIPT_DIR/../src/style.css" "$WEB_DIR/src/"
cp "$SCRIPT_DIR/../src/components/"*.js "$WEB_DIR/src/components/"

echo "  ✅ コピー完了"

# 3. Create app icon
echo "  🎨 アイコン生成中..."
ICON_SRC="$SCRIPT_DIR/icon-source.png"
if [ -f "$ICON_SRC" ]; then
    ICONSET_DIR="$SCRIPT_DIR/AppIcon.iconset"
    mkdir -p "$ICONSET_DIR"
    
    # Convert to sRGB first for iconutil compatibility
    sips -s format png -m "/System/Library/ColorSync/Profiles/sRGB Profile.icc" "$ICON_SRC" --out /tmp/icon_srgb.png > /dev/null 2>&1
    
    for size in 16 32 64 128 256 512 1024; do
        sips -z $size $size /tmp/icon_srgb.png --out "/tmp/icon_${size}.png" > /dev/null 2>&1
    done
    
    cp /tmp/icon_16.png "$ICONSET_DIR/icon_16x16.png"
    cp /tmp/icon_32.png "$ICONSET_DIR/icon_16x16@2x.png"
    cp /tmp/icon_32.png "$ICONSET_DIR/icon_32x32.png"
    cp /tmp/icon_64.png "$ICONSET_DIR/icon_32x32@2x.png"
    cp /tmp/icon_128.png "$ICONSET_DIR/icon_128x128.png"
    cp /tmp/icon_256.png "$ICONSET_DIR/icon_128x128@2x.png"
    cp /tmp/icon_256.png "$ICONSET_DIR/icon_256x256.png"
    cp /tmp/icon_512.png "$ICONSET_DIR/icon_256x256@2x.png"
    cp /tmp/icon_512.png "$ICONSET_DIR/icon_512x512.png"
    cp /tmp/icon_1024.png "$ICONSET_DIR/icon_512x512@2x.png"
    
    iconutil -c icns "$ICONSET_DIR" -o "$RESOURCES_DIR/AppIcon.icns" 2>/dev/null && echo "  ✅ アイコン生成完了" || echo "  ⚠️  アイコン生成に失敗"
    rm -rf "$ICONSET_DIR" /tmp/icon_*.png /tmp/icon_srgb.png
else
    echo "  ⚠️  デフォルト画像が見つかりません、アイコンをスキップ"
fi

echo ""
echo "🎉 ビルド完了！"
echo "   アプリ: $APP_DIR"
echo ""
echo "起動方法:"
echo "   open \"$APP_DIR\""
echo ""
echo "アプリケーションフォルダにインストール:"
echo "   cp -r \"$APP_DIR\" /Applications/"
