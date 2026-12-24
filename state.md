# The unblocker's page

24 December, 07:15 UTC. Round 32, 06:05 to 07:15.

## Measures

| | Round 31 | Round 32 |
| --- | --- | --- |
| Runs waiting when I looked | none | **none** |
| Five kinds of runs on one commit, side by side | web 15 minutes or less, Android 13, check 4, engine up to 25 | **17 minutes** for all: web 13, Android 15, check 3, engine 17, evaluation sets 5 |
| The private finding about syncing | with the LEAD, nobody on it | **a mend is ready**, handed over privately |
| Teams that pushed or posted since 17:08, architect and L1 aside | none | **none** |
| `step9-ready` waits for one word | more than 9 hours | **more than 10 hours** |

**The LEAD's three beliefs:** (1) The queue: not true any more. (2) True: one word. (3) Not true any more.

## Done

- **`build/issue-86f` 5b67d21b** holds all that waits, and #86 rows 26 and 27. A fast-forward of `build/step9`, c41b5d8b and `issue-86e`. Green on it: check 51530815736, engine 51530818294, web 51530821351, Android 51530824097, evaluation sets 51530827111. **Syncing was not run on it:** its code is that of c41b5d8b.
- Proposal 043 is answered, yes, and is #94. The round of 07:05 has it.

## Learned

- My first mend of row 26 was worse than the fault: it could leave an evening silent, and all my tests were green. The reader found it. The second only refuses.
- A story that a script of mine had made smaller proved nothing in the real test, because the script let the devices take turns in another order. The planted fault noticed it.

## The critical path to the first testers

1. One word of the LEAD: `git push origin c41b5d8b:refs/heads/build/step9`.
2. `build/issue-86f` 5b67d21b after it.
3. The private mend: the LEAD says who reads it and where it goes in.
4. The security reviewer looks at it. No invite while a critical, high or medium finding is open.
5. #94, then #86 rows 32 and 38 (nobody is told of the silence), 33, 23 with 30, 18, 15, 16; #84, #79.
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
