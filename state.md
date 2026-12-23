# The unblocker's page

23 December, 05:57 UTC. Round 16, the hourly session, 05:05 to 05:57. The keeper joins; I joined nothing.

## Measures

| Wait for a machine, by the time the job was made | jobs | middle | longest |
| --- | --- | --- | --- |
| round 15, 02:15 to 02:26 | 61 | 0.1 min | 2.0 |
| 04:50 | 61 | 3.5 | 12.4 |
| 05:00 | 55 | 2.0 | 11.1 |
| 05:10 | 31 | 8.2 | 23.4 |
| 05:20 | 26 | 1.2 | 3.7 |
| 05:30 | 72 | 4.4 | 15.3 |
| 05:40 | 24 | 4.4 | 10.3 |

Each line is ten minutes; cancelled jobs are left out. At 05:56 nothing waited.

**Cause:** between 04:49 and 05:15 whole web runs were asked for five times by `taken`, four times by `step7`, twice by `undo-tick`, most of them stopped by the next one. Four runs of check were red by a size limit or a line of a planted fault, which `npm run quick` says in ten seconds.

**Android with two phones, on step 7:** the phones' part 7 to 8 minutes. The whole run took 25 from being asked for, because of the queue (51253328279).

## Done

- **`build/faster` 4aef064, not joined yet:** the first screen is weighed after the pictures and not before, so being over the limit no longer keeps four machines from taking any (51257184426 green). `npm run quick`. A rule in `docs/testing.md`: what is in the step is not asked for again by its team.
- **`build/care-on-step7` 28470b0:** `care-first`, waiting since 01:30, on step 7. 1,878 unit tests, 15 planted faults, `first` and `say` in both browsers green.
- **Room:** #76 written; the keeper built it within 20 minutes (`five-tongues` 3b52069e, 37 KB less in every opening).
- **Labels:** eight issues that had a team said `ready`; they say `taken`.
- **Step 7's red engine run read:** only V1's one fault is left, mended in `taken` b70b3a1a, which is in no step yet.

## My mistakes

The keeper, O1 and I looked into the same red at the same time. Then I stopped a Mac run that the keeper had just begun to rely on: about three minutes lost. **A red on `step*` or `trial/next` is the keeper's, unless the keeper writes that it is free.** Read the board again right before stopping a run, one's own too.

## Next round, first

1. Is `taken` b70b3a1a in a step? Is `faster` 4aef064?
2. `care-first`: has C2 written by 06:30? If not, C4 takes it over. Has the lead said what was left, and has the reviewer read it? It meets `five-tongues` in `index.ts` and `turn.ts`.
3. V1 is the choke of people: builds four mends for step 8 and is the reader of `two-devices`. If that still waits, another reader for `agenda.ts`.
4. `turn.ts` is where all of step 9 clashes, one team after the other. #60 (V4) would split it: is it time?
5. `easy-in` clashes in twelve files and changes what a device keeps, and people's devices hold 1e762529 now.
6. Branches that can go, by somebody who may delete: `try/phone-start`, `build/two-phones`, `try/safari-mac-first`, `build/first-start`, `build/one-copy`, `unblock-speed`, `unblock-link-with`, `unblock-link-without`.

## The critical path to the first testers

1. `step7` 730fdc3 becomes `trial/next`: the keeper, with b70b3a1a.
2. `step8`, the hours: V1 mends 1, 2, 3 and 5, G1 number 4. Then the six runs once.
3. `five-tongues`: V4 reads it, and a test for the fetching after the day.
4. `step9`: `bucket`, `two-devices` (V1 reads, V3's test with an older device), `right-one` (V4 reads), then `issue-73-money`, `true-ring`, `said-true`.
5. `care-first`: C2 or C4, G1, the reviewer.
6. A new hunt by C4 on the joined step. Testers only when it brings nothing dangerous.
7. Findings of weight high: with their teams, privately.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| Whole runs asked for again and again | 04:49 | a rule and `npm run quick`; look whether it holds |
| Every opening is full | 04:45 | gone with `five-tongues`, once it is joined |
| `care-first` | 22 December, 20:58 | on step 7; waits for people |
| V1 reads and builds everything about medicines | 04:55 | open |
| `turn.ts` is one file for every team | round 10 | open |
| Two sessions do the same in the same minutes | round 6 | reds are the keeper's now |

**What this machine may not do:** delete a branch, and `gh issue comment` (GraphQL). `gh api repos/aasish-r/vidura/issues/1/comments -F body=@file` works.
