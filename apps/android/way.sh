#!/usr/bin/env bash
# way.sh <folder>              the way of the app to people, up to the site: `app-release.apk` and `next.apk` in that folder are signed with a key that is made here, looked at as in the job `release`, and put into the site as in a Deploy.
# way.sh <folder> <pictures>   and then on an emulator: the first is installed, somebody lives in it, and the second is put over it. In CI (android.yml, `way`).
# The key is thrown away with the machine, and nothing here is published. It changes apps/front/android.json and registered.json, so never in a folder that somebody works in.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd) folder=$(cd "$1" && pwd) front=$(cd "$(dirname "$0")/../front" && pwd)
[ "${GITHUB_ACTIONS:-}" = true ] || { echo "Only on a machine of GitHub's: it changes the settings of the site."; exit 1; }
refused() { local what=$1; shift; if "$@" > "$folder/said.txt" 2>&1; then echo "fail  $what: it was let through"; exit 1; fi; echo "pass  $what: $(grep -oE 'INSTALL_FAILED_[A-Z_]+|::error[^:]*::.*|Error: .*' "$folder/said.txt" | head -1)"; }

if [ $# = 1 ]; then
  KEYSTORE_PASSWORD=$(head -c 24 /dev/urandom | base64 | tr -d '/+='); export KEYSTORE_PASSWORD
  # As the owner makes the real one: RSA, 4096 bits, alias vidura.
  for k in final other; do keytool -genkeypair -keystore "$folder/$k.p12" -storetype PKCS12 -storepass:env KEYSTORE_PASSWORD -alias vidura -keyalg RSA -keysize 4096 -validity 10000 -dname 'CN=Thrown away'; done
  cp "$folder/next.apk" "$folder/stranger.apk"; cp "$folder/next.apk" "$folder/stand-in.apk"
  "$here/sign.sh" "$folder/final.p12" vidura "$folder/app-release.apk" "$folder/next.apk"; "$here/sign.sh" "$folder/other.p12" vidura "$folder/stranger.apk"
  # The key of today stands in for the one that Google knows, too.
  names() { jq -n --arg c "$1" '{ package: "day.vidura.app", sha256: $c }' > "$here/registered.json"; jq -n --arg c "$1" --argjson app "$2" '{ package: "day.vidura.app", certs: [$c | select(. != "")], app: $app }' > "$front/android.json"; }
  names '' null; refused 'No certificate is named yet' "$here/final.sh" "$folder/next.apk"
  names "$(keytool -list -v -keystore "$folder/final.p12" -storepass:env KEYSTORE_PASSWORD -alias vidura | sed -n 's/^[[:space:]]*SHA256: //p')" null
  cp "$here/registered.json" "$folder/known.json"; jq '.sha256 = "AB"' "$folder/known.json" > "$here/registered.json"; refused 'An app whose key Google does not know' "$here/final.sh" "$folder/next.apk"; cp "$folder/known.json" "$here/registered.json"
  "$here/final.sh" "$folder/app-release.apk"; read -r this _ <<< "$("$here/final.sh" "$folder/app-release.apk" | tail -1)"
  read -r number sum <<< "$("$here/final.sh" "$folder/next.apk" "$((this + 1))" | tail -1)"
  refused 'An app signed with another key' "$here/final.sh" "$folder/stranger.apk"
  refused 'The app as the build leaves it' "$here/final.sh" "$folder/stand-in.apk"
  refused 'An app with another number' "$here/final.sh" "$folder/next.apk" "$this"
  { cat "$folder/next.apk"; echo; } > "$folder/changed.apk"; refused 'An app that somebody has changed' "$here/final.sh" "$folder/changed.apk"
  names "$(jq -r '.certs[0]' "$front/android.json")" "$(jq -n --argjson n "$number" --arg s "$sum" '{ number: $n, sha256: $s }')"
  export WHOLE=yes; mkdir -p "$front/app"; refused 'A site without its app' node "$front/build.ts"
  cp "$folder/changed.apk" "$front/app/vidura.apk"; refused 'A site with another file' node "$front/build.ts"
  cp "$folder/next.apk" "$front/app/vidura.apk"; node "$front/build.ts"
  cmp "$folder/next.apk" "$front/dist/vidura.apk"; [ "$(jq .number "$front/dist/phone-app.json")" = "$number" ]
  grep -q "<meta name=\"phone-app\" content=\"$number\" />" "$front/dist/index.html"; grep -q "$(jq -r '.certs[0]' "$front/android.json")" "$front/dist/.well-known/assetlinks.json"
  echo "pass  The site offers $number, the same file to the byte, and names its certificate"; exit
fi

pictures=$2 app=day.vidura.app; mkdir -p "$pictures"
[ "$(adb shell getprop ro.hardware | tr -d '\r')" = ranchu ] || { echo "This is not an emulator, so nothing is done to it."; exit 1; }
adb uninstall $app > /dev/null 2>&1 || true; adb install --user 0 "$folder/app-release.apk" > /dev/null   # device.ts begins with an app that is there
{
  PACKAGE=$app OVER=$folder/next.apk ONLY='A newer app over this one' node "$here/device.ts" emulator "$pictures"
  adb uninstall $app > /dev/null 2>&1 || true; adb install --user 0 "$folder/next.apk" > /dev/null
  refused 'An app with a lower number over it' adb install -r --user 0 "$folder/app-release.apk"
  refused 'An app signed with another key over it' adb install -r --user 0 "$folder/stranger.apk"
} | tee "$pictures/checks.txt"
# A name that fits no check would play none, and say nothing.
grep -q '^pass  A newer app over this one' "$pictures/checks.txt"
