#!/usr/bin/env bash
# final.sh <apk> [number]: is this the app for people? Signed with the key whose certificate the site names (apps/front/android.json), and with no other; with the name and the certificate that the owner registered at Google (registered.json); small enough for the site; closed to a computer over USB; and, when a number is given, that one.
# The last line of what it prints is `<number> <SHA-256 of the file>`. It asks nothing of the network and needs no secret.
set -euo pipefail
no() { echo "::error title=Not the app for people::$1"; exit 1; }
here=$(cd "$(dirname "$0")" && pwd) settings=$here/../front/android.json apk=$1
tools=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
[ -s "$apk" ] || no "There is no file $apk."
want=$(jq -r '.certs[]' "$settings" | tr -d ':' | tr 'A-F' 'a-f')
[ "$(grep -c . <<< "$want")" = 1 ] || no "apps/front/android.json has to name one certificate, that of the final key. docs/phone-app.md says how."
test=$(sed -n 's/^SHA256: //p' "$here/signed-by.txt" | tr -d ':' | tr 'A-F' 'a-f'); [ ${#test} = 64 ] || no "The certificate of the test key is not in signed-by.txt, so it cannot be refused."
said=$("$tools/apksigner" verify --verbose --print-certs "$apk") || no "Its signature does not hold."
has=$(sed -n 's/.*certificate SHA-256 digest: //p' <<< "$said" | sort -u)
[ "$has" != "$test" ] || no "It is signed with the test key."
[ "$has" = "$want" ] || no "It is signed with another key than the one that the site names."
about=$("$tools/aapt2" dump badging "$apk"); name=$(sed -n "s/^package: name='\([^']*\)'.*/\1/p" <<< "$about") number=$(sed -n "s/^package:.* versionCode='\([0-9]*\)'.*/\1/p" <<< "$about")
[ "$name" = "$(jq -r .package "$settings")" ] || no "Its name is $name."
! grep -q '^application-debuggable' <<< "$about" || no "It is open to a computer over USB."
[ "$name $has" = "$(jq -r '.package + " " + (.sha256 | gsub(":"; "") | ascii_downcase)' "$here/registered.json")" ] || no "Its name and its certificate are not the ones registered at Google (registered.json). Android would refuse it on friends' phones."
[ "$(stat -c %s "$apk")" -le 26214400 ] || no "It is larger than the 25 MB that the site can hold."
[ -n "$number" ] || no "It has no number."
[ -z "${2:-}" ] || [ "$number" = "$2" ] || no "Its number is $number, and not $2."
echo "Signed with the final key. Its name, $name, and its certificate are the ones registered at Google."
echo "$number $(sha256sum "$apk" | cut -d' ' -f1)"
