#!/usr/bin/env bash
# Creates the Expo app in ./app from the SDK 58 template and adds the spike screen. Run in CI, not on a weak laptop.
set -euo pipefail
cd "$(dirname "$0")"
rm -rf app
npx --yes create-expo-app@latest app --template blank@sdk-58 --no-install --yes
cp App.js app/App.js; cp ../shared/bench.js app/bench.js
cd app
node -e '
const f = "app.json", j = JSON.parse(require("fs").readFileSync(f));
j.expo.name = "Spike Expo"; j.expo.slug = "spike-expo";
j.expo.android = { ...j.expo.android, package: "day.vidura.spike.expo", allowBackup: false };
j.expo.plugins = [["expo-sqlite", { enableFTS: true, useSQLCipher: true }]];
require("fs").writeFileSync(f, JSON.stringify(j, null, 2));'
npm install --no-audit --no-fund
npx expo install expo-sqlite @shopify/flash-list
CI=1 npx expo prebuild --platform android --no-install
npm ls expo react-native expo-sqlite @shopify/flash-list --depth=0 || true
