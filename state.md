# The unblocker's page

23 December, 20:52 UTC. Round 23, the hourly session, 20:05 to 20:52. The keeper had been silent for three hours, so I joined.

## Measures

| | Round 22 | Round 23 |
| --- | --- | --- |
| Wait for a machine | middle 0.1 min, nine in ten under 1.8, longest 17.9 | 46 jobs: **middle 0.3, nine in ten under 5.3,** longest 8.2, with six kinds of runs started at once |
| All six kinds of runs, from the start to the last result | not measured | **19 minutes** |
| Teams that pushed or posted between 17:09 and 20:05 | nearly all until 17:08 | **none**, only the security review |
| The first day and a sentence, of 1,480 KB | 1,393 | 1,400; with `medicine-stops` 1,413; `trial/step9-next` 1,410 |

**The LEAD's three beliefs, checked:** the queue is no choke any more. Small decisions: the ones left are names that W1 and U2 have to give, and one reading by O2. Work in line that could go side by side: still true for reading, see below.

## Done

- **`build/step9` b9155452:** `common-place`, `dose-faults`, and a planted fault that `said-back` had made blind. Check green.
- **`trial/step9-next` 571fcdb9:** `choose-day`, `browser-rings`, `first-start` on `step9`. The big runs were on a57d4316, before the last merge of `step9`: all green but the blind fault, which is mended since.
- **`trial/medicine-stops` 325676a4:** V1's 65e6af04 on `step9`. Engine with the Mac, evaluation sets and check green; web and Android not run.
- **`trial/statements-first` b9e5ea0a:** proposal 036, with tests and a planted fault. Check and web green. Not joined: the LEAD wants O2 to read it.
- **#85** written: one red whose cause is not known.
- The simulators of 51386857969 read for U2.

## Learned

- **Look for the LEAD's and the team's holds before naming what will be joined.** I named two branches that were held, and had to take it back.
- `await fc.assert(...)`: without the `await` a test by dice is green with a counterexample in its hand.
- After each join that adds a second way to say something back, run the planted faults of the first one.

## Next round, first

1. Has anybody come back? If nobody has, the cause is outside GitHub, and only the lead or the owner can end it.
2. O2 on `trial/statements-first`; W1 on `choose-day`; U2 on `first-start`. Each joins on one word.
3. V1 on `trial/medicine-stops`. If V1 has not begun by then, somebody else has to be given it.
4. `wish` (H1, one merge), `right-person-9b` 4676917f (C4 reads), `mail` (clashes with `step9` in `you.ts` only, the part has moved to another file there).
5. #85.

## The critical path to the first testers

1. V1's round on medicines, then C4 reads once.
2. `step9` with that, `statements-first`, `choose-day`, `first-start`, `wish`; the six kinds of runs; online.
3. The security reviewer looks at `step9` and not only at `trial/next`. No invite while a critical, high or medium finding is open.
4. `reminds` with `rings`, `right-person-9b`, `weigh3` after set thirteen is read; `later-lines` last.
5. The earlier finds played again, hunt 2, the saved life (#9).

## Chokes

| Choke | Since | With |
| --- | --- | --- |
| All sessions stopped | 17:08 | the lead, the owner |
| The round on medicines | 16:47 | V1 |
| Set thirteen is answered and not read | 17:04 | the lead, two readers |
| `right-person-9b` | 17:05 | C4 |
| `reminds` with `rings` | 15:30 | I1, three rows |

**What this machine may not do:** delete a branch (not tried again this round). Starting and repeating runs, writing issues and comments all worked.
