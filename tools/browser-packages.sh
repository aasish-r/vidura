#!/bin/bash
# tools/browser-packages.sh <browser ...>   The system packages that a browser needs, as root and under tools/again.sh. Mostly it takes under a minute.
# GitHub's machines ask one server near them. On 22 December that one was slow twice, up to sixteen minutes for 140 MB, and every new try asked the same one again.
# So the first try has two and a half minutes, and from the second on Ubuntu's own server is asked. The packages are the same and are signed by Ubuntu, and what has come stays.
apt=${APT:-/etc/apt} tried=${TRIED:-/run/packages-tried} most=150
if [ -e "$tried" ]; then
  most=300; echo 'The server near this machine was too slow or refused. Now Ubuntu’s own is asked.'
  grep -rlF azure.archive.ubuntu.com "$apt" 2>/dev/null | while read -r f; do sed -i 's/azure\.archive\.ubuntu\.com/archive.ubuntu.com/g' "$f"; done
fi
touch "$tried"; exec timeout -k 10 "${MOST:-$most}" npx playwright install-deps "$@"
