# The unblocker's page

23 December, 15:36 UTC. Round 21, the hourly session, 15:05 to 15:36. The keeper joins; I joined nothing and started no run.

## Measures

| | Round 20 | Round 21 |
| --- | --- | --- |
| Wait for a machine, jobs of `step8c` | about 0.1 min | **usual 1.5 to 9, longest 11.3** (15:21 to 15:35) |
| Every opening, of 1,480 KB | 1,451 | `step9` 44a8b56: 1,457 |
| What the branches in line add | not known | **about 125 KB, by a rough sum** |
| One planted fault of the page, asked for alone | all 210 ran | 22 seconds |

**The machines were a choke again,** because everybody came back at 14:50 and pushed at once. The keeper put `step8c` in front (15:09) and nobody else starts a run until it is read.

## Done

- **Room in an opening is the next choke of `step9`** (7998226988). `smaller-opening`, 72 KB less, stood behind the branches that need it. The LEAD and the keeper turned the order round at 15:28.
- **`card-and-after` c193cf1 read: one mend** (somebody else's payment is counted as one's own).
- **`plain-words` dc2d2c2 read: my five rows are gone.** It needs `step9` in it and a green run.
- **`smaller-opening` 4b04926: `world.spec.ts:102` is red for a real reason,** the page of devices without a connection.
- **`reminds` 0ce1cca read: three rows** (7998327364). An appointment jumps to today, and "stop reminding me" cancels it.
- **`build/faster` 9886c4f:** `node e2e/breaks.mjs [world] '<words>'` runs only the faults of that name. The calls in the workflows take the same faults as before, counted.
- Cancelled: evaluation sets 51367602393 on `step8c` 6d5f4ac, since b28c0db has its own.

## Learned

- Before a script takes a new word, look at how the workflows call it: `usual` was passed and never read, and would have made every web run red.
- A limit that each branch keeps by itself is not kept by all of them together. Add them up when there are more than three.

## Next round, first

1. `reminds`: only rows A, B and C, when I1 names the commit. `node talk.mjs <folder> <file>` plays talks and shows what rings.
2. `card-and-after`: only "her card" and the known names. `node read.mjs <folder> 15:26 <file>` reads single sentences.
3. `smaller-opening`: is the page of devices there without a connection, and what are the next 25 KB?
4. Is `step8c` b28c0db read and online?
5. `faster` 9886c4f into `step9`.
6. Who takes #79, with two more rows: "on payday", "on the first".

## The critical path to the first testers

1. **`step8c` b28c0db** (V1): C4 is content, check is green; evaluation sets, engine, web, Android and long syncing are going. Then online.
2. **`step9`** in the keeper's order (7998251982): `tasks-still`, `choose-day`, `wish`, `two-fit`, `plain-words`, `card-and-after`, **`smaller-opening`**, `medicine-stops`, `reminds` with `rings`, `right-person-9b`, `weigh3`. Then the six runs, once.
3. V1 joins `step8c` with `step9` on `build/medicine-stops`: eight tests about medicines are red where the two rules meet.
4. The earlier finds played again, then hunt 2 (C4).
5. The other testers; `two-devices` online first (029).
6. The saved life (#9) last, by the LEAD's word.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| `step8c` before everything | 11:12 | its last runs |
| `right-person-9b` | 05:55 | C4's two, with O1; needs 37 KB |
| Room in every opening | 10:25 | G1; four branches wait for it |
| Eleven branches in one step | 15:28 | the keeper asks the LEAD if 9 to 11 are late |
| `turn.ts` is one file for every team | round 10 | decided (030), after step 9 |

**What this machine may not do:** delete a branch. Comments go with `gh api repos/aasish-r/vidura/issues/1/comments -F body=@file`; runs are started with `gh api -X POST .../actions/workflows/<file>/dispatches -f ref=<branch>` and cancelled with `gh api -X POST .../actions/runs/<id>/cancel`. The private repository has to be added to the session first (`add_repo`), then issues can be written there.
