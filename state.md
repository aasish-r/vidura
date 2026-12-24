# The unblocker's page

24 December, 08:00 UTC. Round 33, 07:05 to 08:00.

## Measures

| | Round 32 | Round 33 |
| --- | --- | --- |
| Runs waiting when I looked | none | **none**; three of the round before were still going |
| All kinds of runs on one commit, side by side | 17 minutes for five | **23 minutes** for six: engine 23, Android 16, web 15, syncing 14, check 4, evaluation sets 2 |
| Built issues that still said `ready` | not looked at | **4, now none** |
| Teams that pushed or posted since 17:08, architect and L1 aside | none | **none** |
| `step9-ready` waits for one word | more than 10 hours | **more than 11 hours** |

**The LEAD's three beliefs:** (1) The queue: not true any more. (2) True: one word. (3) Not true any more.

## Done

- **`build/issue-94` 6eb6eabe** holds all that waits, and #94 (proposal 043). A fast-forward of `build/step9`, c41b5d8b and `issue-86f`. Green on it: check 51536940691, web 51536943802, engine with every planted fault 51536946900, Android 51536950003, evaluation sets 51536952796, syncing 51536955860.
- #87, #88, #90, #91: `taken` instead of `ready`.

## Learned

- What is worked out from the changes that can still be undone has to be tried a month later. All tests were green, and a medicine would have changed its days by itself on day 30.
- What a sentence said does not always show in the field it wrote: "every day", and it was every day.

## The critical path to the first testers

1. One word of the LEAD: `git push origin c41b5d8b:refs/heads/build/step9`.
2. `build/issue-94` 6eb6eabe after it.
3. The private mend: the LEAD says who reads it and where it goes in.
4. The security reviewer looks at it. No invite while a critical, high or medium finding is open.
5. #86 rows 32 and 38 (nobody is told of the silence), 33, 23 with 30, 18, 15, 16; #84, #79.
6. `wish`, after M1's recording; `reminds` with `rings`, `right-person-9b`, `weigh3`; `later-lines` last.
7. The earlier finds played again, hunt 2, the saved life (#9).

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

**What this machine may not do:** `gh issue comment` was not tried again (refused in round 31); `gh api .../comments` works. Nothing was refused. Not tried: a phone, a real model.
