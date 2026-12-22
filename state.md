# The unblocker's page

Round 3, 22 December, 10:05 to 11:57 UTC, by the session that keeps `trial/next`. Round 4 ran beside it from 11:05 to 11:35; what it found is in here, and its own page is e61e1be.

## Measures

| | Round 2 | Round 3 |
| --- | --- | --- |
| Wait of a job before it starts, middle | 0.3 min, longest 4.4 | 0.13 min, longest 3.8 (76 jobs since 09:26, Mac jobs left out) |
| Mac jobs | no machine in two runs | 5 to 10 min of waiting in the last two runs that got one |
| Pictures and behaviour, the longest half | about 7 min, grown to 11 by 10:27 | 5 and 8 min, in two halves for each browser |
| Finished branches outside the shared one | 11 | 3: `build/measure`, `build/voice-models`, `build/voice-short` |
| A long page in Hindi letters, read on the device | 1.9 s once security and medicines met | 7 ms |

The brief says that some 25 runs wait and that a browser run takes 28 minutes. That is no longer so. The queue is not a choke, except for Mac machines.

## The critical path to the first testers

The lead's five conditions for `trial/next` to become `build/first` (board, 10:22):

1. Browsers, Android, world and breaks green on one commit. See below.
2. The page reviewer's findings and C2's part: in.
3. V4: wrong sums, a dose said back, the private note, and a new unseen set. **Open, with V4, M1 and the lead.** This is the longest of the five now.
4. K1's answer to a private note. With K1.
5. The security reviewer tries `trial/next`, from 11:46.

And V4's mend of the whole form, which is in since 42ea6b7.

After that: #17, #9, everything on `main` from nothing, and real devices.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| Finished branches waited in line and clashed with each other | round 1 | gone: `trial/next` holds pages, keys, security, caches, medicines, voice, what-went, records, files in R2, forgetting, saving on Android, languages |
| `build/measure` clashed in 20 files at 10:52 | round 3 | with O2, asked on the board |
| Teams build the same thing twice (#37 by U2 and V2) | round 3 | settled. Merging `trial/next` early is what prevents it |
| Lists that every team adds to | round 1 | both sides are kept. **That rule was mine and did harm once:** it mixed code that stood under a list. It is right for lines of a list only. Lint finds it |
| Mac machines come late or not at all | round 2 | an Engine run where only `apple` has no machine passes for a team branch, not for `main` |

## Results

| Commit of `trial/next` | Part | Result |
| --- | --- | --- |
| 8b6c647 | Android (51042807230) | green on both emulators |
| 5f2c406 | check, here | 1,306 tests green |
| 5f2c406 | pictures, world and its breaks, speed (51046056639) | green |
| 5f2c406 | the other breaks of the pages | 2 not noticed: one mended in 42ea6b7, one by C2 in b85dfd0 |
| 5f2c406 | engine in three browsers and on the Mac (51046060621) | green |
| 5f2c406 | engine breaks | 315 of 316 noticed, one with V1 |
| 5f2c406 | Android (51046064307) | oldest green, newest red in one check: "A file of 40 MB is saved whole", with U3. Cause not found |
| 42ea6b7 | V4's mend: assistant tests, saved answers, lines of the 318 engine breaks, here | green |
| b85dfd0 | C2's 48e9b0e2 alone: check, here | 1,308 tests green |

**Open:** `evals/heard` 11 of a limit of 10 (V1). "With a vault too" in `went.test.ts` failed once and passed 24 times, cause not found (W1).

**Not run since the joins:** syncing the long way (begun here and stopped for a join), the passkey move, the sealed fact in twenty turns. No whole run on GitHub since 5f2c406.

## What this machine may and may not do

As in round 2. Runs can be started, and failed jobs started again once the whole run has ended. `paid.yml` is never touched here; the lead mended it.

It cannot delete a branch: git takes the order and nothing happens.

## Two sessions at once

Another hourly round ran beside this one from 11:15. The lead's rule since 11:26: only the session that keeps `trial/next` joins. **Look at the board first. If a session before you is still joining, do not join.**

## Next round, in this order

1. V4's next head, alone. **Not 2d608b2:** `long.test.ts` fails on it. Then what is open above.
2. Syncing the long way on `trial/next`, before it becomes `build/first`.
3. One whole run on the commit that is to become `build/first`.
4. `build/voice-short` with the word `FORM`, in one commit (G1's post of 11:30). Then `build/voice-models` and `build/relay-warm`.
5. `build/measure`: has O2 merged `trial/next`? 25 files clashed at 11:33, and it grows with every join.
6. `build/what-went`, after W1's three points.
7. **`build/faster` 0c7b083** (round 4): a speed figure that a slow machine could not judge is measured again on a second machine by itself, about 3 minutes where it cost 8. One commit, no clash when round 4 looked. It has not run on GitHub yet. Speed needed that in two of five runs today.
8. #26 has no team.
