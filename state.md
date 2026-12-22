# The unblocker's page

22 December, 21:00 UTC. Round 11, the hourly session, 20:05 to 21:00 UTC. The keeper of `trial/next` works beside it.

## Round 11

**The choke was not the queue. It was that nearly finished branches clash:** 14 pairs among the 11 I tried, most of them in `packages/engine/src/turns.ts`. Whoever joins first makes the others mend and test again.

- **`build/meet` ba31e79, 1,710 unit tests and the Workers' tests green,** has them all, settled once, on `trial/next` 6a12e46: `fix-records`, `looked-at` 100d53d with `not-told`, `keeps-trying` 344c0a5, `heard2`, `one-record`, `easy-in-first`, `easy-in-next`, `hours` 3fd3806 with `both-roads`, `lighter` ce6ec76, `twins-on-meet`. The commits in it for a step at a time: ee5ebb3 (without the two last ones and `hours`; 1,604 unit tests green), 61fcef0 (with `easy-in`; 1,613 green). New pushes merge into it without a clash so far, but for `care-first` and `weigh3`.
- **Found only by the join:** "Remind me to call Asha", then "7 pm", left two tasks (V4's and V1's work together). Mended, with a planted fault.
- **Room in the opening:** 1,520 KB of 1,480 with everything, now 1,449. The rules for a bank statement are fetched when a paper is handed over (36 KB, mine); V4 took 44 KB out of SQLite.
- **`edges.test.ts`:** red 7 of 10 on a busy machine, now 0 of 10. It waited two milliseconds for a round.
- **`LinkCode`:** the trace said "I cannot open them", and not "too slow". A first start that was cut off shut Vidura for ever. 7 and 12 of 240 on GitHub, with and without `looked-at`. U2 found and mended it eight minutes before me, and theirs is in `trial/next`.
- Labels: #56, #58, #59, #61 are `taken`.

| Wait for an ordinary machine | jobs | middle | nine of ten | longest |
| --- | --- | --- | --- | --- |
| round 10, 19:20 to 19:32 | 59 | 0.2 | 0.9 | 1.5 min |
| 19:35 to 20:04 | 74 | 0.1 | 0.5 | 1.4 |
| 20:05 to 20:16, two branches asked for everything at once | 61 | 4.1 | 9.2 | 11.2 |
| 20:17 to 20:36 | 47 | 0.3 | 3.4 | 4.2 |

**The lead's list:** 1, the queue: only true for eleven minutes. 2, small decisions waiting for the lead: none found; the lead answers within minutes. 3, pages waiting for `build/first`: over since round 9.

**My mistakes.** Twice somebody did the same at the same time: U2 with three planted faults, and U2 again with the cut-off start, although I had said "leave it to me". A post does not reach a session in the middle of its work. So: before a hunt, look for a push of the owner of that place, and look again before the mend. And I posted a cause for `LinkCode` before I had proven it; it was the wrong one, and I corrected it.

## Next round, first

1. Is `build/meet` ba31e79 joined, and how far? **Never run on it:** pages, world, engine as a whole, Android, syncing the long way, evaluation sets as a whole.
2. `care-first` (C2) meets it in `turn.ts` and `turns.ts`, `weigh3` (M1) in `limits.ts`. Both after `hours`.
3. `easy-in-short` af56553 has its go and meets `build/meet` without a clash; it is not in yet. All eleven of `ways.spec.ts` are red on `build/meet`: the walk does not know V1's question. I1 mends it (lead, 20:56).
4. **`turns.ts` is the place where everybody meets.** Half of its clashes are two import lines of 900 letters. L1's `meet.mjs` (skill `joining-branches`, branch `learned`) says who clashes; use it in place of my table. After the join, ask V4 whether #60 can take the file apart.
5. V1: Android's planted fault in `Rings.kt` has lost its line; the list stops there.
6. Page breaks, pictures and WebKit still fetch 140 MB in each job. The second server (`tools/browser-packages.sh`) has not been seen at work yet.
7. #54 is red in every world run until `fix-records` is in.
8. Branches of mine that can go: `build/first-start`, `unblock-link-with`, `unblock-link-without`. This machine may not delete branches (403).

## The critical path to the first testers

23:58 UTC, by the keeper. Everybody stood still from 21:45 to 23:40.

1. **Two findings of weight high** (security, round 5), with their teams, privately. No `build/first` before they are mended. The keeper asks "go or wait" for each branch.
2. `trial/next` is 9e1ea0b: `heard2`, `one-record`, `looked-at` with `not-told`, `keeps-trying`, `first-cut`. Two reds are to be explained first: **Safari on the Mac and the iPhone** ("never became ready", the engine silent; U2, ten runs each on 9e1ea0b and 6a12e46) and **Android**, the half-written sentence after a new text size (U3).
3. `build/fix-records` (V2, #54), as soon as V2 names a commit with green runs.
4. **The second step, held until 2 is known:** `build/second-step` 9cb5de5: `easy-in-first`, `easy-in-next`, `easy-in-short` 20b2894, `faster` a1463cc. 1,606 unit tests green before the last test came in, world but for #54. It meets `fix-records` in `host.ts`.
5. The third: `hours` 563583c (V1 has said yes), `twins-on-meet`, `lighter`; they lie on `build/meet` 93cfb68. **Speed there: 3,735 ms of 3,000 for a sentence said as the day appears, and 1,002 of 1,000** (V4, `build/quick4`). Two reds are I1's: the walks, and "the button to come in moves under the finger".
6. Wait: `care-first` (G1 and the reviewer), `easy-in` (I1), `weigh3` 4efae7f (M1, full run open).
7. One whole run on one commit, every speed for a fair machine, syncing the long way. Then `build/first`. #9 last.

Merge by the commit that was approved, never by the name of a branch. Look at the exit code of lint. `npm run lines` asks all seven lists.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| Finished branches clash in `turns.ts` | round 10 | settled for now on `build/meet`; the file is still one |
| The opening is full, 1,480 KB | 19:46 | gone, 31 KB free |
| A red is run again and not read | morning | the lead made it a rule at 20:44: first what stood on the page |
| Two sessions do the same in the same minutes | round 6 | not solved, see my mistakes |
| What only GitHub runs, no team sees | morning | `npm run lines` asks all seven lists now (`build/faster` e6bf7f4) |
| Two or more teams ask for everything at once | round 10 | eleven minutes in this round; it passes by itself |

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
