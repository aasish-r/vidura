#!/usr/bin/env bash
# why.sh <run id> [owner/repo]: the failed jobs of a GitHub run, which tests, and the distinct reasons. Reads only.
set -u; run=$1; repo=${2:-$(git remote get-url origin | sed -E 's#\.git$##; s#.*[:/]([^/:]+/[^/]+)$#\1#')}; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
gh run view "$run" -R "$repo" --json headBranch,headSha,jobs --jq '"\(.headBranch) \(.headSha[0:7])", (.jobs[]|"\(.databaseId) \(.name) \(.conclusion)")'
for job in $(gh run view "$run" -R "$repo" --json jobs --jq '.jobs[]|select(.conclusion=="failure").databaseId'); do
  gh api "repos/$repo/actions/jobs/$job/logs" | cut -c30-600 | sed 's/\x1b\[[0-9;]*m//g' > "$tmp/$job"; echo "--- $job"
  grep -E '^FAIL|^fail |^\s+[0-9]+\) |[0-9]+ (passed|failed|flaky)|not noticed|^MISSED|^STALE|More than promised|##\[error' "$tmp/$job" | sort | uniq -c | sort -rn | head -30 | cut -c1-210
  echo "reasons:"; grep -E '(Error|TypeError|TimeoutError):|waiting for|^\s+\+\s+"' "$tmp/$job" | sort | uniq -c | sort -rn | head -14 | cut -c1-260
done
