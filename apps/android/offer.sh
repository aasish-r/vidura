#!/usr/bin/env bash
# The steps of a release of the phone app that ask GitHub or write there (android.yml: `release`, `page`, `offer`, `keep`). docs/phone-app.md goes through it.
#   offer.sh asked <environment>             somebody has said yes to this environment in this run
#   offer.sh reviewers <environment>         this environment asks somebody
#   offer.sh alone                           no other run is putting something online at this moment. One that only waits for its click does not count
#   offer.sh signed <run>                    this run of Android on main has signed an app. Its number and its commit go to GITHUB_OUTPUT
#   offer.sh site <number> <apk> | none      puts the version that is online into the folder `online`, with this app in its settings, or with none
#   offer.sh keep <number>:<sum> <commit> <apk>     after it is online: the file at GitHub, and the line in apps/front/android.json on main
#   offer.sh unsay                           before an app is taken away: main names none any more, and its file at GitHub says so. From then on no Deploy brings it back
set -euo pipefail
no() { echo "::error title=Stopped::$1"; exit 1; }
out() { echo "$1" >> "$GITHUB_OUTPUT"; }
here=$(cd "$(dirname "$0")" && pwd) what=$1 app=${2:-} HIGHEST='.[].tag_name | capture("^(app|early)-0\\.1\\.(?<n>[0-9]+)$").n | tonumber'
# An app that was taken back stays in this list, so its number is never used again.
highest() { gh api "repos/$REPO/releases?per_page=100" --jq "$HIGHEST" | sort -n | tail -1; }
address=https://vidura-app.pages.dev
# main as it is now. A run that waited, or that is started again, still has the one that it began with.
fresh() { git fetch --quiet --no-tags origin +refs/heads/main:refs/now/main; }
reviewers() {
  local asks; asks=$(gh api "repos/$REPO/environments/$app" --jq '[.protection_rules[]? | select(.type == "required_reviewers") | .reviewers[]?] | length') || asks=0
  [ "${asks:-0}" -gt 0 ] || no "The environment $app asks nobody, or that cannot be read. Settings, Environments, $app, Required reviewers. Nothing was done."
}
# What is written down has to be what is online at this moment, so a job that is started again days later undoes nothing.
online() { local on; on=$(curl -fsS --max-time 30 "$address/phone-app.json" | jq -e .number) || no "The website does not say which app it offers. Start this job again."; [ "$on" = "$1" ] || no "The website offers the app $on by now (0 is none), and this job is about $1. Nothing was written."; }

# name <app> <message> <look>: puts the app into the settings on main. `look` is given the number that stands there, and stops when it may not be replaced.
# main moves often. GitHub takes the file only over the one that was read, and then it is read again.
name() {
  local got blob text old new
  for _ in 1 2 3 4 5; do
    got=$(gh api "repos/$REPO/contents/apps/front/android.json?ref=main" --jq '.sha + " " + (.content | gsub("\n"; ""))') || got=
    read -r blob text <<< "$got"; old=$(base64 -d <<< "$text") && [ "$(jq -r .package <<< "$old")" = day.vidura.app ] || { sleep "${REST:-3}"; continue; }
    "$3" "$(jq '.app.number // 0' <<< "$old")"
    new=$(jq -c --argjson app "$1" '.app = $app' <<< "$old"); if [ "$new" = "$(jq -c . <<< "$old")" ]; then echo "main says so already."; return; fi
    if gh api -X PUT "repos/$REPO/contents/apps/front/android.json" -f branch=main -f sha="$blob" -f message="$2" -f content="$(base64 -w0 <<< "$new")" > /dev/null; then return; fi
    sleep "${REST:-3}"
  done
  no "The line could not be written to main. Start this job again."
}

case $what in
asked)
  # What the settings say now, and what happened in this run: an environment that asks nobody lets every run through without a word.
  reviewers
  yes=$(gh api "repos/$REPO/actions/runs/$GITHUB_RUN_ID/approvals" --jq "[.[] | select(.state == \"approved\") | .environments[].name | select(. == \"$app\")] | length") || yes=0
  [ "${yes:-0}" -gt 0 ] || no "Nobody has said yes to $app in this run, or that cannot be read. Settings, Environments, $app, Required reviewers. Nothing was done."
  ;;
reviewers) reviewers ;;
alone)
  # Two that begin at once see each other, and both stop.
  for of in "deploy.yml deploy" "android.yml Offer it to people (second click)"; do
    runs=''; for status in in_progress queued waiting pending; do runs+=" $(gh api "repos/$REPO/actions/workflows/${of%% *}/runs?status=$status&per_page=100" --jq ".workflow_runs[].id")" || no "GitHub does not say what else is running."; done
    for run in $runs; do
      [ "$run" != "$GITHUB_RUN_ID" ] || continue
      at=$(gh api "repos/$REPO/actions/runs/$run/jobs?per_page=100" --jq "[.jobs[] | select(.name == \"${of#* }\" and .status == \"in_progress\")] | length") || no "GitHub does not say what else is running."
      [ "$at" = 0 ] || no "Another run is putting something online right now: $run. Nothing was changed. Start this job again when that one is done."
    done
  done
  ;;
