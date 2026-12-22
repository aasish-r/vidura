#!/usr/bin/env bash
# release.sh <apk> <folder>: the release build starts, tells the log nothing, and has no door for debugging. In CI, on the emulator.
set -uo pipefail
app=day.vidura.app; bad=0
say() { echo "$1  $2"; [ "$1" = pass ] || bad=1; }
adb install -r "$1" >/dev/null && say pass "The release installs" || say fail "The release installs"
adb logcat -c; adb shell am start -W -n $app/.MainActivity | grep -E 'TotalTime'; sleep 12
pid=$(adb shell pidof $app); [ -n "$pid" ] && say pass "The release runs" || say fail "The release runs"
adb exec-out screencap -p > "$2/20-release.png"; adb shell dumpsys trust | grep deviceLocked
adb shell cat /proc/net/unix | grep -q "webview_devtools_remote_$pid" && say fail "No door for debugging" || say pass "No door for debugging"
adb logcat -d --pid="$pid" > "$2/release-log.txt"
grep -qE 'Capacitor|chromium: \[INFO:CONSOLE' "$2/release-log.txt" && say fail "Nothing of the page in the log" || say pass "Nothing of the page in the log"
adb logcat -d | grep -A20 'FATAL EXCEPTION' | head -40
adb shell run-as $app ls >/dev/null 2>&1 && say fail "Its files cannot be opened over USB" || say pass "Its files cannot be opened over USB"
adb install -r "$1" >/dev/null && adb shell pidof $app >/dev/null; adb shell am start -W -n $app/.MainActivity | grep -q 'Status: ok' && say pass "An update installs over it" || say fail "An update installs over it"
exit $bad
