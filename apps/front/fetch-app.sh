#!/usr/bin/env bash
# fetch-app.sh: brings the phone app that android.json names, before the site that goes online is built. It was published by the job `keep` of android.yml, and here it is looked at once more: the same file to the byte, and signed with the final key.
set -euo pipefail
cd "$(dirname "$0")"; settings=android.json
[ "$(jq -r '.app == null' "$settings")" = false ] || { echo "No phone app is offered."; exit 0; }
number=$(jq -r .app.number "$settings") want=$(jq -r .app.sha256 "$settings"); mkdir -p app
curl -fsSL --retry 3 --max-time 180 -o app/vidura.apk "https://github.com/aasish-r/vidura/releases/download/app-0.1.$number/vidura.apk"
echo "$want  app/vidura.apk" | sha256sum -c - || { rm -f app/vidura.apk; echo "::error title=Not the app that was published::The file has another content than the one that android.json names."; exit 1; }
../android/final.sh app/vidura.apk "$number"
