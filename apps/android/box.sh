#!/usr/bin/env bash
# box.sh: another app has stopped answering, and Android's box about it lies on everything. That app is ended, and its box goes with it. In CI, on an emulator only (emulator.sh).
# It says so. A box about Vidura is left alone: what it covers has to fail. So is one about the system's own bars, because ending those ends more than a box.
set -uo pipefail
box=$(adb shell dumpsys window windows 2> /dev/null | tr -d '\r' | grep -o 'Application Not Responding: [A-Za-z0-9_.]*' | head -1); app=${box##*: }
case "$app" in '' | day.vidura* | com.android.systemui) exit 0;; esac
adb shell am force-stop "$app" < /dev/null; echo "note  Android's box about $app was in the way, and the app was ended"
