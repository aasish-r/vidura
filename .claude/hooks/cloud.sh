#!/bin/bash
# Makes a cloud machine ready for work on Vidura. Does nothing anywhere else.
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
# The code needs Node 24; the machine starts with 22.
if [ -d /opt/node24/bin ]; then
  export PATH="/opt/node24/bin:$PATH"
  [ -n "$CLAUDE_ENV_FILE" ] && echo 'export PATH="/opt/node24/bin:$PATH"' >> "$CLAUDE_ENV_FILE"
fi
# The browsers that come with the machine are older than the ones our tests ask for. Ours get a folder of their own,
# in the version that the branch you work on asks for: run vidura-browsers after npm ci.
export PLAYWRIGHT_BROWSERS_PATH="$HOME/.cache/vidura-browsers"
[ -n "$CLAUDE_ENV_FILE" ] && echo "export PLAYWRIGHT_BROWSERS_PATH=\"$PLAYWRIGHT_BROWSERS_PATH\"" >> "$CLAUDE_ENV_FILE"
install -m 755 .claude/hooks/browsers.sh /usr/local/bin/vidura-browsers || echo "vidura-browsers could not be put in place."
git fetch --quiet origin '+refs/heads/*:refs/remotes/origin/*' || echo "The branches could not be fetched."
[ -f package-lock.json ] && { npm ci --ignore-scripts --no-audit --no-fund --silent || echo "npm ci failed: run it again and read why."; }
echo "This is a cloud machine with Node $(node --version). After changing to another branch, run: npm ci --ignore-scripts"
echo "Whole test suites may run here, browser tests too: run vidura-browsers once after npm ci. Android and speed run in GitHub Actions when you push."