signed)
  [[ "$app" =~ ^[0-9]+$ ]] || no "That is not the number of a run."
  is=$(gh api "repos/$REPO/actions/runs/$app" --jq '[.path, .head_branch, .head_repository.full_name, .event, .run_number, .head_sha] | join(" ")')
  read -r path branch from event number commit <<< "$is"
  [ "$path $branch $from $event" = ".github/workflows/android.yml main $REPO workflow_dispatch" ] || no "That is no run of Android on main: $is"
  did=$(gh api "repos/$REPO/actions/runs/$app/jobs?filter=all&per_page=100" --jq '[.jobs[] | select(.name == "Sign the app (first click)" and .conclusion == "success")] | length')
  [ "$did" -gt 0 ] || no "That run has signed no app."
  out "number=$number"; out "commit=$commit"
  ;;
site)
  fresh; site=$(curl -fsS --max-time 30 -X POST -H 'content-type: application/cbor' --data-binary $'\xa0' -D - -o /dev/null $address/v1/pushKey | tr -d '\r' | sed -n 's/^x-vidura-version: //Ip')
  [[ "$site" =~ ^[0-9a-f]{7}$ ]] || no "The website does not say which version it is."
  site=$(git rev-parse --verify --quiet "$site^{commit}") && git merge-base --is-ancestor "$site" refs/now/main || no "The version that is online is no commit of main."
  git worktree add --quiet --detach online "$site"; settings=online/apps/front/android.json line=null is=none
  if [ "$app" != none ]; then
    said=$("$here/final.sh" "$3" "$app") || { echo "$said"; exit 1; }; echo "$said"; read -r number sum <<< "$(tail -1 <<< "$said")"
    before=$(highest); again=no; [ "$number" -gt "${before:-0}" ] || again=yes
    # The one that main names is offered once more when the website went back to a version without it, but never one that was taken back.
    if [ $again = yes ]; then main=$(git show refs/now/main:apps/front/android.json | jq -r '"\(.app.number):\(.app.sha256)"'); [ "$number:$sum" != "$main" ] || again=$(gh api "repos/$REPO/releases?per_page=100" --jq "if any(.[]; .tag_name == \"app-0.1.$number\" and .prerelease) then \"yes\" else \"no\" end"); fi
    [ $again = no ] || no "Its number is $number, and there was one with $before already. Android puts no lower number over a higher one. Sign a new app."
    [ "$(jq -c .certs "$settings")" = "$(jq -c .certs "$here/../front/android.json")" ] || no "The website that is online names another certificate. Deploy first."
    mkdir -p online/apps/front/app; cp "$3" online/apps/front/app/vidura.apk; is=$number:$sum line="{\"number\":$number,\"sha256\":\"$sum\"}"
  fi
  new=$(jq -c --argjson app "$line" '.app = $app' "$settings"); echo "$new" > "$settings"
  out "site=$site"; out "app=$is"
  ;;
keep)
  number=${app%:*} sum=${app#*:} commit=$3 file=$4 tag=app-0.1.${app%:*}
  online "$number"
  echo "$sum  $file" | sha256sum -c - || no "This is not the file that is online."
  before=$(highest); [ "$number" -ge "${before:-0}" ] || no "There is one with $before already, which came in between. Offer that one again or sign a new one."
  # Started once more after it stopped half-way: what is there is taken when it is the same file, and a draft that nobody saw is made anew.
  there=$(gh api "repos/$REPO/releases?per_page=100" --jq ".[] | select(.tag_name == \"$tag\") | [.id, .draft, (.prerelease // false), (.assets[0].digest // \"none\")] | join(\" \")"); read -r id draft back digest <<< "$there" || true
  [ "${back:-}" != true ] || no "This app was taken back. Sign a new one."
  if [ "${draft:-}" = false ]; then [ "$digest" = "sha256:$sum" ] || no "Another file with this number is published already."
  else
    [ -z "${id:-}" ] || gh api -X DELETE "repos/$REPO/releases/$id"
    # First as a draft that nobody sees, so that there is never one without its file.
    id=$(gh api "repos/$REPO/releases" -f tag_name="$tag" -f target_commitish="$commit" -F draft=true -f name="Vidura for Android 0.1.$number" -f body="For Android 12 and later. It is offered at https://vidura.day, where it also says what Android asks. SHA-256: $sum" --jq .id)
    curl -fsS --max-time 180 -X POST -H "Authorization: Bearer $GH_TOKEN" -H 'Content-Type: application/vnd.android.package-archive' --data-binary "@$file" "https://uploads.github.com/repos/$REPO/releases/$id/assets?name=vidura.apk" > /dev/null
    gh api -X PATCH "repos/$REPO/releases/$id" -F draft=false > /dev/null
  fi
  newer() { [ "$1" -le "$number" ] || no "main offers $1 already, which is newer."; online "$number"; }
  name "{\"number\":$number,\"sha256\":\"$sum\"}" "The phone app 0.1.$number is offered at vidura.day" newer
  ;;
unsay)
  # The commit of this run stays the same when it is started again days later, and then it must not take away an app that came after it.
  fresh; was=$(jq '.app.number // 0' "$here/../front/android.json")
  since() { [ "$1" = 0 ] || [ "$1" = "$was" ] || no "main names the app $1 by now, and this run was started about ${was/#0/none}. Nothing was written. Start a new one."; }
  since "$(git show refs/now/main:apps/front/android.json | jq '.app.number // 0')"
  if [ "$was" -gt 0 ]; then
    id=$(gh api "repos/$REPO/releases?per_page=100" --jq ".[] | select(.tag_name == \"app-0.1.$was\") | .id"); [ -z "$id" ] || gh api -X PATCH "repos/$REPO/releases/$id" -F prerelease=true -f name="Vidura for Android 0.1.$was, taken back" -f body="Taken back. Please do not install it." > /dev/null
  fi
  name null "The phone app is offered to nobody" since
  ;;
*) no "offer.sh does not know: $what" ;;
esac
