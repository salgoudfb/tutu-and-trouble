#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
bt=${BUILD_TOOLS:-"$ANDROID_HOME/build-tools/35.0.1"}
jar="${ANDROID_HOME:?}/platforms/android-35/android.jar"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/classes" ../out
out=../out/Tutu-and-Trouble-TV.apk
"$bt/aapt2" compile --dir res -o "$work/res.zip"
"$bt/aapt2" link -I "$jar" --manifest AndroidManifest.xml -o "$work/app.apk" "$work/res.zip"
if [[ -n ${ECJ_JAR:-} ]]; then
  java -jar "$ECJ_JAR" -proc:none -1.8 -bootclasspath "$jar:$bt/core-lambda-stubs.jar" -d "$work/classes" src/*.java
else
  javac -source 8 -target 8 -bootclasspath "$jar:$bt/core-lambda-stubs.jar" -d "$work/classes" src/*.java
fi
"$bt/d8" --min-api 23 --lib "$jar" --output "$work" "$work"/classes/com/salgoudfb/tutu/tv/*.class
(cd "$work" && zip -q -0 app.apk classes.dex)
"$bt/zipalign" -f 4 "$work/app.apk" "$work/aligned.apk"
"$bt/apksigner" sign --ks "${TUTU_KEYSTORE:?}" --ks-pass env:TUTU_PASSWORD --out "$out" "$work/aligned.apk"
"$bt/apksigner" verify --verbose --print-certs "$out"
