#!/usr/bin/env bash
# run.sh <checkout after> <checkout before> <an empty folder for the results>
# Plays every scene on both, without a model and with the readings in reads*.txt. About a minute on four cores. Deletes nothing.
set -eu
new=$(realpath "$1"); old=$(realpath "$2"); mkdir -p "$3"; out=$(realpath "$3"); here=$(cd "$(dirname "$0")" && pwd)
if [ -n "$(ls -A "$out")" ]; then echo "$out is not empty. Nothing was played."; exit 1; fi
for mode in alone model; do for set in plays plays2 plays3 plays4; do
  for k in 0 1; do
    node "$here/play.mjs" "$new" $mode "$out/$mode-$set-new" "$here/$set.mjs" $k 2 &
    node "$here/play.mjs" "$old" $mode "$out/$mode-$set-old" "$here/$set.mjs" $k 2 &
  done; wait
done; done
for mode in alone model; do for set in plays plays2 plays3 plays4; do python3 -B "$here/brief.py" "$out/$mode-$set" 1-999 > "$out/$mode-$set.txt"; done; done
ls "$out"/*.txt
