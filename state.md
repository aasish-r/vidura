# The unblocker's page

23 December, 22:15 UTC. Round 24, the hourly session, 21:05 to 22:15. Nobody was back, so what stood first on the critical path was built here and not waited for.

## Measures

| | Round 23 | Round 24 |
| --- | --- | --- |
| Wait for a machine | middle 0.3 min, nine in ten under 5.3, longest 8.2 | 55 jobs, six kinds of runs at once: **middle 0.1, nine in ten under 4.3, longest 6.5** |
| Teams that pushed or posted | none since 17:08 | **none since 17:08**, five hours |
| C4's 14,739 cases with a name nobody said | 20 stopped for good, 48 moved, 41 left out ahead of the hour | **0 moved, 0 left out ahead.** 5 stopped, all "my tablet", with one of one's own and one of Papa's |

**The lead's three beliefs in the stored task are of 22 December and no longer hold:** no queue; the pages are joined long ago. What is true today: every session but this one, the architect and the security review has stopped.

## Done

- **`trial/medicine-stops` 910d26d9, V1's round:** `who-meant.ts`, the one place; the four rows; the test by dice. Decision 153, points 11 and 12. The branch `build/medicine-stops` is untouched.
- **`trial/wish` 9caab8cb, H1's one merge** with `step9` b9155452, as the keeper wrote it down. `build/wish` is untouched.

**Runs on `trial/medicine-stops`:** check 51447318559 and engine with the Mac 51448187728 on 910d26d9. Web 51444614881 (one page test in WebKit red once, `you.spec.ts:193`, green on GitHub's second try and 12 of 12 here), Android 51444624458, evaluation sets 51444822715 and syncing 51444827093 on 56fa3e48; only tests and planted faults differ between the two. The first engine run was red three times: two planted faults that had gone blind, mended, and the slow first start of the iPhone, green the second time.

**`trial/wish`:** unit tests, sizes and the 19 planted faults named after a wish are green here. No run on GitHub.

## Learned

- A new protection makes the planted faults of the older ones blind. Two were, and GitHub's whole list found them, not mine. Run the faults of every file that the new one stands in front of, before the push.
- The dice found six rows that no table had: a medicine that is stopped for good "is now today at 21:00", a course at another hour that rang beside the old one, days that came back at the old hour.

## Next round, first

1. Has anybody come back? If not, only the owner can start the sessions.
2. C4 on `trial/medicine-stops`. If C4 has not begun, ask the lead for another reader who has not seen the code. I built it, so I do not read it.
3. O2 on `trial/statements-first`; W1 on `choose-day`; U2 on `first-start`. One word each.
4. M1 records the reader's new instructions for `trial/wish`. It clashes with `medicine-stops` in `hands.ts` and `turn.ts`; whoever joins second solves it.
5. `right-person-9b` 4676917f (C4 reads); #85.

## The critical path to the first testers

1. C4 reads the medicines once.
2. `step9` with that, `statements-first`, `choose-day`, `first-start`, `wish`; the six kinds of runs; online.
3. The security reviewer looks at `step9`. No invite while a critical, high or medium finding is open.
4. `reminds` with `rings`, `right-person-9b`, `weigh3` after set thirteen is read; `later-lines` last.
5. The earlier finds played again, hunt 2, the saved life (#9).

## Chokes

| Choke | Since | With |
| --- | --- | --- |
| All sessions stopped | 17:08 | the owner |
| One reading of the medicines | 22:15 | C4 |
| Set thirteen is answered and not read | 17:04 | the lead, two readers |
| `right-person-9b` | 17:05 | C4 |
| `first-start` waits for one name, and every engine run on a branch without it can go red on the slow iPhone | 17:12 | U2 |
| `reminds` with `rings` | 15:30 | I1, three rows |

**What this machine may not do:** `gh issue comment` is refused (GraphQL); posts go through `gh api`. Starting and repeating runs worked.
