#!/usr/bin/env bash
# phone.sh <system image> <profile> [line for config.ini ...]: fetches an emulator, starts it, and ends when it can be worked with. In CI, as a step of its own: when it is red, nothing of ours has run.
# Android says "booted" once and drops its connection a second or two later. A command sent into that gap was the end of the whole start, twice in one job on 23 December.
# So it counts as started only when it has answered several times in a row. One that does not is thrown away, and a new one is made, twice.
set -uo pipefail
image=$1 profile=$2; shift 2
log=${PHONE_LOG:-phone.log} pause=${PHONE_PAUSE:-2} patience=${PHONE_PATIENCE:-300} again=$(cd "$(dirname "$0")/../../tools" && pwd)/again.sh
export ANDROID_SERIAL=emulator-5554 ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"
ask() { timeout -k 5 20 adb "$@" 2> /dev/null; }
# Both have to be there, the system and its settings, which come up last.
answers() { [ "$(ask shell getprop sys.boot_completed | tr -d '\r')" = 1 ] && [ -n "$(ask shell settings get global device_provisioned)" ]; }
start() {
  rm -rf "$ANDROID_AVD_HOME/test.avd"
  echo no | avdmanager create avd --force -n test --package "$image" --device "$profile" > /dev/null || return 1
  printf '%s\n' "$@" >> "$ANDROID_AVD_HOME/test.avd/config.ini"
  setsid nohup emulator -port 5554 -avd test -no-window -gpu swiftshader_indirect -noaudio -no-boot-anim -camera-back none -no-snapshot >> "$log" 2>&1 < /dev/null & phone=$!
  local end=$((SECONDS + patience)) row=0 gaps=0 begun=$SECONDS
  while [ $SECONDS -lt $end ]; do
    kill -0 $phone 2> /dev/null || { echo "The emulator ended by itself after $((SECONDS - begun)) seconds."; return 1; }
    if answers; then row=$((row + 1)); else [ $row = 0 ] || { gaps=$((gaps + 1)); echo "It answered $row times, and then not."; }; row=0; fi
    if [ $row = 5 ]; then
      # What the tests take for granted: no lock over the screen, and nothing that moves by itself.
      ask shell input keyevent 82 && for scale in window_animation_scale transition_animation_scale animator_duration_scale; do ask shell settings put global $scale 0.0 || break; done &&
        [ "$(ask shell settings get global animator_duration_scale | tr -d '\r')" = 0.0 ] && { echo "The phone stands after $((SECONDS - begun)) seconds, with $gaps gaps."; return 0; }
      row=0; gaps=$((gaps + 1))
    fi
    sleep "$pause"
  done
  echo "No steady answer within $patience seconds."; return 1
}
stop() { adb kill-server > /dev/null 2>&1; kill -9 -- "-$phone" "$phone" 2> /dev/null; sleep "$pause"; }

yes 2> /dev/null | sdkmanager --licenses > /dev/null
"$again" timeout -k 10 600 bash -o pipefail -c 'sdkmanager --install platform-tools emulator "$1" 2>&1 | tr "\r" "\n" | sed "/%/d"' - "$image" || exit 1
adb start-server > /dev/null 2>&1
for n in 1 2 3; do
  phone=0
  start "$@" && exit 0
  tail -5 "$log" 2> /dev/null; [ "$phone" = 0 ] || stop
  echo "::warning title=The emulator did not start::Try $n of 3. Nothing of ours has run yet."
done
echo "::error title=Not run, the emulator did not start::Three times. Nothing was tested and nothing is said about our code: start this job again."
exit 1
