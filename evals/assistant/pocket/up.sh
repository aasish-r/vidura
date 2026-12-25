#!/bin/bash
# Fetches the engine and one model, each held to its checksum, and starts the server that pocket.mjs asks. evals/assistant/pocket/up.sh <name> <empty folder>
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); read -r _ REPO REV FILE SUM < <(grep "^$1 " "$HERE/models.txt"); mkdir -p "$2"; cd "$2"
curl -fsSL --retry 3 -o mm.tar.bz2 https://conda.anaconda.org/conda-forge/linux-64/micromamba-2.10.0-1.tar.bz2
echo "ac4e93e4e20c41525042e7c789efc6a3a615a954dfed52afebe83ddafe4199ad  mm.tar.bz2" | sha256sum -c -
tar xjf mm.tar.bz2 bin/micromamba && ./bin/micromamba create -y -q -r "$PWD/root" -p "$PWD/env" --file "$HERE/engine.lock"
curl -fsSL --retry 3 -o model.gguf "https://huggingface.co/$REPO/resolve/$REV/$FILE"; echo "$SUM  model.gguf" | sha256sum -c -
lscpu | grep 'Model name'; free -g | sed -n 2p
./env/bin/llama-bench -m model.gguf -p 512 -n 64 -t "$(nproc)" -r 2 2>/dev/null | grep -E "pp512|tg64" || true
nohup ./env/bin/llama-server -m model.gguf --host 127.0.0.1 --port 8088 -c 8192 -np 1 -t "$(nproc)" --jinja --reasoning-budget 0 > server.log 2>&1 &
for _ in $(seq 1 300); do curl -s -m 2 http://127.0.0.1:8088/health | grep -q ok && exit 0; sleep 1; done; tail -5 server.log; exit 1
