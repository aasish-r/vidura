#!/usr/bin/env bash
# The steps of a release of the phone app that ask GitHub or write there (android.yml: `release`, `page`, `offer`, `keep`). docs/phone-app.md goes through it.
#   offer.sh asked <environment>             somebody has said yes to this environment in this run
#   offer.sh signed <run>                    this run of Android on main has signed an app. Its number and its commit go to GITHUB_OUTPUT
#   offer.sh site <number> <apk> | none      puts the version that is online into the folder `online`, with this app in its settings, or with none
#   offer.sh keep <number>:<sum> <commit> <apk> | none     after it is online: the file at GitHub, and the line in apps/front/android.json on main
set -euo pipefail
no() { echo "::error title=Stopped::$1"; exit 1; }
out() { echo "$1" >> "$GITHUB_OUTPUT"; }
here=$(cd "$(dirname "$0")" && pwd) what=$1 app=$2 HIGHEST='.[].tag_name | capture("^(app|early)-0\\.1\\.(?<n>[0-9]+)$").n | tonumber'
# An app that was taken back stays in this list, so its number is never used again.
highest() { gh api "repos/$REPO/releases?per_page=100" --jq "$HIGHEST" | sort -n | tail -1; }

case $what in
asked)
  # Not what the settings say but what happened: an environment that asks nobody lets every run through, and then nobody stands here.
  yes=$(gh api "repos/$REPO/actions/runs/$GITHUB_RUN_ID/approvals" --jq "[.[] | select(.state == \"approved\") | .environments[].name | select(. == \"$app\")] | length") || yes=0
  [ "${yes:-0}" -gt 0 ] || no "Nobody has said yes to $app in this run, or that cannot be read. Settings, Environments, $app, Required reviewers. Nothing was done."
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
  site=$(curl -fsS --max-time 30 -X POST -H 'content-type: application/cbor' --data-binary $'\xa0' -D - -o /dev/null https://vidura-app.pages.dev/v1/pushKey | tr -d '\r' | sed -n 's/^x-vidura-version: //Ip')
  [[ "$site" =~ ^[0-9a-f]{7}$ ]] || no "The website does not say which version it is."
  site=$(git rev-parse --verify --quiet "$site^{commit}") && git merge-base --is-ancestor "$site" origin/main || no "The version that is online is no commit of main."
  git worktree add --quiet --detach online "$site"; settings=online/apps/front/android.json line=null is=none
  if [ "$app" != none ]; then
    said=$("$here/final.sh" "$3" "$app") || { echo "$said"; exit 1; }; echo "$said"; read -r number sum <<< "$(tail -1 <<< "$said")"
    before=$(highest); [ "$number" -gt "${before:-0}" ] || no "Its number is $number, and there was one with $before already. Android puts no lower number over a higher one. Sign a new app."
    [ "$(jq -c .certs "$settings")" = "$(jq -c .certs "$here/../front/android.json")" ] || no "The website that is online names another certificate. Deploy first."
    mkdir -p online/apps/front/app; cp "$3" online/apps/front/app/vidura.apk; is=$number:$sum line="{\"number\":$number,\"sha256\":\"$sum\"}"
  fi
  new=$(jq -c --argjson app "$line" '.app = $app' "$settings"); echo "$new" > "$settings"
  out "site=$site"; out "app=$is"
  ;;
keep)
  number=0 line=null
  if [ "$app" != none ]; then
    number=${app%:*} sum=${app#*:} commit=$3 file=$4 tag=app-0.1.${app%:*}
    echo "$sum  $file" | sha256sum -c - || no "This is not the file that is online."
    before=$(highest); [ "$number" -ge "${before:-0}" ] || no "There is one with $before already, which came in between. Offer that one again or sign a new one."
    # Started once more after it stopped half-way: what is there is taken when it is the same file, and a draft that nobody saw is made anew.
    there=$(gh api "repos/$REPO/releases?per_page=100" --jq ".[] | select(.tag_name == \"$tag\") | [.id, .draft, (.assets[0].digest // \"none\")] | join(\" \")"); read -r id draft digest <<< "$there" || true
    if [ "${draft:-}" = false ]; then [ "$digest" = "sha256:$sum" ] || no "Another file with this number is published already."
    else
      [ -z "${id:-}" ] || gh api -X DELETE "repos/$REPO/releases/$id"
      # First as a draft that nobody sees, so that there is never one without its file.
      id=$(gh api "repos/$REPO/releases" -f tag_name="$tag" -f target_commitish="$commit" -F draft=true -f name="Vidura for Android 0.1.$number" -f body="For Android 12 and later. It is offered at https://vidura.day, where it also says what Android asks. SHA-256: $sum" --jq .id)
      curl -fsS --max-time 180 -X POST -H "Authorization: Bearer $GH_TOKEN" -H 'Content-Type: application/vnd.android.package-archive' --data-binary "@$file" "https://uploads.github.com/repos/$REPO/releases/$id/assets?name=vidura.apk" > /dev/null
      gh api -X PATCH "repos/$REPO/releases/$id" -F draft=false > /dev/null
    fi
    line="{\"number\":$number,\"sha256\":\"$sum\"}"
  fi
  # main moves often. GitHub takes the file only over the one that was read, and then it is read again.
  for _ in 1 2 3 4 5; do
    read -r blob text <<< "$(gh api "repos/$REPO/contents/apps/front/android.json?ref=main" --jq '.sha + " " + (.content | gsub("\n"; ""))')"; old=$(base64 -d <<< "$text"); was=$(jq '.app.number // 0' <<< "$old")
    [ "$app" = none ] || [ "$was" -le "$number" ] || no "main offers $was already, which is newer."
    new=$(jq -c --argjson app "$line" '.app = $app' <<< "$old"); if [ "$new" = "$(jq -c . <<< "$old")" ]; then echo "main says so already."; kept=yes; break; fi
    if gh api -X PUT "repos/$REPO/contents/apps/front/android.json" -f branch=main -f sha="$blob" -f message="$([ "$app" = none ] && echo "The phone app is offered to nobody" || echo "The phone app 0.1.$number is offered at vidura.day")" -f content="$(base64 -w0 <<< "$new")" > /dev/null; then kept=yes; break; fi
    sleep "${REST:-3}"
  done
  [ "${kept:-}" = yes ] || no "The line could not be written to main. Start this job again: until then no Deploy goes online."
  if [ "$app" = none ] && [ "$was" -gt 0 ]; then
    id=$(gh api "repos/$REPO/releases?per_page=100" --jq ".[] | select(.tag_name == \"app-0.1.$was\") | .id"); [ -z "$id" ] || gh api -X PATCH "repos/$REPO/releases/$id" -F prerelease=true -f name="Vidura for Android 0.1.$was, taken back" -f body="Taken back. Please do not install it." > /dev/null
  fi
  ;;
*) no "offer.sh does not know: $what" ;;
esac
