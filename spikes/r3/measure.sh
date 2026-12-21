#!/usr/bin/env bash
# Usage: measure.sh <apk> <package> <activity> <label>. Works on the CI emulator and on a phone over USB.
# First start fills 50,000 records and runs the benchmark; then seven cold starts on the filled database.
set -uo pipefail
apk=$1 pkg=$2 act=$3 label=$4
line() { echo "R3|$label|$*"; }
waitlog() { for _ in $(seq "$2"); do adb logcat -d -v epoch | grep -q "$1" && return 0; sleep 1; done; line "TIMEOUT waiting for $1"; return 1; }
adb uninstall "$pkg" >/dev/null 2>&1; adb install -r "$apk" || exit 1
line "APK_BYTES $(stat -c %s "$apk")"
adb logcat -c; adb shell am start -n "$pkg/$act" >/dev/null
waitlog BENCH_DONE 300
adb logcat -d -v raw | grep -oE '(FIRST_DAY|ENV|BRIDGE|RESULT|WASM|WASM_FAILED|WHY|SCROLL|FAILED) \{.*' | while read -r l; do line "$l"; done
adb logcat -d | grep -E "AndroidRuntime|FATAL|UnsatisfiedLink" | head -20
cold() { # cold <mode or ''>
  adb shell am force-stop "$pkg"; sleep 2; adb logcat -c
  t0=$(adb shell 'date +%s.%N'); w=$(adb shell am start -W -n "$pkg/$act" ${1:+--es mode "$1"} | grep TotalTime | grep -oE '[0-9]+')
  waitlog LAUNCH_DONE 60
  t1=$(adb logcat -d -v epoch | grep -m1 'FIRST_DAY {' | awk '{print $1}')
  line "COLD ${1:-default} $i firstFrameMs=$w realDayOnScreenMs=$(awk -v a="$t0" -v b="$t1" 'BEGIN{printf "%d",(b-a)*1000}') $(adb logcat -d -v raw | grep -oE '(FIRST_DAY|FAILED) \{.*' | head -1)"
}
if [ "$label" = capacitor ]; then modes="'' wasm"; else modes="''"; fi
for i in 1 2 3 4 5 6 7; do eval "for m in $modes; do cold \"\$m\"; done"; done
if [ "$label" = capacitor ]; then
  # Text at normal and double size, and what the keyboard does to the page. The phone's own text size is put back.
  font=$(adb shell settings get system font_scale | tr -d '\r'); [ "$font" = null ] && font=1.0
  for f in 1.0 2.0; do
    adb shell settings put system font_scale $f; adb shell am force-stop "$pkg"; adb logcat -c
    adb shell am start -n "$pkg/$act" --es mode look >/dev/null; waitlog LAUNCH_DONE 60
    adb logcat -d -v raw | grep -oE '(LOOK|KEYBOARD|FAILED) \{.*' | while read -r l; do line "$l"; done
  done
  adb shell settings put system font_scale "$font"
  # Undo a change that spilled to disk, then kill the app in the middle of another and look at what is left.
  adb shell am force-stop "$pkg"; adb logcat -c; adb shell am start -n "$pkg/$act" --es mode torn >/dev/null; waitlog 'TORN {' 60
  adb logcat -d -v raw | grep -oE '(ROLLBACK|TORN|FAILED) \{.*' | while read -r l; do line "$l"; done
  adb shell am force-stop "$pkg"; adb logcat -c; adb shell am start -n "$pkg/$act" --es mode check >/dev/null; waitlog LAUNCH_DONE 60
  adb logcat -d -v raw | grep -oE '(CHECK|FAILED) \{.*' | while read -r l; do line "$l"; done
  # Run shared TypeScript-side code and write to the database with no screen and no WebView.
  adb shell am force-stop "$pkg"; adb logcat -c
  adb shell am broadcast -f 0x20 -n "$pkg/.InboxReceiver" >/dev/null; sleep 12
  adb logcat -d -v raw | grep -oE 'RECEIVER \{.*' | while read -r l; do line "$l"; done
  adb logcat -c; adb shell am start -n "$pkg/$act" >/dev/null; waitlog LAUNCH_DONE 60
  adb logcat -d -v raw | grep -oE 'INBOX \{.*' | while read -r l; do line "$l"; done
fi
exit 0
