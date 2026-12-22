#!/usr/bin/env bash
# oldest.sh <folder with the APKs> <folder for pictures>: the oldest Android we take, with the web view it came with. In CI.
# That web view is too old to hold the records, so the app has to say so in words, and not stay white or fall over.
set -uo pipefail
app=day.vidura.app.debug apks=$1 pictures=$2 bad=0; mkdir -p "$pictures"
say() { echo "$1  $2" | tee -a "$pictures/checks.txt"; [ "$1" = pass ] || bad=1; }
echo "Android $(adb shell getprop ro.build.version.release), $(adb shell dumpsys webviewupdate | grep 'Current WebView package')" | tee "$pictures/checks.txt"
adb install -r "$apks/app-debug.apk" >/dev/null && adb install -r "$apks/app-debug-androidTest.apk" >/dev/null && say pass "It installs" || say fail "It installs"
adb shell am instrument -w --no-hidden-api-checks $app.test/androidx.test.runner.AndroidJUnitRunner | tee "$pictures/tests.txt"
grep -q '^OK (' "$pictures/tests.txt" && say pass "Keys, inbox, alarms and calendar" || say fail "Keys, inbox, alarms and calendar"
adb shell am start -W -n $app/day.vidura.app.MainActivity >/dev/null; sleep 15
adb exec-out screencap -p > "$pictures/oldest.png"
adb shell pidof $app >/dev/null && say pass "It runs" || say fail "It runs"
# Looked at twice: the web view tells its words only to someone who has asked before.
adb shell uiautomator dump /data/local/tmp/window.xml >/dev/null; sleep 5; adb shell uiautomator dump /data/local/tmp/window.xml >/dev/null; adb shell cat /data/local/tmp/window.xml > "$pictures/window.xml"
grep -q "WebView" "$pictures/window.xml" && grep -q "One update first" "$pictures/window.xml" && say pass "It says that the web view is too old" || say fail "It says that the web view is too old"
exit $bad
