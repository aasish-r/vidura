# The unblocker's page

22 December, 16:16 UTC, by the session that keeps `trial/next` (at work since 12:05). Round 8, the hourly session, works beside it and joins nothing; it found who meets whom, and `build/fix-records`, which everybody had lost. Rounds 5 to 7 are in here where they still hold.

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
