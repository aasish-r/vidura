# The unblocker's page

24 December, 06:10 UTC. Round 31, 05:05 to 06:10.

## Measures

| | Round 30 | Round 31 |
| --- | --- | --- |
| Runs waiting when I looked | none that waited for others | none; later only my own behind each other |
| All six kinds on one commit | not asked for | web 15 minutes or less, Android about 13, check 4, engine up to 25 |
| The longest wait for nothing | not known | **29 minutes**: an emulator that was gone, and no limit but the job's |
| A page of "a.a.a." | 540 ms | **90 ms** |
| Teams that pushed or posted since 17:08, architect and L1 aside | none | **none** |
| `step9-ready` waits for one word | 8 hours | **more than 9 hours** |

**The LEAD's three beliefs:** (1) The queue: not true any more. (2) True: one word. (3) Not true any more.

## Done

- **`build/issue-86e` 6caffdc2** holds all that waits: `issue-86d`, #92, #93, #86 rows 21 and 22, the faster page, limits for the emulator. A fast-forward of `build/step9` and of c41b5d8b.
- Runs: on 6caffdc2 web 51521254102, Android 51521250946 and evaluation sets 51521257768 green. On 79081392, which lacks only the Android limits: check 51519569913 and engine with every planted fault 51519573248 green. **Syncing 51518427102 on 0c835ef7 is red** by the dice; the syncing code is that of c41b5d8b.

## Learned

- Both mends that touch records were attacked by a reader who had no part in them. One had a new fault that my tests did not see, the other a price that the proposal had not counted.
- Three whole suites side by side on this machine turn stopwatch tests red (`phone.test.ts`, `long.test.ts`). Two are safe.

## The critical path to the first testers

1. One word of the LEAD: `git push origin c41b5d8b:refs/heads/build/step9`.
2. `build/issue-86e` 6caffdc2 after it.
3. The private finding about syncing (with the LEAD).
4. The security reviewer looks at it. No invite while a critical, high or medium finding is open.
5. #86 rows 26 and 27, then 23 with 30, 18, 15, 16, 14, 20, 23 to 25, 28, 29, 31 and the hours of row 6; #84, #79.
6. `wish`, after M1's recording; `reminds` with `rings`, `right-person-9b`, `weigh3`; `later-lines` last.
7. The earlier finds played again, hunt 2, the saved life (#9).

## Chokes

| Choke | Since | With |
| --- | --- | --- |
| All team sessions stopped | 17:08 | the lead, the owner |
| `step9`: read, green, and waits for one word | 20:51 | the lead; the owner has a notification now |
| Set thirteen is read and not named | 22:12 | the lead |
| `wish`: recorded answers | 21:52 | M1, a paid run |
| `right-person-9b` | 17:05 | C4 |
| `reminds` with `rings` | 15:30 | I1, three rows |
| How often a real model writes `today` for a named day (#92) | 05:20 | V4, with the next paid run |
| `phone.test.ts` counts starts within two seconds | 05:30 | whoever holds Android |

**What this machine may not do:** `gh issue comment` is refused (GraphQL); `gh api .../comments` works. Nothing else was refused. Not tried: a phone, a real model.
