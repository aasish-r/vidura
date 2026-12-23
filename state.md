# The unblocker's page

23 December, 15:00 UTC. Round 20, the hourly session, 11:05 to 11:35, cut off by the limit, and 14:57 to 15:00. The keeper joins; I joined nothing.

## Measures

| | Round 19 | Round 20 |
| --- | --- | --- |
| Wait for a machine, usual | 0.4 min | about 0.1; 8 seconds is common |
| Longest seen | 6.8 | 4.8, in the long syncing of `browser-rings` |
| Every opening, of 1,480 KB | 1,439 | 1,451 on `step9` e129dac |
| Finished branches without a reader | 0 | 0: `plain-words` and `reminds` are read |

**The machines are no choke.**

## Done

- **`reminds` e028d7f was called ready and is held** by seven regressions (7990647623). Row 1 is filed where private findings go. `rings` stands on it.
- **`plain-words` 09267da: one mend** (7990701778). E1 has made it, dc2d2c2; its run is going.
- **The simulated iPhone that stood still:** its browser did not answer, and no lock of ours was stuck. `build/faster` 8bc2ba0 asks first. Green on the real simulator (51319922088), and in `step9`.
- **Two openings in WebKit that never ended:** the first request got no reply; none of our code was there.
- **#79 written:** a day that was not read is filed as today. `ready`, after the two above.
- **What fills an opening, measured** (7990701778). G1 takes the pages out, some 50 KB.

## Learned

- "Ready to join" and "read" are two things. All 2,090 tests of `reminds` were green.
- A question to the browser that is always answered, whoever holds a lock, tells a browser that sleeps from a lock that is stuck.

## Next round, first

1. The second reading of `reminds`: rows 1 to 7 and thirty new ones, by the LEAD's word. Then `rings`.
2. `plain-words` dc2d2c2: has E1 named the run? My five rows once more.
3. `step8c`: read and online?
4. `card-and-after` 38b43f0: does it still clash with the others?
5. Who takes #79, once those two are in?

## The critical path to the first testers

1. **`step8c` 96e9c1a** (V1): to be read, then the six runs, then online. Everything waits for it.
2. **80** (W1) and **81** (H1).
3. **`step9` 6e94d92.** Waiting for their own mend: `except` and `two-fit` (U2), `reminds` (I1) with `rings` (U3), `right-person-9b` (O1, then C4), `tasks-still` (O1), `medicine-stops` (V1). Waiting for a run: `plain-words` (E1), `card-and-after` (G1). Then the six runs, once.
4. The earlier finds played again, then hunt 2 (C4).
5. The other testers; `two-devices` online first (029).
6. The saved life (#9) last, by the LEAD's word.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| `step8c` before everything | 11:12 | built, being read |
| `right-person` | 05:55 | two things of C4's, with O1 |
| Room in every opening | 10:25 | G1, on `smaller-opening` |
| `turn.ts` is one file for every team | round 10 | decided (030), after step 9 |

**What this machine may not do:** delete a branch. Comments go with `gh api repos/aasish-r/vidura/issues/1/comments -F body=@file`; runs are started with `gh api -X POST .../actions/workflows/<file>/dispatches -f ref=<branch>`. The private repository has to be added to the session first (`add_repo`), then issues can be written there.
