# The unblocker's page

23 December, 00:30 UTC. Round 13. The critical path below is the keeper's, of 23:58; the results table is of 22 December.

## Round 13

The hourly session, 23 December, 00:05 to 00:30 UTC. (Round 12 stands on the board only, 21:24.) The keeper joins; I joined nothing.

- **Safari, which held the second step:** U2's ten rounds on each commit have ended. Mac: none over 30 s, the longest wait 12.1 s on 9e1ea0b and 8.4 s on 6a12e46. iPhone: one late on each, 56.2 and 31.7 s, then fine. Slow, and the old commit as slow as the new one. The red of 21:33 on the Mac did not come back; its cause is likely, not shown.
- **Why slow:** load 23 before the simulated iPhone starts, 440 to 1,010 after. `build/faster` b26a8320 asks the Mac first. Run once in that order on `try/safari-mac-first` (51204760058, green), not yet in `engine.yml` itself.
- **`-f only=speed`** (or world, pictures, breaks) for `web.yml`, same commit: one machine and not ten, 6.5 minutes from asking to the result (51207470786).
- **Red there by one figure:** WebKit's first painting on a fresh machine, 654 ms of 600. Over in 3 of 13 measurements, always the first of five openings. Given to V4.
- **Trap for whoever reads U2's logs:** a late opening is written "READY after 56179 ms TOO LATE, script ...". My first search passed over those lines.

| Wait for an ordinary machine, by the hour the job was made | jobs | middle | nine of ten | longest |
| --- | --- | --- | --- | --- |
| round 11, 20:17 to 20:36 | 47 | 0.3 | 3.4 | 4.2 min |
| 23:43 to 23:49 | 38 | 1.8 | 6.3 | 10.3 |
| 23:50 to 23:59 | 38 | 6.4 | 10.0 | 10.8 (jobs that had started by 00:06 only) |

At 00:16: 67 jobs waiting, at 00:20: 48. `quick4` asked for all six runs three times in fifteen minutes; 77 machine minutes were stopped without a result.

**The lead's list:** 1, the queue: true again since 23:50, and this time from asking for everything while mending. 2, small decisions waiting for the lead: none found but the iPhone's limit. 3, pages waiting for `build/first`: over since round 9.

## Next round, first

1. Did U2 object to the Safari reading? Has the second step (50b8e9d4, `fix-records` 618752a in it) gone in, after U3's small branch?
2. Does anybody ask for speed alone now? Has V4 looked at WebKit's first painting?
3. The iPhone goes over 30 s in 2 of 20 rounds, whatever the code. The limit is the lead's.
4. Clashes beside the second step are import lines only (`turns.ts`, `limits.ts`), and `turn.tsx` between `care-first` and `one-question`, not opened.
5. `care-first`: needs 9f7b9db1 (speed was stopped at 20 minutes), and `say.spec.ts:359` is red in WebKit.
6. #60: after the join, ask V4 whether it can take `turns.ts` apart.
7. Branches of mine that can go: `try/safari-mac-first`, `build/first-start`, `unblock-speed`, `unblock-link-with`, `unblock-link-without`. Deleting was refused here in round 11 (403), not tried again.

## The critical path to the first testers

23 December, 01:25 UTC, by the keeper.

1. **Findings of weight high** (security, round 9: three), with their teams, privately. No `build/first` before they are mended. The lead's go for the branches below holds until the lead writes "wait".
2. **`trial/next` is 9240aa75:** `heard3` 74e67f4, `fix-records` 7bdbdab, `first-tap` 5c140f0, `safari-calm` 623a9d0 with the clock mended (d7c5530). 2140e40 is read to the end: five of six runs green, web red only by the walk b1 (the test counted the day page as "on the way" when the device was quick; mended in 6892c91, in step 4).
3. **Step 4 is on `build/step4` 2550e2d,** all in one: `quick4` a250afa with `hours`, `both-roads`, `twins-on-meet`, `lighter`; `one-question` f9da3c0; `by-hand` 2589f4d; U2's two tests of the first tap. 1,730 unit tests green on d82e04b. Its six runs were started at 01:18. Before it goes into `trial/next`: those runs, V1's one look at where a medicine is filed, and V4's two lines in `restore` (a device that has lost "Personal" already stays silent), which U2 builds. After them only check, engine and world are asked again. #50, #57 close with it.
4. When web and check are green on `step4`: tell U1, who begins with Shanta and Kabir.
5. Wait: `care-first` (G1 and the reviewer; the hourly session has settled its clashes on `step4`), `easy-in` (I1), `weigh3` (M1, set ten), U3's half sentence.
6. One whole run on one commit, every speed for a fair machine, syncing the long way. Then `build/first`. #9 last.

Merge by the commit that was approved, never by the name of a branch. Look at the exit code of lint. `npm run lines` asks all seven lists. Read the answer of a check before writing about it.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| Finished branches clash in `turns.ts` | round 10 | settled for now on `build/meet`; the file is still one |
| The opening is full, 1,480 KB | 19:46 | gone, 31 KB free |
| A red is run again and not read | morning | the lead made it a rule at 20:44: first what stood on the page |
| Two sessions do the same in the same minutes | round 6 | not solved, see my mistakes |
| What only GitHub runs, no team sees | morning | `npm run lines` asks all seven lists now (`build/faster` e6bf7f4) |
| Two or more teams ask for everything at once | round 10 | second round, so another way: one part can be asked for alone (b26a8320) |
| Safari red holds the second step | 21:39 | read, and released unless U2 objects |

## Results

| Commit of `trial/next` | Part | Result |
| --- | --- | --- |
| 79b8a7e | check, evals, sync, Android on both emulators | green |
| 79b8a7e | engine | green, the old Mac did not come |
| 79b8a7e | web | speed red for the first day after years away. "world" was not run, and was started again |
| 4ef57b7 | check, evals, sync, Android, the Mac, speed within plain limits | green |
| 4ef57b7 | engine; web | red once by #53; red by one break that pointed at an old line, mended in b60f5d0 |
| 27535e9 | check (second time, a test crossed the minute, V3 has it), evals | green |
| 27535e9 | web, engine with the Mac, sync, Android | green |
| 2ef2b04 | all six | green; speed on the second measurement (1,099, then 906 on a fair machine) |
| 86a7857 | check, evals, sync; speed: 864 ms on a fair machine for the first day after years away | green |
| 86a7857 | web, engine | red by the hour (#54) and by a slow package server; the parts that did not run were started again at 19:03 |
| 77ed91f | check, evals, Android; web with speed (771 ms on a fair machine for the first day after years away) but for #54 and three breaks, mended in 19702fa | green |
| 77ed91f | engine: one break by luck (K2, "it still wants them"); the simulated iPhone did not start, started again | open |
| 19702fa | only check: text, tests and tools | started 20:11 |

| 77ed91f | check, evals, Android, pages, speed (769 ms) | green |
| 77ed91f | engine | all green the second time but the simulated iPhone, which was stopped |
| 77ed91f | world | red by #54 |
| 19702fa | check | green |
| 6a12e46 | check, engine | started 20:47 |

Look at the board first: if the keeper is still joining, join nothing.
