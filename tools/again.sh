#!/bin/bash
# tools/again.sh <command ...>   Runs a command. When it ends because a download was refused or broke off, it is tried again, twice, after a pause. Any other failure ends at once, as it is.
log=$(mktemp); trap 'rm -f "$log"' EXIT
refused='status code (429|50[0-9])|Could not (GET|HEAD|download)|E429|npm error (network|code (E50[0-9]|ECONNRESET|ETIMEDOUT|EAI_AGAIN))|Failed to download|Failed to fetch|Unable to fetch|Error: Download failed|Read timed out|Connection reset'
for pause in ${AGAIN:-20 60} last; do
  "$@" 2>&1 | tee "$log"; code=${PIPESTATUS[0]}
  [ "$code" = 0 ] && exit 0
  why=$(grep -m1 -E "$refused" "$log") || exit "$code"
  if [ "$pause" = last ]; then echo "::error title=Download refused::Three times in a row. Nothing is said about our code: start this job again later. ${why:0:200}"; exit "$code"; fi
  echo "::warning title=Download refused::Tried again in $pause seconds. ${why:0:200}"; sleep "$pause"
done
