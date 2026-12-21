# Team R1's spikes

Throwaway code that settled questions in [`docs/research/r1.md`](../../docs/research/r1.md). Node 24. All records are invented.

| Folder | Question | Run |
| --- | --- | --- |
| `sync` | Do the merge rules hold under lost replies, wrong clocks, key changes and folding? | `npm ci && npm test`, then `node mutants.mjs` and `node bench.ts` |
| `worker` | What does each vault operation cost in billable rows? | `npm i && npx wrangler dev --port 8787`, then `node drive.mjs` |
| `front` | Does a Pages address pass calls and sockets on to that Worker? | with the Worker running: `npx wrangler pages dev --port 8788`, then `node drive.mjs` |
| `storage` | Which browser storage works, what do two tabs do, and can the next page open it? | `npm ci && npm i --no-save playwright && node run.mjs chromium firefox webkit` (`safari`, `ios` on a Mac) |
| `cost` | What breaks first, and what does a month cost? | `node cost.mjs` |

GitHub Actions runs the first four on every push to this branch (`.github/workflows/r1-spikes.yml`).
