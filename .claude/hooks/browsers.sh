#!/bin/bash
# Installs the browsers that the tests of the branch you are on ask for, on a cloud machine.
# vidura-browsers            Chromium and WebKit
# vidura-browsers chromium   only the ones you name
[ "$CLAUDE_CODE_REMOTE" = "true" ] || { echo "Only for cloud machines."; exit 1; }
cd "$(git rev-parse --show-toplevel)" || exit 1
export PLAYWRIGHT_BROWSERS_PATH="$HOME/.cache/vidura-browsers"
[ -x node_modules/.bin/playwright ] || { echo "Playwright is not installed on this branch: run npm ci --ignore-scripts first."; exit 1; }
[ $# -gt 0 ] || set -- chromium webkit
node_modules/.bin/playwright install --with-deps "$@" || exit 1
echo "Ready: $(ls "$PLAYWRIGHT_BROWSERS_PATH" | tr '\n' ' ')"
echo "If a test does not find its browser: export PLAYWRIGHT_BROWSERS_PATH=$PLAYWRIGHT_BROWSERS_PATH"
