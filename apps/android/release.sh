#!/usr/bin/env bash
# release.sh <apk> <folder>: the release build starts, tells the log nothing, and has no door for debugging. In CI, on the emulator.
set -uo pipefail
app=day.vidura.app; bad=0
say() { echo "$1  $2"; [ "$1" != fail ] || bad=1; }
adb install -r --user 0 "$1" >/dev/null && say pass "The release installs" || say fail "The release installs"
adb logcat -c; adb shell am start -W -n $app/.MainActivity | grep -E 'TotalTime'; sleep 12
pid=$(adb shell pidof $app); [ -n "$pid" ] && say pass "The release runs" || say fail "The release runs"
adb exec-out screencap -p > "$2/20-release.png"
# On an Android built for developers the web view opens this door for every app, so there it proves nothing.
if [ "$(adb shell getprop ro.build.type)" != user ]; then say "?   " "No door for debugging: cannot be told on this Android"
elif adb shell cat /proc/net/unix | grep -q "webview_devtools_remote_$pid"; then say fail "No door for debugging"; else say pass "No door for debugging"; fi
adb logcat -d --pid="$pid" > "$2/release-log.txt"
grep -qE 'Capacitor|chromium: \[INFO:CONSOLE' "$2/release-log.txt" && say fail "Nothing of the page in the log" || say pass "Nothing of the page in the log"
adb logcat -d | grep -A20 'FATAL EXCEPTION' | head -40
adb shell run-as $app ls >/dev/null 2>&1 && say fail "Its files cannot be opened over USB" || say pass "Its files cannot be opened over USB"
adb install -r --user 0 "$1" >/dev/null && adb shell pidof $app >/dev/null; adb shell am start -W -n $app/.MainActivity | grep -q 'Status: ok' && say pass "An update installs over it" || say fail "An update installs over it"
# The sound of a reminder is named by its address alone, and the build leaves out what it thinks nobody names.
aapt=$(ls "${ANDROID_HOME:-/none}"/build-tools/*/aapt2 2>/dev/null | tail -1); if [ -z "$aapt" ]; then say "?   " "The sound of a reminder is in the release: no aapt2 here"; elif "$aapt" dump resources "$1" | grep -q "raw/reminder" && [ "$(unzip -l "$1" | grep -cE '[0-9]{6} .*\.ogg$')" -ge 1 ]; then say pass "The sound of a reminder is in the release"; else say fail "The sound of a reminder is in the release"; fi
exit $bad
