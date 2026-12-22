# The unblocker's page

22 December, 16:16 UTC, by the session that keeps `trial/next` (at work since 12:05). Round 8, the hourly session, works beside it and joins nothing; it found who meets whom, and `build/fix-records`, which everybody had lost. Rounds 5 to 7 are in here where they still hold.

## Round 8, the hourly session, 16:05 to 16:52 UTC (newer than what stands below)

**It joined nothing. What it moved:**

- **`build/fix-records` (#45)** was finished at 15:22 and on nobody's list. On `build/records-joined` def5872 now, both clashes settled. World, engine and servers green; six reds in `check` came from `build/quick2` 8bd292f and are gone with 5e3240f. Not run on that last tree: the whole set.
- **The guard on the opening:** each waiting branch was green alone, together they would have been some 50 KB over 1,900. The lead's answer came in two minutes: 1,480 KB for what every opening fetches after the first day (1,350 now), 520 for the PDF reader. The keeper builds it, with a test that the PDF reader is fetched only for a PDF.
- **A planted fault that was noticed only by luck** (a key used again, 21 of 47 missed) made engine runs red for nothing. `build/faster` b8d79e24, one word, 77 of 77.
- **`build/voice-guard` is red alone and green with `build/guardrails2`:** joined in one step. `build/weigh2` waits behind them no more.
- **V1's ring was ready and C2 did not know.** Said.
- **A peak at 16:10,** some 60 jobs in two minutes with `trial/next` behind two teams. The lead stopped four runs. If it comes a third time: another way, not another reminder. The workflows could refuse a team's full run while one of `trial/next` waits.
- Closed: #11, #18, #25.

| Wait for an ordinary machine | middle | nine of ten | longest |
| --- | --- | --- | --- |
| round 7 | 1.0 | 6.2 | 10.5 min |
| 15:20 to 16:12, 170 jobs | 1.8 | 9.6 | 18.8 min |
| at 16:45, the newest 40 runs, 211 jobs | 1.4 | 4.8 | 10.5 min |

**My mistakes:** the first table of who merges whom was against the lead's order, and the second said for two minutes that `first-no` holds all of `hours`. Look with `git log A..B` before writing "is in it".

**Next round, first:**

1. Has O1 merged `trial/next` into `build/measure-joined`? 7 files, no post since 15:46. If nobody is there, do it.
2. After the next joins, how much of the 1,480 is left? hours, heard2, weigh2, first-no and measure-joined bring about 100 KB, with 130 of room.
3. `went.test.ts` is red under load, 2 of 30 (W1). #53 (K2): 49 of 49 green here. `pictures`, WebKit, `LinkCode`, "Load failed": once on 8bd292f, 30 of 30 green here, not explained; a second time it needs an owner.
4. Is a branch lost? For each `build/X` with commits of its own: `git log origin/trial/next..origin/build/X --format='%h %cI %(trailers:key=Tested-tree,valueonly)'`, beside the keeper's list. Who meets whom, without touching a file: `git merge-tree --write-tree --name-only origin/build/X origin/build/Y`.

## Measures

| | In the morning, or before | Now |
| --- | --- | --- |
| Opening to the first day, 300 records, one machine, middle | 2,329 and 1,965 ms (1c1f146); 3,280 at its worst (4f88014) | 2,025 and 1,890 ms |
| The same on GitHub, 50,000 records, for a fair machine | not known, the yardstick was our own | about 916 of 1,000 ms (79b8a7e); 631 to 708 measured on `build/quick2` |
| The engine before the first day · its start beside a fixed program | 699 KB · 0.21; 1,152 · 0.82 at its worst | 633 KB · 0.17, held at 700 · 0.30 by `check` |
| Check on GitHub, longest job | 215 s | 83 s, before the opening was looked at in it |
| A Mac comes | 8 of 20, after 5 to 10 min | 7 of 7, mostly within two minutes |
| Wait for an ordinary machine (round 7) | longest 12 min | middle 1.0, nine of ten within 6.2 |

## The critical path to the first testers

1. **The finding of weight high** of the third security round, on `trial/next`. It is with a team, privately. No `build/first` before it is mended.
2. `build/quick2` with `build/records-joined` (V4; #45): the last red speed figure. Check was red on 8bd292f.
3. `build/heal` (K2): #49.
4. `build/voice-guard`, then `build/weigh2` (G1, M1). `build/hours` with `build/first-no` (V1, C2; #50), once the open question rings at both hours.
5. `build/what-went` (W1), `build/measure-joined` (O1), `build/walk` (U2), `build/heard2` (E1), `build/online2` (V3).
6. One whole run on one commit, green with the plain limits of speed on a fair machine. Then `build/first`.
7. #9, the saved life, last. Then `main` from nothing, real devices, ten openings on the owner's phone.

This is the lead's order of 16:10. Each joins when its closing post is on the board.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| A rule hid a fault: "slow machine" was measured by our own opening | morning | gone. The yardstick has nothing of ours in it, a limit grows with it by a quarter at most, and `check` holds weight and start |
| The Mac did not come | round 2 | gone: `macos-26-intel`, in `engine.yml`. What to do when GitHub ends it stands in `docs/testing.md` |
| Fetching a browser's packages hung for twelve minutes | 14:45 | a limit for each try, three tries, and then "not run". Three minutes were too few for a slow server, it is five since 1e3c5cf. **Still 140 MB each time:** they could come from a cache that `caches.yml` fills |
| What only GitHub runs, no team sees | morning | the evaluation sets are in `npm run tested`. A green check says nothing about pages and engine: four reds of `build/quick` were seen only there |
| A test that plants a fault and meets nothing | 15:29 | `you.spec.ts` was the only one. Mended |
| A finished branch drops out of the list | 15:22 | `build/fix-records`. Nobody had said that it was ready. The lead's check compares every `Tested-tree` with the list now |
| Two sessions do the same in the same minutes | round 6 | better: whoever begins says "I take this" first. O1 and the hourly session did |

## Results

| Commit of `trial/next` | Part | Result |
| --- | --- | --- |
| 79b8a7e | check, evals, sync, Android on both emulators | green |
| 79b8a7e | engine | green, the old Mac did not come |
| 79b8a7e | web | speed red for the first day after years away. "world" was not run, and was started again |
| 4ef57b7 | check, web, engine with the new Mac, sync, Android, evals | started at 16:13 |

## Next, in this order

1. Read the six runs on 4ef57b7. Known: that speed figure, and #49 in sync (`lacks` stays true in "whatever box is spoiled"). Everything else is new.
2. Join in the order above. `build/mac` was a trial and is not joined.
3. The 140 MB, if the slow server comes back.

Look at the board first: if this session is still joining, join nothing.
