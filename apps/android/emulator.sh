#!/usr/bin/env bash
# emulator.sh <folder with the three APKs> <folder for pictures>: everything that can be tried with nobody there. In CI.
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd); apks=$1 pictures=$2 bad=0; mkdir -p "$pictures"
adb install -r "$apks/app-debug.apk" && adb install -r "$apks/app-debug-androidTest.apk" || exit 1
adb shell am instrument -w --no-hidden-api-checks day.vidura.app.debug.test/androidx.test.runner.AndroidJUnitRunner | tee "$pictures/tests.txt"
grep -q '^OK (' "$pictures/tests.txt" || { echo 'fail  The tests against the real keystore, alarms and Health Connect'; bad=1; }
adb logcat -c
node "$here/device.ts" emulator "$pictures" | tee "$pictures/checks.txt" || bad=1
adb logcat -d -v time '*:W' | grep -iE 'vidura|AndroidRuntime|FATAL|capacitor' | tail -300 > "$pictures/log.txt"
"$here/release.sh" "$apks/app-release.apk" "$pictures" | tee -a "$pictures/checks.txt" || bad=1
exit $bad
