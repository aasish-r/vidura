# The unblocker's page

Round 1, 22 December, 08:05 to 09:28 UTC (stopped by the usage limit from 08:27 to 08:43).

## Measures

| | 08:05 | 08:45 |
| --- | --- | --- |
| Jobs waiting | 63 (the lead's count) | about 27 at 08:23, before the new triggers reached every branch |
| Wait of a job before it starts, middle | 5 to 13 min | 0.4 min, longest 4.8 (20 jobs since 08:25) |
| "Sync, the long way" | 920 of 2,714 runner minutes in 200 runs, 649 of them cancelled | only on `build/first`, `build/ui`, `main` |
| Browser runs of `build/first` that were cut off by the next push | 4 of the last 7 | none: the run is finished, the newest one behind it waits |
| `build/first` | never all green | 2acc238 green in all: pictures, breaks, world, speed, engine, Android, Check |

## The critical path to the first testers

1. `build/ui` (made at 09:27), everything once on GitHub, then the review of the pages.
2. Medicines (V1), then voice with guardrails (V4, G1, W1), then records (V2).
3. Keys: K2, then K1, then the server (V3). No join while a finding of weight high is open.
4. Security's build and page (S1), then the caches on top of it.
5. #9, #17, #16, #25. Then everything on `main` from nothing, and real devices.

1, 2 and 3 go side by side.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| The pages waited for `build/first` | before round 1 | joined in `trial/ui`, eleven clashes settled. Results below |
| The speed job is red by the luck of the machine | before round 1 | 300 records opened in under 850 ms: 6 of 7 green. Slower: 2 of 14. C4 has built "slow machine, not judged", which stays red |
| `npm run tested` was red on breaks | round 1 | Vite's own lock took a server stopped a moment ago for a running one. Mended with `--bypass-lock` joined in `build/first`; the port stays strict |
| Caches of 12.4 GB, downloads refused | round 1 | `build/caches`, on top of `build/security`: 1.1 GB for one set, read by engine and Android on GitHub. No minutes saved. That the size caused the refusals is not proven. On `main` since 09:04 |
| `fix-records` and `fix-medicine` clash in 12 files | round 1 | done: 3 files now, and `voice4` with `fix-medicine` none |
| Teams push too seldom | round 1 | the lead decided: by hand, every half hour |

## Results on `trial/ui`

| Part | On | Result |
| --- | --- | --- |
| Pictures and behaviour, both browsers | db11a27 | 1,165 pass. WebBell in WebKit hung once while opening, 12 of 12 when repeated, cause not found |
| World | 79272a4 | green, 12 of 12 breaks noticed |
| Engine | 79272a4 | green, 117 of 117 noticed |
| Check, evaluation sets | 79272a4 | green |
| Syncing | 261ed3f | green, 5 times 4,000 histories, 91 of 91 rules |
| Web breaks | adc393b | 114 of 115 noticed. The missed one is mended in d02a415 and noticed since, in both browsers |

Not run: Android and speed on the joined pages. No `Tested-tree` line was written, because the parts ran on different commits.

## What the lead has done and decided since

- `build/faster` is joined. `caches.yml` stands on `main` and has filled packages, browsers and Gradle. The lead deletes the old copies. `build/caches` is joined behind `build/security`. `trial/caches` can go.
- **No push after each commit:** the repository is public. By hand, every half hour.
- Refused downloads come from Maven Central and hit the address of GitHub's machine: a second address for Gradle, with checksums, is first in round 2, and `caches.yml` should use `tools/again.sh` for Gradle too.

## What this machine may and may not do

- `gh issue comment`, `gh pr` and all of GraphQL: no. `gh api repos/.../issues/1/comments -F body=@file`: yes. Labels, issues, starting and cancelling runs: yes. Caches: no.
- `git push` of new branches: yes.

## Next round, in this order

0. Round 1 ended at 09:28. `build/ui` is 856237b, made from `trial/ui`; every workflow was started there by hand, because GitHub starts none by path on a new branch.

1. `build/ui`: is it green on GitHub? What is red goes to U1, U2 or U3 by its file.
2. Count the clashes between the branches again (`git merge-tree --write-tree --name-only`), above all with `fix-server`, K1 and K2.
3. Caches: is the file on `main`, and does a job say "Cache restored"? Post minutes and GB.
4. Take L1's runner for breaks (79 s in place of 5 min 16 s) into `npm run tested` once it is joined.
5. The web breaks are the longest part of `npm run tested`: give each share a port of its own.
