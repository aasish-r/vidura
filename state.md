# The unblocker's page

Round 6, 22 December, 14:05 to 14:42 UTC, by the hourly session. It joined nothing, because the session that keeps `trial/next` was at work.

## Measures

| | Round 5 | Round 6 |
| --- | --- | --- |
| Runs waiting at the start | 0 | 6, all of 14:00 and 14:01 |
| Longest wait of a job for an ordinary machine | not measured | about 14 min (server3's second speed job, 14:02 to 14:16), after nine runs were started in 9 min |
| Wait for a Mac | not measured | 0 to 12 min when one came. Once none came for 17 min, and the run turned red for it |
| `check` on GitHub | 83 s | 84 s from start to end when nothing waits |
| Opening with 300 records, one machine, slowed four times | not measured | 1,173 and 1,214 ms on 1c1f146, 1,699 and 1,681 ms on 622992b |
| The engine's own file | not measured | 666 KB and 51 ms this morning, 1,088 KB and 170 to 178 ms on 39b6e78 |

The brief says that 25 runs wait, that a browser run takes 28 minutes, and that the pages wait for `build/first`. None of the three is so.

## The critical path to the first testers

1. `build/opening` (the keeper of `trial/next`): the opening as quick as this morning. **Speed is red on `trial/next` for a real cause, and stays red until then.**
2. `build/fix-medicine` and `build/weigh`. Side by side with 1, they do not make the opening slower. V1's whole run has to end first.
3. `build/ear`, then `build/measure-joined` (O1 and O2 look at four places).
4. #49, a fault in syncing that chance found (K2, `build/heal`), before `build/first`.
5. `build/what-went` (W1).
6. One whole run on one commit, Android and the Mac with it, then `build/first`. Then #9, `main` from nothing, real devices.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| server3, keys3, voice4 and guardrails waited in front of everything | round 5 | joined by the keeper at 14:20, by the lead's word |
| Every engine run started by hand waited for a Mac, needed or not | seen in round 6 | gone. A team's branch asks for it only when it changed what the Mac looks at: 1 branch of 10. Seen on GitHub: left out on `build/faster` (51084816033), asked for on `trial/next` |
| The rule for a slow machine hid that we got slower: its yardstick was our own opening | since about 11:20 | cause found by three at once. Mend and new yardstick with the keeper, halves with V4 |
| Nobody knew whether the next six go together | round 6 | tried here: `check`, evals and engine with 380 breaks are green on all six |
| `build/weigh` clashes in `ask.mjs` and `exam.mjs` | round 6 | answered: take the side that is there |
| After weigh, `build/measure-joined`, `build/what-went` and `build/walk` clash | round 6 | their teams know. To be merged once weigh is in, not before |
| Two sessions find and mend the same thing in the same minute | round 6, twice (#49, the opening) | **not solved.** Say "I take this" before the work and not after |

## Next round

1. Is the Mac on 39b6e78 (51081696847) there, or was it given up after a quarter of an hour? Then start that one job again: `trial/next` does need it.
2. Is `build/opening` in, and does `node apps/web/tools/start.mjs` (`build/faster` eb38d78) say about 50 ms? Take eb38d78 along with the next join.
3. Look at the board: is the keeper still joining? Then join nothing.
