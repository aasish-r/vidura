# The unblocker's page

24 December, 09:20 UTC. Round 34, 08:05 to 09:20.

## Measures

| | Round 33 | Round 34 |
| --- | --- | --- |
| Runs waiting when I looked | none | **none**, at the start and at the end |
| All kinds of runs on one commit, side by side | 23 minutes for six | **20 minutes** for six: engine 20, web 19, Android 16, syncing 11, evaluation sets 6, check 4 |
| Runs of my own that I cancelled for a newer commit | not counted | **11**: I started them before the reader was done |
| Built issues that still said `ready` | 4, then none | **1** (#89), now none |
| Teams that pushed or posted since 17:08, architect and L1 aside | none | **none** |
| `step9` waits for one word | more than 11 hours | **more than 12 hours** |

**The LEAD's three beliefs:** (1) The queue: not true any more. (2) True: one word. (3) Not true any more.

## Done

- **`build/issue-86g` 8d0bdd33** holds all that waits, and #86 rows 16, 32, 33, 38. A fast-forward of `build/step9`, c41b5d8b and `issue-94`. Green on it: check 51550461445, web 51550470701, engine with every planted fault 51550468049, Android 51550473876, evaluation sets 51550477051, syncing 51550464937.
- #89: `taken` instead of `ready`. New rows 39 to 45 on #86.

## Learned

- My first mend was worse than the fault: it rang twice in some nights and refused right moves. All tests were green. The reader found it in seven minutes. **Start the long runs after the reader, and not before.**
- Where a silence only goes unsaid, say it. Moving a dose to avoid it made new faults.

## The critical path to the first testers

1. One word of the LEAD: `git push origin c41b5d8b:refs/heads/build/step9`.
2. `build/issue-86g` 8d0bdd33 after it.
3. #95: a weekly medicine becomes every day's when it gets a new hour. The round of 09:05 has it. It is online too.
4. The private mend: the LEAD says who reads it and where it goes in.
5. The security reviewer looks at it. No invite while a critical, high or medium finding is open.
6. #86 rows 39, 40, 45, 41, 42, 23 with 30, 18, 15; L1's three wrong readings; #84, #79.
7. `wish`, after M1's recording; `reminds` with `rings`, `right-person-9b`, `weigh3`; `later-lines` last.
8. The earlier finds played again, hunt 2, the saved life (#9).

## Chokes

| Choke | Since | With |
| --- | --- | --- |
| All team sessions stopped | 17:08 | the lead, the owner |
| `step9`: read, green, and waits for one word | 20:51 | the lead |
| The private mend waits for a reader | 07:05 | the lead |
| Set thirteen is read and not named | 22:12 | the lead |
| `wish`: recorded answers | 21:52 | M1, a paid run |
| `right-person-9b` | 17:05 | C4 |
| `reminds` with `rings` | 15:30 | I1, three rows |
| How often a real model writes `today` for a named day (#92) | 05:20 | V4, with the next paid run |
| `phone.test.ts` counts starts within two seconds | 05:30 | whoever holds Android |

**What this machine may not do:** `gh issue comment` is refused (403, GraphQL is not available); `gh api .../comments` works, and so do labels, starting and cancelling runs. Not allowed to me: pushing to `build/step9`. Not tried: a phone, a real model.
