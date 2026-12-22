# The unblocker's page

Round 5, 22 December, from 12:05 UTC, by the session that keeps `trial/next`. Written at 14:53. Round 6, the hourly session, ran beside it from 14:05 to 14:42 and joined nothing; what it found is in here, and its own page is 9014c44. All sessions stood still from 12:35 to 13:41.

## Measures

| | Round 3 | Round 5 |
| --- | --- | --- |
| Check on GitHub, longest job | 215 s | 83 s, the same tests on four machines |
| Finished branches outside `trial/next` | 3 | 1: `build/ear`, which goes in with the speed |
| Opening to the first day, one machine, middle of five | 2,147 and 2,363 ms (856237b, in the morning) | 3,381 and 3,212 (a161e62). **Slower by about half** |
| The engine before the first day | 699 KB | 1,152 KB |
| Opening with 300 records on a second machine (round 6) | 1,173 and 1,214 ms (1c1f146) | 1,699 and 1,681 ms (622992b) |
| Longest wait for an ordinary machine (round 6) | not measured | 12 min, 14:04 to 14:16 |
| Wait for a Mac (round 6) | 5 to 10 min | 0 to 12 min when one came |

The brief says that some 25 runs wait, that a browser run takes 28 minutes, and that the pages wait for `build/first`. None of the three is so any more.

## The critical path to the first testers

1. **The opening.** `build/quick` (V4: the halves) with `build/opening` and `build/guard`. Speed is judged there, beside 1c1f146 on one machine.
2. **#49** (K2, `build/heal`): after certain damage devices wait for each other for ever.
3. **#45** (V2), and round seven of the unseen set (G1, `build/voice-round7`).
4. `build/what-went` (W1) and `build/measure-joined` (O1, O2 look at four places).
5. One whole run on one commit, with the Mac and Android, and `trial/next` becomes `build/first`.
6. #9, the saved life: last of all, by the lead's word. Then `main` from nothing, and real devices.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| Branches waited in line | round 1 | three joins this round, sixteen branches: b85dfd0 to 71a45f3, 39b6e78, 4f88014 |
| `build/measure` clashed in 25 files | round 3 | merged for O1 and O2, on `build/measure-joined`, now behind `trial/next` again |
| **A rule hid a fault:** "slow machine" was measured by our own opening, so a slower opening excused itself | this morning | found, cause proven, new yardstick on `build/guard` |
| "Evaluation sets" red and nobody knew | since 42ea6b7 or earlier | mended. What only GitHub runs, no team sees: `npm run tested` asks for it now |
| The Mac does not come | round 2 | a team's branch waits for it only when it needs one. It came for a161e62 and not for 39b6e78 |
| The emulator goes away before the first test | once | starts a second time by itself. Not needed since, so not proven |
| Two sessions find and mend the same thing in the same minute | round 6, twice | **not solved.** #49 and the opening: three posts crossed each time. Say "I take this" before the work and not after |
| After weigh, `build/measure-joined`, `build/what-went` and `build/walk` clash with `trial/next` | round 6 | weigh is in. Their teams were asked at 14:45 to merge now |

## Results

| Commit of `trial/next` | Part | Result |
| --- | --- | --- |
| 39b6e78 | evals, sync, Android on both emulators | green |
| 39b6e78 | engine | green, the Mac did not come |
| 39b6e78 | web | red for speed alone |
| 4f88014 | check, evals | green |
| 4f88014 | web, engine, sync, Android | in the queue at 14:51 |

## Next, in this order

1. Did the Mac come for 4f88014 (51086210365)? If not, start that one job again: `trial/next` needs it before it becomes `build/first`. Read the four runs on 4f88014. Speed is the one known red. In sync only #49 is known: `lacks` stays true in "whatever box is spoiled". Everything else is new.
2. Join `build/quick` with `build/opening` and `build/guard`, then `build/ear` 0bb976ce.
3. Then `build/heal`, `build/what-went`, `build/measure-joined`, as their teams say ready.

Look at the board first: if this session is still joining, join nothing.
