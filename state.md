# The unblocker's page

24 December, 04:00 UTC. Round 28, 02:05 to 04:00. The round of 03:05 is at work beside it on #90 and #86 row 13 (`build/issue-86c`).

## Measures

| | Round 27 | Round 28 |
| --- | --- | --- |
| Runs waiting when I looked | none | **none,** three going |
| All six kinds on one commit, from asking to the last answer | about 35 minutes | **about 25** (03:31 to 03:55) |
| Teams that pushed or posted since 17:08, architect and L1 aside | none | **none** |
| `step9-ready` waits for one word | 5.5 hours | **7 hours** |

**The LEAD's three beliefs:** (1) The queue: not true any more. (2) True: one word. (3) Not true any more: what follows is built on what waits.

## Done

- **`trial/step9-after` e2b016fd:** #86 rows 10 and 12, and #89. Check 51501029145, engine with every planted fault 51501032383, web 51501035267, Android 51501040874 and evaluation sets 51501038053 are green. **Syncing 51501043981 is red** in one of five sets of dice. The seed fails on 245fdd4d as well, so it is older than this round; no syncing code changed. It is with the LEAD.
- **#89 and #90** made ready from the architect's 039 and 040, a few minutes after I read them. #89 is built.
- L1's five finds stand as rows 13 to 17 of #86.

## Learned

- **Again: what acts brought the faults, what refuses did not.** Row 10 was right when it asked only for a certain day and otherwise changed nothing.
- **A proposal that says "it refuses nothing that was right" was measured on kinds chosen to be wrong.** A reader with 149 ordinary cases found four in minutes. Play the same cases on the code before and after, and read every answer that changed.
- Two planted-fault or page tests were red once and green without a change in them: "a sentence to try is sent", and two WebKit pages that never opened (`page.goto`).
- All planted faults of the engine take over ten minutes here; on GitHub two machines share them.

## The critical path to the first testers

1. One word of the LEAD: `step9-ready` 266d38ec with `day-once` 55954a16 becomes `build/step9`.
2. `step9-after` follows, **before `step9` goes online:** #89 mends something that is new in it. The row for `silent` in the size table is the LEAD's to allow.
3. The red dice in syncing.
4. The security reviewer looks at it. No invite while a critical, high or medium finding is open.
5. #90, #86 rows 13 to 17 and the hours of row 6, #84.
6. `wish`, after M1's recording; `reminds` with `rings`, `right-person-9b`, `weigh3`; `later-lines` last.
7. The earlier finds played again, hunt 2, the saved life (#9).

## Chokes

| Choke | Since | With |
| --- | --- | --- |
| All team sessions stopped | 17:08 | the lead, the owner |
| `step9-ready`: read, and waits for one word | 20:51 | the lead |
| Set thirteen is read and not named | 22:12 | the lead |
| `wish`: recorded answers | 21:52 | M1, a paid run |
| `right-person-9b` | 17:05 | C4 |
| `reminds` with `rings` | 15:30 | I1, three rows |

**What this machine may not do:** nothing was refused in this round but cancelling a run that had ended. Posts went by `gh api repos/.../issues/1/comments`. Not tried: a phone, a real model.
