#!/usr/bin/env bash
# sign.sh <keystore> <alias> <apk>...: puts our signature in the place of the one from the build. The password comes in KEYSTORE_PASSWORD.
set -euo pipefail
key=$1 alias=$2; shift 2
tools=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
for f in "$@"; do
  "$tools/apksigner" sign --ks "$key" --ks-key-alias "$alias" --ks-pass env:KEYSTORE_PASSWORD "$f"
  { echo "**$(basename "$f")**: $(stat -c %s "$f") bytes"; "$tools/apksigner" verify --print-certs "$f" | grep -m1 'SHA-256'; echo "machine code inside: $(unzip -l "$f" | grep -c ' lib/' || true) files"; echo; } | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"
done
rm -f "$(dirname "$1")"/*.idsig
