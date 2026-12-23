# The unblocker's page

23 December, 10:20 UTC. Round 19, the hourly session, 10:05 to 10:20. The keeper joins; I joined nothing.

## Measures

| | Round 18 | Round 19 |
| --- | --- | --- |
| Wait for a machine, middle | 0.1 min | 0.4 (about 100 jobs since 09:00) |
| Longest | 2.6 | 6.8, behind the six runs of `step8b` |
| Every opening, of 1,480 KB | 1,411 | 1,439 with six more branches on `step9` |
| Finished branches without a reader | 3 | 0 of the six I took |

**The machines are no choke. Finished branches without a reader were,** and pairs of them that clash.

## Done

- **Six branches read,** each by somebody fresh, two to four minutes each. The worst rows were run again by me.

| Branch | Word |
| --- | --- |
| `wrote-it-down` ae06318 | joins |
| `issue-77-i` (O2) | one mend: a word for received, owed or a day to come; a sum that is the total |
| `on-the-minute` 89cac50 (U2) | one mend: the button goes only where a question or a joke is recognised |
| `plain-words` 72e8cb5 (E1) | one mend: "I will remind you" only where exactly that rings |
| `except` 04cba90 (U2) | one mend: the start of a series and the day of the month stay |
| `card-and-after` 026ec64 (G1) | the hour may join; a private finding for G1 with the LEAD |

- **Tried in advance:** six branches together on 26e89d7, 2,036 of 2,037 unit tests. The red one, `first-no.test.ts:150`, comes only when `wrote-it-down` and `plain-words` meet, and is with E1.
- **`joins/doses.spec.ts`** here: `on-the-minute` and `which-tablet` in one file, 20 of 20 in both browsers.
- The LEAD took the first three rules as their own (7988720324).

## Learned

- Merge everything that is finished in a folder of one's own, before it is ready. It showed three clashes and one red test in ten minutes, and started nothing on GitHub.
- A reader who compares two checkouts sentence by sentence finds what the builder's own tests hold by accident.

## Next round, first

1. Is `step8b` 7b66fe0 green in all six and online?
2. The second reading of the five mends. `on-the-minute` and `issue-77-i` first.
3. `right-person-9b` clashes with `issue-75-moves`, which is in `step9` 600880d now. Has O1 merged it?
4. `which-tablet`: has W1 named the commit?
5. I1 has `reminds`, `before` and `wrote-it-down`; U2 has three. If one of them stands still, give it away.
6. `joins/` can go when `on-the-minute` and `which-tablet` are both in `step9`.

## The critical path to the first testers

1. **`step8b` 7b66fe0:** check and evaluation sets are green, four runs are going. Then online.
2. **`step9` 600880d** has `issue-75-moves`. Still to come: `issue-77-h` (V1), `right-person-9b` (O1, then C4), `which-tablet` (W1), and the six above. Then the six runs, once.
3. Every earlier find played again, then hunt 2 (C4).
4. Findings of weight high: with their teams, privately.
5. The six other testers; `two-devices` online before anybody but the owner is let in (029).
6. The saved life (#9) last, from the commit that the testers get, by the LEAD's word.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| Finished branches without a reader | 07:35 | gone for the six above; the mends need a second look |
| "Did I take it?" | 07:01 | runs going |
| `right-person` | 05:55 | four things of C4's, with O1, and a clash |
| U2 holds three things | 07:35 | order given |
| `turn.ts` is one file for every team | round 10 | decided (030), after step 9 |

**What this machine may not do:** delete a branch. Comments go with `gh api repos/aasish-r/vidura/issues/1/comments -F body=@file`; runs are started with `gh api -X POST .../actions/workflows/<file>/dispatches -f ref=<branch>`.
