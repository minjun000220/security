#!/bin/bash
# APK 빌드.  필요: Node.js, JDK 17+, Android SDK(build-tools 35, platform 35)
#   BT=<build-tools 폴더> PLATFORM=<android-35 폴더> KEYSTORE=<서명 키> KEYSTORE_PASS=<암호> ./build-apk.sh
# 같은 키로 서명해야 기존 앱 위에 업데이트할 수 있다. 키는 저장소에 올리지 않는다.
set -euo pipefail
cd "$(dirname "$0")"
: "${BT:?}" "${PLATFORM:?}" "${KEYSTORE:?}" "${KEYSTORE_PASS:?}"
VERSION_CODE=1 VERSION_NAME=1.0
OUT=$(mktemp -d); trap 'rm -rf "$OUT"' EXIT
node build.mjs
"$BT/aapt2" compile --dir app/src/main/res -o "$OUT/res.zip"
"$BT/aapt2" link "$OUT/res.zip" -I "$PLATFORM/android.jar" --manifest app/src/main/AndroidManifest.xml \
  -A app/src/main/assets --java "$OUT/gen" --min-sdk-version 29 --target-sdk-version 34 \
  --version-code $VERSION_CODE --version-name $VERSION_NAME -o "$OUT/app.apk"
mkdir "$OUT/classes"
javac -nowarn -encoding UTF-8 -source 11 -target 11 -classpath "$PLATFORM/android.jar" -d "$OUT/classes" \
  $(find app/src/main/java "$OUT/gen" -name '*.java')
"$BT/d8" --release --min-api 29 --lib "$PLATFORM/android.jar" --output "$OUT" $(find "$OUT/classes" -name '*.class')
(cd "$OUT" && zip -q app.apk classes.dex)
"$BT/zipalign" -f -p 4 "$OUT/app.apk" "$OUT/aligned.apk"
mkdir -p release
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASS --out release/gisa40.apk "$OUT/aligned.apk"
rm -f release/gisa40.apk.idsig
"$BT/apksigner" verify --verbose release/gisa40.apk | grep -E '^Verifies|v[23] scheme'
ls -l release/gisa40.apk
