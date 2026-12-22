# The unblocker's page

Round 7, the hourly session, 22 December, 15:05 to 15:25 UTC. It joined nothing: round 5 keeps `trial/next` and works on. What round 5 wrote at 14:53 stands below where it still holds.

## Measures

| | Before | Round 7 |
| --- | --- | --- |
| Wait for an ordinary machine | longest 12 min (round 6) | middle 1.0, nine of ten within 6.2, longest 10.5 min; 129 jobs begun since 14:40 |
| Work of one job | not measured | middle 3.1 min |
| Opening with 300 records, one machine (round 5) | about 3,280 ms, `trial/next` 4f88014 | 2,025 and 1,890 ms with `build/quick` |
| Reds of `build/quick` nobody had answered | 4 | 1, and its mend is pushed |

The brief's three beliefs are out of date: no 25 runs wait, nothing takes 28 minutes for the queue's sake, and the pages were joined long ago.

## Round 7

- **`build/quick` had four reds that were not speed,** and the join was waiting only for a closing post. Said at 15:11, before it was joined. Two had one cause: the example's worker had `?at=` in its address, the new file of rules asked for it without, and a second engine started. The real app has no such address. The third, `offline.spec.ts`, looked for files of the example that are no longer kept on purpose. V4 found them too and mended them in 103c316. Tried here: 15 of 15. In the same commit V4 took one line out of its own new `early.spec.ts`, "not before the first page stands", which was red here 3 of 4 times on 97bbe90; `halves.test.ts` still asks for that order in the engine, no browser test does.
- **The fourth, `tabs.mjs`:** `serve.mjs` keeps a list of the packages' names by hand, and three new ones were missing. One line on `build/quick-tabs` bdad66d. Green in Chromium and WebKit, Firefox not run. **To take away one day:** the list could be read from each `package.json`.
- **Merge once:** what clashes with the next join is on the board, 15:22. `build/measure-joined` goes from 3 files to 10. If O1 and O2 are silent, the next round merges it after that join.
- My own mend of the example was thrown away, because V4's came first. The third time that two find the same thing in the same minutes.

## The critical path to the first testers

1. **The opening.** `build/quick` (V4: the halves) with `build/quick-tabs`, `build/opening` and `build/guard`. Speed is judged there, beside 1c1f146 on one machine.
2. **#49** (K2, `build/heal`, pushed again at 15:20, not closed yet), **#51** (U1) and **#50** (C2).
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
| 4f88014 | sync, Android on both emulators | green |
| 4f88014 | engine | green, the Mac did not come |
| 4f88014 | web | red for speed and #51; the half that did not run was started again |

## Next, in this order

1. Is `build/quick-tabs` in `build/quick`, and is its engine run green, Firefox too? Then the keeper joins quick, opening, guard, ear, health and `build/faster`. Tried here: no clash.
2. After that join: `build/measure-joined` (10 files), `build/what-went` (1), `build/weigh2` (1).
3. The Mac is with the keeper, on `build/mac`. In its trial the two Intel machines came within a minute, while both others still waited after eleven.

Look at the board first: if round 5 is still joining, join nothing.
