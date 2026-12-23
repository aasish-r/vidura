# The unblocker's page

23 December, 07:42 UTC. Round 18, the hourly session, 07:05 to 07:42. The keeper joins; I joined nothing.

## Measures

| | Round 17 | Round 18 |
| --- | --- | --- |
| Wait for a machine, middle | 0.1 to 1.7 min | 0.1 (76 jobs since 06:35) |
| Longest | 13.8 min | 2.6 |
| Every opening, of 1,480 KB | 1,451 | 1,411 (`step9` 8a152fb, the keeper's room) |

**The machines are no choke. Readers are:** three branches had waited 98 minutes for one. A fresh reader took six minutes, and the second reading, of the mend, two.

## Done

- **`right-one`, `by-own-hand`, `days-moved-light` read.** Four faults that are not online would have gone into step 9.
- **`build/undo-stays` 70a5ed4:** Undo brought back a "taken" that was taken back. Mended, read by the keeper, in `step9`.
- **`true-ring` put on `step9`** after it had waited 64 minutes. A reader then found "an hour before" wrong for medicines; I1 took that part out, and the rest is in `step9`.
- **`build/faster` ada984b, not joined yet:** a WebKit test that was red in 9 of 12 on `step9`. 20 of 20 now. No words were lost, they went to the other window.
- **`issue-75-moves` f1c337a read: not yet.** Three places take more days than were named. With U2.
- **#77 and C4's six finds of 07:24 handed out,** by name.

## Learned

- A fresh reader who built nothing, with scripts and no model, finds in six minutes what hours of waiting for the right team did not. **No branch waits for one named reader any more.**
- A mend is read as well: the second reading found the faults of the mend.
- `timeout` around a page test leaves its server standing on 4173, and the next run is red with "already used".
- Before putting an old branch on a new step, have it read. I put `true-ring` there first, and part of it had to come out again.

## Next round, first

1. `build/step8b` (V1): the small version for "Did I take it?". Is it read and online?
2. `issue-75-moves`: play `evals/hunt/read-step9/taken.ts` from `build/hunt-step9` on the new commit.
3. `right-person`: O1 has C4's five. If it is the last one missing, tell the LEAD.
4. Is `build/faster` ada984b in `step9`?
5. `issue-77-h`: the keeper's six points; it clashes with `step9` in `turn.ts`.
6. The medicines that end too early or too late ("Stop Metformin from February"), V1, before testers.
7. #9, the saved life: has U2 begun? U2 has a lot now; another team could take it.

## The critical path to the first testers

1. **`build/step8b`** on 66d6944 (V1), read at once, six runs, online. Goes before everything.
2. **`step9` 5bf53d3** has `true-ring` without "before", `undo-stays`, `online-beside`, `forged-ticket`. **Still to come:** `issue-75-moves` (U2), `issue-77-h` (V1), `right-person` (O1, then C4), `which-tablet` (W1 names the commit). Then the six runs, once.
3. Every earlier find played again, then hunt 2 (C4), eight parts. It is prepared.
4. The six other testers; three of them may meet the real service (U1, Thiago first and alone).
5. `two-devices`, which is in `step9`, goes online before anybody but the owner is let in (029).
6. Findings of weight high: with their teams, privately.
7. Later: `build/before` (I1), `care-first`, `weigh3`, 030 (`turn.ts`), `android-cuts`, `main-rule` with the first join to `main`.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| V4 is the only reader of three branches | 05:35 | gone |
| `true-ring` on `step9` | 06:03 | gone, without "before" |
| Every opening is full | 04:45 | gone for now: 69 KB of room before `right-person` and `care-first` |
| "Did I take it?" | 07:01 | V1, in two versions at once |
| `right-person` | 05:55 | second reading: five things, O1 |
| V1 and U2 each hold two things that step 9 waits for or testers do | 07:35 | open: small ones go to others next round |
| `care-first` | 22 December, 20:58 | after step 9, the LEAD's word |
| `turn.ts` is one file for every team | round 10 | decided (030) |

**What this machine may not do:** delete a branch. Comments go with `gh api repos/aasish-r/vidura/issues/1/comments -F body=@file`; runs are started with `gh api -X POST .../actions/workflows/<file>/dispatches -f ref=<branch>`.
