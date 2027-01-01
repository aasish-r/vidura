#!/usr/bin/env bash
# watch.sh <owner/repo> <board issue> <file for what was seen>: one line for each new post on the board and each finished run, for a monitor.
set -u; repo=$1; issue=$2; seen=$3; touch "$seen"
snap() {
  gh api "repos/$repo/issues/$issue/comments?per_page=100&since=$(date -u -d '-90 minutes' +%Y-%m-%dT%H:%M:%SZ)" --jq '.[]|select(.body|startswith("LEAD")|not)|"BOARD \(.id) \(.body|gsub("\n";" ")|.[0:260])"' 2>/dev/null
  gh run list -R "$repo" --limit 40 --json databaseId,status,conclusion,workflowName,headBranch --jq '.[]|select(.status=="completed" and .conclusion!="cancelled")|"CI \(.databaseId) \(.conclusion) \(.workflowName) on \(.headBranch)"' 2>/dev/null
}
while true; do snap | while IFS= read -r line; do key=$(cut -d' ' -f1,2 <<<"$line"); grep -qF "$key" "$seen" || { echo "$key" >> "$seen"; echo "$line"; }; done; sleep 45; done
