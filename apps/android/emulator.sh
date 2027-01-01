#!/usr/bin/env bash
# emulator.sh <folder with the three APKs> <folder for pictures>: everything that can be tried with nobody there. In CI.
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd); apks=$1 pictures=$2 bad=0; mkdir -p "$pictures"
# It changes settings, fills the storage and empties the app. Never on somebody's phone.
[ "$(adb shell getprop ro.hardware | tr -d '\r')" = ranchu ] || { echo "This is not an emulator, so nothing is done to it."; exit 1; }
# On a slow machine other apps stop answering for a while, mostly the phone's own start page while it starts. Android's box about that lies on everything that is tried next:
# our app is not in front then, and Back closes the box. No new box is shown from here on, and one that is there already is answered with "Wait".
# That may not hide one about Vidura, so at the end it is looked up whether Vidura ever stopped answering.
adb shell settings put global hide_error_dialogs 1
for n in 1 2 3 4 5 6; do
  box=$(adb shell dumpsys window windows | grep -o 'Application Not Responding: [^ }]*' | head -1); [ -n "$box" ] || break
  echo "note  $box, before the first test"
  at=$(adb shell 'uiautomator dump /data/local/tmp/box.xml > /dev/null; cat /data/local/tmp/box.xml' | grep -o 'text="Wait"[^>]*bounds="[^"]*"' | grep -o '[0-9]*' | tail -4 | tr '\n' ' '); read -r x y x2 y2 <<< "$at"
  [ -n "${y2:-}" ] && adb shell input tap $(((x + x2) / 2)) $(((y + y2) / 2)); sleep 3
done
# Right after its start an emulator now and then refuses an install and gives no reason. Nothing of ours has run by then.
put() { local n; for n in 1 2 3; do adb wait-for-device; adb install -r "$1" && return; echo "install $n of $1 failed"; sleep 10; done; return 1; }
put "$apks/app-debug.apk" && put "$apks/app-debug-androidTest.apk" || { echo "::error title=Not run, the app was not installed::The phone refused it three times, 10 seconds apart. No test has run."; exit 1; }
# AGAIN="cuts <how many> [half]": the first minute, ended by the system at that many random moments, or only with half a sentence in the bar.
case "${AGAIN:-}" in cuts*) read -r _ many only <<< "$AGAIN"; node "$here/cuts.mjs" "${many:-20}" "$((RANDOM * 32768 + RANDOM))" ${only:+"$only"} | tee "$pictures/checks.txt"; bad=${PIPESTATUS[0]}; adb logcat -d -v time '*:W' | grep -iE 'vidura|AndroidRuntime|FATAL' | tail -400 > "$pictures/log.txt"; exit "$bad";; esac
# AGAIN="<name of a Kotlin test> <seconds>": only that one, forty times, each after a fresh install and that many seconds of rest, for one that fails at random.
# What it does to the tests behind it: "OnTheEmulatorTest#<name>,day.vidura.app.PhoneSafeTest 0".
if [ -n "${AGAIN:-}" ]; then
  read -r name rest <<< "$AGAIN"; case "$name" in *#*) ;; *) name="OnTheEmulatorTest#$name";; esac      # one of another class with its class before it: "GuardTest#..."
  for n in $(seq 40); do
    adb uninstall day.vidura.app.debug > /dev/null; put "$apks/app-debug.apk" > /dev/null || exit 1; adb logcat -c; sleep "${rest:-0}"
    adb shell am instrument -w -r --no-hidden-api-checks -e class "day.vidura.app.$name" day.vidura.app.debug.test/androidx.test.runner.AndroidJUnitRunner > "$pictures/again-$n.txt"
    adb logcat -d -v time > "$pictures/again-$n.log"; note=$(grep -o 'Android lost a leave' "$pictures/again-$n.log" | head -1)
    # One that stepped aside (-3, -4) has judged nothing, and that is no pass.
    if grep -q '^OK (' "$pictures/again-$n.txt" && ! grep -qE 'STATUS_CODE: -[34]' "$pictures/again-$n.txt"; then echo "pass  $n  $(grep -m1 '^Time:' "$pictures/again-$n.txt" | tr -d '\r')  $note"; [ -n "$note" ] || rm "$pictures/again-$n".*; else echo "fail  $n  $note"; fi
  done | tee "$pictures/checks.txt"
  ! grep -q '^fail' "$pictures/checks.txt"; exit
fi
# ONLY=<words>: only the checks of the page with these words in their name.
if [ -n "${ONLY:-}" ]; then node "$here/device.ts" emulator "$pictures" | tee "$pictures/checks.txt"; exit; fi
# PART=3/8: the third of eight phones side by side, each with its groups of what follows (groups.ts). Without it one phone does all of it.
here() { [ -z "${PART:-}" ] || node "$here/groups.ts" "$PART" "$1"; }
! here kotlin || {
  began=$SECONDS
  # What stands in front is written down meanwhile. On 25 December six tests in a row said that the app was not in front, on one phone of four, and nothing told what was.
  # On 9414895a it did tell: the phone's own start page had stopped answering, and the box about it lay on top. device.ts answers such a box, and these tests cannot. So it is taken away beside them.
  while :; do adb shell dumpsys window 2>/dev/null | grep -m1 mCurrentFocus | sed "s/^/$(date +%T) /"; "$here/box.sh"; sleep 2; done > "$pictures/in-front.txt" & front=$!
  adb shell am instrument -w --no-hidden-api-checks day.vidura.app.debug.test/androidx.test.runner.AndroidJUnitRunner | tee "$pictures/tests.txt"
  kill "$front"; wait "$front" 2>/dev/null
  grep '^note' "$pictures/in-front.txt"
  grep -q '^OK (' "$pictures/tests.txt" || { echo 'fail  The tests against the real keystore, alarms and Health Connect'; bad=1; echo 'note  In front while they ran:'; uniq -f 1 "$pictures/in-front.txt" | tail -40; }
  echo "time  kotlin: $((SECONDS - began)) s"
}
adb logcat -c
node "$here/device.ts" emulator "$pictures" | tee "$pictures/checks.txt" || bad=1
# A phone that is gone never answers, so each of these ends by itself.
timeout -k 5 60 adb shell dumpsys dropbox --print data_app_anr > "$pictures/not-answering.txt" || { echo 'fail  Whether Vidura stopped answering cannot be looked up'; bad=1; }
said='pass  Vidura never stopped answering'; if grep -q '^Process: day\.vidura\.app' "$pictures/not-answering.txt"; then said='fail  Vidura stopped answering: not-answering.txt'; bad=1; fi
echo "$said" | tee -a "$pictures/checks.txt"
timeout -k 5 60 adb logcat -d -v time '*:W' | grep -iE 'vidura|AndroidRuntime|FATAL|capacitor' | tail -300 > "$pictures/log.txt"
! here release || { began=$SECONDS; "$here/release.sh" "$apks/app-release.apk" "$pictures" | tee -a "$pictures/checks.txt" || bad=1; echo "time  release: $((SECONDS - began)) s"; }
exit $bad
