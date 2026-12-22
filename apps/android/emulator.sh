#!/usr/bin/env bash
# emulator.sh <folder with the three APKs> <folder for pictures>: everything that can be tried with nobody there. In CI.
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd); apks=$1 pictures=$2 bad=0; mkdir -p "$pictures"
# Right after its start an emulator now and then refuses an install and gives no reason. Nothing of ours has run by then.
put() { for n in 1 2 3; do adb wait-for-device; adb install -r "$1" && return; echo "install $n of $1 failed"; sleep 10; done; return 1; }
put "$apks/app-debug.apk" && put "$apks/app-debug-androidTest.apk" || exit 1
# On a slow machine Android's own system process stops answering for a while, and its box about that covers whatever is tried next. No such box is shown here.
# That may not hide one about Vidura, so at the end it is looked up whether Vidura ever stopped answering.
adb shell settings put global hide_error_dialogs 1
# AGAIN=<name of a Kotlin test>: only that one, thirty times, each after a fresh install, for one that fails at random. What Android wrote down is kept for each failure.
if [ -n "${AGAIN:-}" ]; then
  for n in $(seq 30); do
    adb uninstall day.vidura.app.debug > /dev/null; put "$apks/app-debug.apk" > /dev/null || exit 1; adb logcat -c
    adb shell am instrument -w --no-hidden-api-checks -e class "day.vidura.app.OnTheEmulatorTest#$AGAIN" day.vidura.app.debug.test/androidx.test.runner.AndroidJUnitRunner > "$pictures/again-$n.txt"
    if grep -q '^OK (' "$pictures/again-$n.txt"; then echo "pass  $n"; else echo "fail  $n"; cat "$pictures/again-$n.txt"; adb logcat -d -v time > "$pictures/again-$n.log"; fi
  done | tee "$pictures/checks.txt"
  ! grep -q '^fail' "$pictures/checks.txt"; exit
fi
adb shell am instrument -w --no-hidden-api-checks day.vidura.app.debug.test/androidx.test.runner.AndroidJUnitRunner | tee "$pictures/tests.txt"
grep -q '^OK (' "$pictures/tests.txt" || { echo 'fail  The tests against the real keystore, alarms and Health Connect'; bad=1; }
adb logcat -c
node "$here/device.ts" emulator "$pictures" | tee "$pictures/checks.txt" || bad=1
adb shell dumpsys dropbox --print data_app_anr > "$pictures/not-answering.txt" || { echo 'fail  Whether Vidura stopped answering cannot be looked up'; bad=1; }
said='pass  Vidura never stopped answering'; if grep -q '^Process: day\.vidura\.app' "$pictures/not-answering.txt"; then said='fail  Vidura stopped answering: not-answering.txt'; bad=1; fi
echo "$said" | tee -a "$pictures/checks.txt"
adb logcat -d -v time '*:W' | grep -iE 'vidura|AndroidRuntime|FATAL|capacitor' | tail -300 > "$pictures/log.txt"
"$here/release.sh" "$apks/app-release.apk" "$pictures" | tee -a "$pictures/checks.txt" || bad=1
exit $bad
