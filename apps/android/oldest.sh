#!/usr/bin/env bash
# oldest.sh <folder with the APKs> <folder for pictures>: the oldest Android we take, with the web view it came with. In CI.
# That web view is too old to hold the records, so the app has to say so in words, and not stay white or fall over.
set -uo pipefail
app=day.vidura.app.debug apks=$1 pictures=$2 bad=0; mkdir -p "$pictures"
# It changes settings, fills the storage and empties the app. Never on somebody's phone.
[ "$(adb shell getprop ro.hardware | tr -d '\r')" = ranchu ] || { echo "This is not an emulator, so nothing is done to it."; exit 1; }
say() { echo "$1  $2" | tee -a "$pictures/checks.txt"; [ "$1" = pass ] || bad=1; }
echo "Android $(adb shell getprop ro.build.version.release), $(adb shell dumpsys webviewupdate | grep 'Current WebView package')" | tee "$pictures/checks.txt"
# The slow emulator's own home screen may stop answering, and its notice would cover the page. A stop of ours is looked for in the log.
adb shell settings put global hide_error_dialogs 1; adb logcat -c
adb install -r "$apks/app-debug.apk" >/dev/null && adb install -r "$apks/app-debug-androidTest.apk" >/dev/null && say pass "It installs" || say fail "It installs"
# This Android was never set up. It lets no notice of any app be heard until whoever sets it up has switched that off and on once ("mDisableNotificationEffects=true", seen on 1 January 2027). A phone in use has that behind it, and here it is done with Android's own command.
adb shell cmd statusbar send-disable-flag notification-alerts; sleep 2; adb shell cmd statusbar send-disable-flag none; sleep 2
adb shell dumpsys notification | grep -q 'mDisableNotificationEffects=false' && say pass "Android lets notices be heard" || { say fail "Android lets notices be heard"; adb shell dumpsys statusbar | grep -iA12 'mDisableRecords' | head -30; }
# One test forty times, for one that fails at random: as on the newest Android.
[ -z "${AGAIN:-}" ] || exec "$(dirname "$0")/emulator.sh" "$apks" "$pictures"
# Reading the calendar and Health Connect needs a newer web view, so those tests step aside here.
adb shell am instrument -w --no-hidden-api-checks $app.test/androidx.test.runner.AndroidJUnitRunner | tee "$pictures/tests.txt"
grep -q '^OK (' "$pictures/tests.txt" && say pass "Keys, inbox and alarms" || say fail "Keys, inbox and alarms"
adb shell am start -W -n $app/day.vidura.app.MainActivity >/dev/null; sleep 15
adb exec-out screencap -p > "$pictures/oldest.png"
adb shell pidof $app >/dev/null && ! adb logcat -d | grep -qE "ANR in $app|Process: $app," && say pass "It runs" || say fail "It runs"
# Looked at twice: the web view tells its words only to someone who has asked before.
adb shell uiautomator dump /data/local/tmp/window.xml >/dev/null; sleep 5; adb shell uiautomator dump /data/local/tmp/window.xml >/dev/null; adb shell cat /data/local/tmp/window.xml > "$pictures/window.xml"
grep -q "package=\"$app\"" "$pictures/window.xml" || say fail "Something else lies over the app: $(grep -oE 'text="[^"]+"' "$pictures/window.xml" | cut -d\" -f2 | paste -sd, -)"
grep -q "WebView" "$pictures/window.xml" && grep -q "One update first" "$pictures/window.xml" && say pass "It says that the web view is too old" || say fail "It says that the web view is too old"
at=$(grep -oE 'text="Open the Play Store"[^>]*bounds="[^"]*"' "$pictures/window.xml" | grep -oE '[0-9]+' | tail -4 | tr '\n' ' '); read -r x1 y1 x2 y2 <<< "$at"
# This emulator has no Play Store. That Android is asked for that page is as far as it goes here.
adb logcat -c; [ -n "${y2:-}" ] && adb shell input tap $(((x1 + x2) / 2)) $(((y1 + y2) / 2)); sleep 3
adb logcat -d | grep 'START u0' | grep -q 'dat=market://details' && say pass "Its button asks for the web view's page in the Play Store" || say fail "Its button asks for the web view's page in the Play Store"
exit $bad
