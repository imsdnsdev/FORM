#!/bin/sh
set -eu
cd "$(dirname "$0")"
app=Payload/Forma.app
xcrun --sdk iphoneos clang -arch arm64 -miphoneos-version-min=16.0 -Os -fobjc-arc -fblocks -framework UIKit -framework Foundation -framework WebKit source/Forma.m -o "$app/Forma"
chmod +x "$app/Forma"
ditto -c -k --norsrc --keepParent Payload Forma-4.1.ipa
echo 'Unsigned build ready for personal signing.'
