# The unblocker's page

Round 5, 22 December, from 12:05 UTC, by the session that keeps `trial/next`. All sessions stood still from 12:35 to 13:41.

## Measures

| | Round 3 | Round 5 |
| --- | --- | --- |
| Runs waiting at the start of the round | few | 0, and 2 running |
| Check on GitHub, longest job | 215 s | 83 s, the same 1,327 tests on four machines |
| `npm test` on a team's machine, four processors | not measured | 5.3 min alone, 9 min beside other work. 1,092 seconds of processor time, a third of it in four files: real key arithmetic and random histories, nothing wasted |
| Web app, whole run | 10 min | 9 min |
| Finished branches outside the shared one | 3 | 0 at 12:27 |
| `build/measure` against `trial/next` | 25 files clash | merged, on `build/measure-joined` |

The brief says that some 25 runs wait, that a browser run takes 28 minutes, and that the pages wait for `build/first`. None of the three is so any more.

## The critical path to the first testers

1. `build/server3` (V3) and `build/keys3` (K1): their teams have to say ready. Everything stands behind these two.
2. `build/voice4`, `build/guardrails`, `build/weigh`, in this order. Then `build/ear`, `build/measure-joined`. `build/ui-frame` e7c0f58 is in already.
3. `build/what-went` (W1): not finished, W1 said so at 13:42.
4. One whole run on one commit, Android with it, and `trial/next` becomes `build/first`.
5. #9, the saved life: last of all, after the final join and #45, by the lead's word of 13:44. Not to be taken before. Then `main` from nothing, and real devices.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| Seven branches waited outside `trial/next` | round 3 | joined: faster, files-r2, fix-server, fix-medicine, k1, ui-frame, fix-records, ui-load |
| `build/measure` clashed | round 3 | merged for O1 and O2, who have to look at four places |
| "Evaluation sets" red and nobody knew | since 42ea6b7 or earlier | mended, and asked by `npm run tested` now. **What only GitHub runs, no team sees.** |
| The emulator goes away before the first test | seen once | starts a second time. That path has not been needed yet, so it is not proven |
| A usage limit stopped everybody for 66 minutes | round 5 | with the lead. Work that was not pushed stood still too |

## Results

| Commit | Part | Result |
| --- | --- | --- |
| a161e62 | check, web, engine with the Mac, syncing the long way | green |
| 71a45f3 | Android | stopped before the first test: the emulator went away |
| 64ba745 (`build/measure-joined`) | web | green |

## Next round

1. Look at the board: is this session still joining? Then join nothing.
2. The order above.
