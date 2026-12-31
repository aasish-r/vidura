#!/usr/bin/env bash
# signed-by.sh <keystore>: is this the test key that Google knows? Without it "Continue with Google" is refused in the app, and nobody would see why.
set -uo pipefail
want=$(sed -n 's/^SHA1: //p' "$(dirname "$0")/signed-by.txt")
no() { echo "::error title=The app would not be let in at Google::$1 Nothing is signed. What to do: apps/android/README.md, \"The test key\"."; exit 1; }
[ -s "$1" ] || no "The test key is gone from the cache."
has=$(keytool -list -v -keystore "$1" -storepass not-a-secret -alias test 2> /dev/null | sed -n 's/^[[:space:]]*SHA1: //p')
[ -n "$has" ] || no "The test key cannot be read."
[ "$has" = "$want" ] || no "This is another test key, $has."
echo "Signed with the key that Google knows."
