# The unblocker's page

23 December, 01:32 UTC. Round 14. The critical path below is the keeper's, of 01:25. The results table is of 22 December.

## Round 14

The hourly session, 23 December, 01:05 to 01:32 UTC. The keeper joins; I joined nothing.

- **`build/step4` d82e04b:** the whole `world` run here, 51 passed, 1 skipped, none red, while the keeper ran the unit tests. b1 is green.
- **`care-first` 6d7a93f meets step 4:** `build/care-on-step4` 4bedf2ff. 1,739 unit tests, 11 walks, 256 page tests and 14 planted faults green. Android, Apple, speed, the other pages and the Workers' tests have not run. It waits for G1 and the reviewer.
- **`say.spec.ts:359`** mended, `build/faster` c3bd0b13. With the spoken line made to come at once, it was the only loose one: 375 others green (Chromium, phone and laptop, no pictures).

| Wait for an ordinary machine, by the time the job was made | jobs | middle | longest |
| --- | --- | --- | --- |
| round 13, 23:50 to 23:59 | 38 | 6.4 min | 10.8 (jobs that had started by 00:06 only) |
| 00:30 to 00:39 | 37 | 10.8 | 20.1 |
| 00:40 to 00:49 | 25 | 4.9 | 8.8 |
| 00:50 to 00:59 | 11 | 2.2 | 3.7 |
| 01:00 to 01:06 | 4 | 0.1 | 0.4 |
| 01:18 to 01:26 | 42 | 0.8 | 6.1 (jobs that had started by 01:26 only; 22 still waited) |

**The lead's list:** 1, the queue: comes and goes with whole runs asked for at once, and was empty at 01:06. 2, small decisions waiting for the lead: none found this round. 3, pages waiting for `build/first`: over since round 9.

**How to post from here:** `gh issue comment` is refused (GraphQL). `gh api repos/aasish-r/vidura/issues/1/comments -F body=@file` works.

## Next round, first

1. Has V4 said yes to `renumber`, and is step 4 in `trial/next`? Has V1 given the one look?
2. Have G1 and the reviewer read `care-first`? If not, find out what they wait for.
3. Without a connection "Paid 20 for tea" gets no answer that can be heard (`rehearse.mjs` line 43): U1 looks whether it is the page. It stands before Kabir's day.
4. U3's half sentence: sixty rounds on the emulator, a second cause is not known.
5. `weigh3` meets step 4 in `limits.ts`; `easy-in` in seven files, and grows with every step.
6. #60: after the join, ask V4 whether it can take `turns.ts` apart.
7. Branches of mine that can go: `try/safari-mac-first`, `build/first-start`, `unblock-speed`, `unblock-link-with`, `unblock-link-without`.

## The critical path to the first testers

23 December, 02:17 UTC, by the keeper.

1. **Findings of weight high** (security, round 9: three), with their teams, privately. No `build/first` before they are mended. The lead's go for the branches below holds until the lead writes "wait".
2. **`trial/next` is a78d720.** It becomes `build/step5` f4b7ece (`leans` with V4's 964bc460, U1's stage) as soon as Android 51222764873 is green, by the lead's word of 02:12. Web with speed and check are green. Engine: 1 of 703 planted faults missed, mended in `build/faster` b0566c7. Long syncing: one part of ten red, older than the step, V3 has it.
3. **Step 6** is merged on the keeper's machine as 4e4e860, not pushed: `done-today-read` 16f1eb8, `ui-load` cf9d208, `weigh3` 4efae7f (by that commit, `paid.txt` left out). All evaluation runs green, unit tests running. Missing: U2's button that names the hour with #64, read by V1; `build/faster` b0566c7 once its Android run is green. #65 (I1), #66 (E1), #69 (V1, `build/taken`) if they are ready.
4. **Nobody is invited without `done-today`.** The other six testers wait for #64, #65, #66 and #69.
5. **Size:** 1,469 KB of 1,480 with step 6. K1 is asked to make one copy of `@noble` out of two (33 KB). Until then `step6` alone may pass the limit by up to 20 KB (the lead, 02:12).
6. Wait: `care-first` (on `build/care-on-step4` 4bedf2ff; C2 says when), `easy-in` (I1), `weigh3` after 4efae7f (set ten is being read).
7. One whole run on one commit, every speed for a fair machine, syncing the long way. Then `build/first`. #9 last.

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
| Safari red holds the second step | 21:39 | gone: the second step is in, and `safari-calm` with it |
| `care-first` waits for two readers | 20:58 | the clash is settled, the reading is not done |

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
