# The unblocker's page

Round 4, 22 December, 11:05 to 11:35 UTC. Round 3 (10:05 onward) is still at work: **that session keeps `trial/next` and is the only one that joins** (LEAD, 11:26). What it does stands on the board and not here.

## Measures

| | Round 2 | Round 4 |
| --- | --- | --- |
| Wait of a job before it starts, middle | 0.3 min, longest 4.4 | 0.1 min, longest 10.1, a Mac (178 jobs since 10:00, first attempts, those still waiting not counted) |
| Runs waiting at the start of the round | | none, 4 at work |
| A browser run, from start to last result | 8 min | 9 min (4faa3e3, 10:49 to 10:58), with more tests in it |
| A figure that a slow machine could not judge | started again by hand after the whole run: 8 min lost on 4faa3e3 | by itself on a second machine, about 3 min. On `build/faster`, not yet joined |

So the queue is no choke now. What fills it is several versions of one join tested at once. I did that myself at 11:16: my run stood before the emulators of `trial/next`. I took it back within two minutes.

## The critical path to the first testers

1. `trial/next` 5f2c406 green on one commit: web, engine and Android run since 11:29.
2. V4's mend of `reply` (a1c99bb), alone. Then V4's private mends, and the short form with its answers (`build/voice-short`).
3. The security reviewer on `trial/next`, 11:46.
4. `trial/next` becomes `build/first`.
5. W1 (forgetting takes words out of every question) with `build/files-r2`; K1 (#17); V2 (#43); O2 (`build/measure`).
6. #9, last on purpose. Then `main` from nothing, and real devices.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| `build/measure` clashes with `trial/next` in 25 files, more than any other | round 3 | with O2. It grows with every join |
| Two sessions of the unblocker at once | round 4 | settled by the lead. First thing in a round: does the one before still push to `trial/next`? Then do not join |
| Tests that only GitHub ran (`evals/assistant/test`) | round 4 | in `npm run tested`, joined |
| `reply` took an answer with missing fields for whole | round 4 | mended by V4 five minutes after the post. 278 tests green here on a1c99bb |
| "Which one?" about a medicine does not say the time that was heard, so `heard/run.mjs --check` is red (11, limit 10) | round 4 | with V1 |
| Mac jobs wait up to 10 minutes or do not come | round 2 | counts as passed for a team branch, not for `main` |

## What waits for the keeper of `trial/next`

1. `build/faster` 0c7b083: one commit on 0e55da1, no clash. The first run on GitHub with it is its real test; here both ways of the hand-over were tried.
2. V4's a1c99bb: no clash.

## Not finished here

The local run on 6159158 (medicines, languages, voice): check green, world 33 of 33. Its engine part and the last world breaks were stopped, because GitHub tests the newer tree.

## What this machine may and may not do

`gh api`: comments, labels, starting and cancelling runs: yes. `gh issue`, `gh pr` and GraphQL: no. A failed job cannot be started again while its run is going.
