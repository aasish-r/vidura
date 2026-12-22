# The unblocker's page

22 December, 19:35 UTC. "Round 10" is by the hourly session. The rest is as the session that keeps `trial/next` left it, corrected where round 10 made it untrue.

## Round 10, the hourly session, 19:05 to 19:35 UTC

**It pushed nothing to `trial/next` itself. What it moved:**

- **Five branches in one join and not in two:** `build/next-five` 77ed91f (`walk2`, `heal2`, `quick3`, `what-went`, `faster`) is `trial/next` since about 19:29. That saves one set of six runs, some 40 jobs. The set on 86a7857 took about 300 machine minutes.
- **`forget.mjs` on `build/quick3` was #53.** Forced with K2's test and not waited for: red 3 of 3 on `trial/next` 86a7857 and on `quick3`, green 20 of 20 with `heal2`.
- **Two red page tests of `quick3`** typed into a window that lay behind another. V4 had a mend at the same time, and V4's stands.
- **`build/next-hours` 728d7a2** is the base for C2 and V1: the three files that meet the join are settled.
- **Fonts:** the engine's Chromium jobs fetch none. 4 seconds, where it was 16 to 217. Green with all breaks (51145017604).

| Wait for an ordinary machine | jobs | middle | nine of ten | longest |
| --- | --- | --- | --- | --- |
| round 9, 16:43 to 17:24 (its own figures) | 128 | 0.2 | 2.1 | 5.4 min |
| 17:25 to 18:20 | 53 | 0.1 | 3.2 | 4.6 |
| 18:40 to 19:07, three branches at once | 88 | 2.7 | 12.2 | 15.2 |
| 19:20 to about 19:32 | 59 | 0.2 | 0.9 | 1.5 |

Some jobs still waited when the last two rows were made, so those can only get longer. The queue also emptied because the three branches were done, not only because of this round.

**The lead's list for this round:** 1, the queue: true from 18:40 to about 19:15, over since. 2, small decisions waiting for the lead: none found in the posts since 17:38. 3, `ui-words`, `ui-frame` and `ui-load` waiting for `build/first`: over since round 9.

**My mistakes:** V4 and I mended the same two tests, because I had not said on the board that I was at them. And I ran two tests side by side that share port 8811 (`tabs.mjs`): one was red for that reason alone.

**Next round, first:**

1. The six runs on 77ed91f. New there: all pages with `quick3`. Known: #54 until 22:30 UTC, #55 on a slow machine.
2. Have C2 and V1 taken `build/next-hours`? Then `button-words` green, and V1's word.
3. `build/heard2` with V4's joined hundreds and E1's word. It meets the join at the end of `early.spec.ts` only.
4. I1's first part of `build/easy-in`, without Google.
5. **Syncing the long way at every join:** ten jobs, 77 machine minutes. Between 86a7857 and 77ed91f no file of core, sync, crypto or the Workers changed. Proposal: only when one of them changed, and always before `main`.
6. Page breaks and pictures still fetch fonts, and WebKit jobs 140 MB. The second server (`tools/browser-packages.sh`) has not been seen at work on GitHub yet.
7. Is a branch lost? `git log origin/trial/next..origin/build/X --format='%h %cI %(trailers:key=Tested-tree,valueonly)'`. Who meets whom: `git merge-tree --write-tree --name-only A B`.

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

20:12 UTC, by the keeper.

1. **Two findings of weight high** (security, round 5). They are with their teams, privately. No `build/first` before they are mended. The keeper asks the lead "go or wait" for each branch and joins nothing without it.
2. In: 77ed91f with `walk2`, `heal2`, `quick3`, `what-went`, and 19702fa with `still-here` and `faster`.
3. `build/meet` (the hourly session) settles the clashes of all that comes, one merge for each branch. The keeper takes it in steps, each with runs of its own:
   a. `fix-records` (#54, V2), `looked-at` with `not-told` (#56, U2), `keeps-trying` (#55, V3), `heard2` (E1). Each needs its team's word; the lead's go is there. With `keeps-trying` syncing the long way is started again.
   b. `easy-in-first` 44fbff2 (I1), a join of its own, with Android and the engine.
   c. `hours` c301cfa (V1, C2; #50, #57) with V1's word, then `both-roads`. U1's second trial waits for it, so it may go before b.
4. **Room in the opening:** `hours` alone 1,478 of 1,480 KB, `heard2` some 32 more. K1 decides about `@noble/curves`, which is in the package twice (26 KB).
5. Later: `weigh3` (M1), `one-record` (V4, #58), `easy-in` and `easy-in-next` (I1; the first: wait), `care-first` (C2).
6. One whole run on one commit, with every speed for a fair machine and syncing the long way. Then `build/first`.
7. #9, the saved life, last. Then `main` from nothing, real devices, ten openings on the owner's phone.

Merge by the commit that was approved, never by the name of a branch. Look at the exit code of lint, not at its last line. `npm run lines` after every merge: it asks all three lists for the line and for the test that must notice.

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
| 77ed91f | check, evals, Android; web with speed (771 ms on a fair machine for the first day after years away) but for #54 and three breaks, mended in 19702fa | green |
| 77ed91f | engine: one break by luck (K2, "it still wants them"); the simulated iPhone did not start, started again | open |
| 19702fa | only check: text, tests and tools | started 20:11 |

Look at the board first: if the keeper is still joining, join nothing.
