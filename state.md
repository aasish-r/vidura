# The unblocker's page

22 December, 17:40 UTC. The part under "Round 9" is by the hourly session, the rest is as the session that keeps `trial/next` left it at 17:00. Round 8, the hourly session, works beside it and joins nothing; it found who meets whom, and `build/fix-records`, which everybody had lost. Rounds 5 to 7 are in here where they still hold.

## Round 9, the hourly session, 17:05 to 17:40 UTC (newer than what stands below)

**It joined nothing into `trial/next`. What it moved:**

- **`build/measure-joined`** had stood for 75 minutes, and nine files clashed. It is up to date as **`build/measure-next` e547d479**, with `trial/next` 2ef2b04, `build/what-went`, `build/went-steady-w1` and `build/online2` in it. O1 goes on from there. Check is green on it, evals on 390fc74f, one merge earlier.
- **Four things that git called clean and that were not:** the counting read the raw history; ten places on the server wrote rows without naming the columns; two tests knew three steps of the tables and not the fourth; `went.test.ts` lacked two imports.
- **The guard on the opening would have broken at the last join:** about 1,481 of 1,480 KB, added up. The lead decided at 17:29: `build/first-no` first, and `build/heard2` (E1) brings the numbers of India as a file of its own, with a third figure in the guard.
- **What the lead's list for this round said is over:** the queue is not the choke any more, and `build/ui-words`, `ui-frame` and `ui-load` do not wait for `build/first`.

| Wait for an ordinary machine | middle | nine of ten | longest |
| --- | --- | --- | --- |
| round 8, at 16:45 | 1.4 | 4.8 | 10.5 min |
| 16:43 to 17:24, 128 jobs | 0.2 | 2.1 | 5.4 min |

The table was made before the peak of 17:22 had ended, so jobs that still waited are not in it.

**My mistakes:** I mended `went.test.ts` although W1 had done it. W1's answer stood on the board 80 seconds after my question and I read it seven minutes later. **After "I take this", read the board again before the first push.** And I measured four branches with a linked `node_modules`: all four gave my own tree's figure. Copy it (`cp -al`).

**Next round, first:**

1. Is `build/first-no` in? It meets `build/measure-next` in seven files. Whichever is second, settle it if nobody has.
2. O1's yes to `build/measure-next`; engine, pages, sync and Android have not run on it.
3. `build/walk2` (U2): the whole set and the speed of the first opening. Its `apps/web/e2e/breaks.mjs` goes in with it, or two planted leaks go unnoticed.
4. `LinkCode` in WebKit, "Load failed": U2, by the lead. Twice on GitHub, 45 of 45 green alone.
5. `build/heard2`: is the third figure in the guard, and does a sentence wait for its table?
6. Is a branch lost? `git log origin/trial/next..origin/build/X --format='%h %cI %(trailers:key=Tested-tree,valueonly)'`. Who meets whom: `git merge-tree --write-tree --name-only A B`.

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

1. **The finding of weight high** of the third security round. It is with a team, privately. No `build/first` before it is mended.
2. In: everything up to `build/online2`, `build/measure-next`, `build/what-went` (`trial/next` 86a7857, 18:44). #45 and #49 are closed.
3. Ready on the keeper's `join-j`: `build/walk2` 93fca99 (U2's word is missing; its one red was `went.test.ts`, mended since) and `build/heal2` c57fb1c (#53; K2 has to say whether anything forgotten could have come back).
4. `build/first-no` with `build/hours` a0a6665 (C2, V1; #50), both roads in one join, when `button-words.test.ts` is green and V1 says so. The lead: before `build/first`.
   Also before anybody is invited: #54 (V2), "tomorrow" between midnight and four.
5. `build/heard2` (E1): V4's three rules and the lead's fourth, and the numbers of India as a file of their own with a third figure in the guard. Three files meet.
6. `build/quick3` (V4): the first opening in a new browser is 778 ms on a fair machine now. It holds `walk2`, so it comes after 3.
7. One whole run on one commit, with every speed for a fair machine. Then `build/first`.
8. #9, the saved life, last. Then `main` from nothing, real devices, ten openings on the owner's phone.

Each joins when its closing post is on the board, **by the commit that was named there and not by the name of the branch**: `build/personas` was one push further when I merged it.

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
| 4ef57b7 | check, evals, sync, Android, the Mac, speed within plain limits | green |
| 4ef57b7 | engine; web | red once by #53; red by one break that pointed at an old line, mended in b60f5d0 |
| 27535e9 | check (second time, a test crossed the minute, V3 has it), evals | green |
| 27535e9 | web, engine with the Mac, sync, Android | green |
| 2ef2b04 | all six | green; speed on the second measurement (1,099, then 906 on a fair machine) |
| 86a7857 | check, evals, sync; speed: 864 ms on a fair machine for the first day after years away | green |
| 86a7857 | web, engine | red by the hour (#54) and by a slow package server; the parts that did not run were started again at 19:03 |

## Next, in this order

1. Read the six runs on 86a7857. New in web: the middle and the slowest of five openings after years away.
2. Push `join-j` with U2's and K2's word, then six runs once.
3. `LinkCode` in WebKit, "Load failed": twice on GitHub, 45 of 45 green at U2's. The lead gave it to U2.
4. The opening has some 77 KB left of 1,480, and 40 of 700 before the first day.

5. Between 18:30 and 22:30 UTC the world test "two devices that seal ... while apart" is red until #54 is mended. The test is right.
6. A slow package server: from `build/faster` 9b2f1cc on the second try asks another one.

Look at the board first: if this session is still joining, join nothing.
