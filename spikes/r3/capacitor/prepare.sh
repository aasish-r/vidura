#!/usr/bin/env bash
# Builds the android/ project from the Capacitor template and adds the spike's Kotlin. Run in CI, not on a weak laptop.
set -euo pipefail
cd "$(dirname "$0")"
cp ../shared/bench.js www/
curl -sSfL -o /tmp/mc.zip https://github.com/utelle/SQLite3MultipleCiphers/releases/download/v2.8.0/sqlite3mc-2.8.0-sqlite-3.54.1-wasm-simd128.zip
echo "8a117eed799120ca96e28ae6c5a906d9d12a08261affddbea48513b13e8d0754  /tmp/mc.zip" | sha256sum -c
unzip -qo -j /tmp/mc.zip '*/jswasm/sqlite3.js' '*/jswasm/sqlite3.wasm' '*/jswasm/sqlite3-opfs-async-proxy.js' -d www/
npm install --no-audit --no-fund
npx cap add android
app=android/app/src/main
cp native/*.kt native/MainActivity.java "$app/java/day/vidura/spike/cap/"
python3 - "$app/AndroidManifest.xml" android/app/build.gradle <<'P'
import sys
m, g = sys.argv[1:]
s = open(m).read()
s = s.replace('android:allowBackup="true"', 'android:allowBackup="false"')
s = s.replace('<provider', '<receiver android:name=".InboxReceiver" android:exported="true" />\n\n        <provider', 1)
open(m, 'w').write(s)
s = open(g).read()
s += '''
android {
    defaultConfig { ndk { abiFilters(*(System.getenv("ABIS") ?: "arm64-v8a").split(",")) } }
    buildTypes { release { signingConfig = signingConfigs.debug } }
}
dependencies {
    implementation "net.zetetic:sqlcipher-android:4.22.0"
    implementation "androidx.sqlite:sqlite:2.7.0"
    implementation "androidx.javascriptengine:javascriptengine:1.1.1"
    implementation "com.google.guava:guava:33.5.0-android"
}
'''
open(g, 'w').write(s)
P
