# The unblocker's page

Round 2, 22 December, 09:05 to 09:35 UTC. Round 1 ended at 09:27 with `build/ui` (856237b).

## Measures

| | Round 1 | Round 2 |
| --- | --- | --- |
| Wait of a job before it starts, middle | 0.4 min, longest 4.8 | 0.3 min, longest 4.4 (67 jobs since 09:05) |
| A browser run from start to its last result | 13 to 14 min on `build/first`, 20 on `trial/ui` | 8 min on `build/faster` (6.8 to the last test, then the contact sheets) |
| Page breaks on GitHub, the same 63 | 10 to 12 min | 5.0 on one machine, 3.6 on two |
| Engine breaks, the same 117, on a team's machine | 5 min 16 s (L1's figure) | 1 min 15 s |
| Android builds refused by Maven Central | several in the hour | none of the 2 builds that read `main`'s cache |
| Files that clash between the pages and `build/k1` | 13 | none, joined in `trial/keys` |

## The critical path to the first testers

1. `build/ui`: everything runs on GitHub now, then the review of the pages.
2. **Keys: `trial/keys` = `build/ui` + K1 + K2 + V3.** No join while a finding of weight high is open.
3. Medicines (V1), then voice with guardrails (V4, G1, W1), then records (V2).
4. Security's build and page (S1), then `build/caches`.
5. #9, #17, #16, which nobody has. #9 waits for records and the server by the lead's rule.
6. Everything on `main` from nothing, and real devices.

1 to 4 go side by side.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| Pages and keys clashed in 13 files | round 2 | settled in `trial/keys` |
| Android is red because Maven Central refuses GitHub's machines | round 1 | the reading of `main`'s cache and a second try are taken out of `build/caches` and stand on `build/faster`. Waits for the lead's join |
| Browser runs: one browser after the other, breaks one by one | round 2 | on `build/faster`, with the same tests and the same breaks. Waits for the lead's join |
| Every two teams clash in the engine's list of breaks | round 1 | `.gitattributes` on `build/faster` keeps both sides' lines. Tried on five pairs of branches. It helps a branch once it has merged `build/first` |
| `voice4` and `fix-records` clash in 6 files, `security` and `trial/keys` in 6 | round 1 | open, first thing next round |

## Results on `trial/keys`

| Part | On | Result |
| --- | --- | --- |
| Check, engine with 149 breaks | dea1fda, here | green |
| Evaluation sets | e2a98b2, here | green |
| Pictures in both browsers, world, speed, 121 page breaks | dea1fda, GitHub | green |
| World breaks, Android on the emulator | dea1fda, GitHub | running when this was written (runs 51021104795 and 51021108830) |
| Syncing the long way | e2a98b2, GitHub | green but for one rule whose test no longer notices. The lead gave it to K2 |

After dea1fda came only the merge of `build/ui`, which changed no file.

## What waits for the lead

1. **Join `build/faster`.** Its browser run is green in all (51020971208). Its Android run (51019648579) is green but for the emulator, which was still running.
2. **`caches.yml` on `build/caches`** has a Gradle step that goes on after a refusal. Copy it to `main` when convenient. The cache is filled, so there is no hurry.
3. **A second address for Gradle: my proposal is no.** Every branch reads what `main` has kept, so Maven Central is asked only when a version changes. A mirror would need a list of checksums that somebody has to keep.

## What this machine may and may not do

- `gh issue comment`, `gh pr` and all of GraphQL: no. `gh api repos/.../issues/1/comments -F body=@file`: yes. Labels, issues, starting runs: yes. Starting a run's failed jobs again: refused with 403 while that run is still going. Caches: no.

## Next round, in this order

1. `build/ui` and `trial/keys`: is all of it green on GitHub? What is red goes to its team.
2. Settle `build/security` with `trial/keys`, and `voice4` with `fix-records`, each in a trial branch, before anybody has to join them.
3. World breaks are now the longest part of the breaks, because the world has one set of ports.
4. Who takes #9, #16 and #17?
