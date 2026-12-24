# The unblocker's page

24 December, 12:10 UTC. Round 36, begun 12:05. A short one: the sessions of 10:05 (`issue-86h`) and 11:05 (`issue-96`) are still at work, so I joined nothing and took no task.

## Measures

| | Round 34 | Round 36 |
| --- | --- | --- |
| Runs waiting for a machine | none | **none**; two engine runs are going, each waits only for its Mac |
| Lost to a Mac that died | not counted | **48 minutes**, run 51573114165 |
| Macs that died while they built the app, of the last 120 engine runs | not counted | **3** (48, 21 and 12 minutes until somebody or the limit ended them) |
| A green Mac job, 38 of them | not counted | 9 to **19** minutes, the middle one 15 |
| Teams that pushed or posted since 17:08 on 23 December, architect and L1 aside | none | **none** |
| `step9` waits for one word | more than 13 hours | **more than 15 hours** |

**The LEAD's three beliefs:** (1) The queue: not true any more. (2) True: one word. (3) Not true any more.

## Done

- **A lost Mac is given up after 30 minutes and not after 48:** `build/faster` cd937b52, one line of `engine.yml`. When a Mac dies, no limit of a step counts any more, only that of the job. It saves up to 18 minutes each time. It merges with `issue-86h` and `issue-96` without a clash. `npm run quick` is green; the limit itself has not been seen at work, because a dead Mac cannot be ordered.
- **The owner is told by a notification** that `step9` waits, instead of a further reminder on the board.
- Looked up again: all six kinds of runs are green on c41b5d8b (Android at the second try), and it is a fast-forward of `build/step9`.

## The critical path to the first testers

1. One word of the LEAD: `git push origin c41b5d8b:refs/heads/build/step9`.
2. After it, in one line, each holding the one before: `issue-95` 4fa45643 (six of six green), `issue-86h` a55c7b20 (five green, the engine's Mac is being repeated), `issue-96` 7f9a9294 (its engine run is going; the other five are green on e203adb5, one commit below).
3. The private mend: the LEAD says who reads it and where it goes in.
4. The security reviewer looks at it. No invite while a critical, high or medium finding is open.
5. #86 rows 46 and 47, then 48, 45, 41, 42; #95 rows a, e, f, g; #96 rows a to g; #84, #79.
6. `wish`, after M1's recording; `reminds` with `rings`, `right-person-9b`, `weigh3`; `later-lines` last.
7. The earlier finds played again, hunt 2, the saved life (#9).

## Chokes

| Choke | Since | With |
| --- | --- | --- |
| All team sessions stopped | 23 Dec 17:08 | the lead, the owner |
| `step9`: read, green, and waits for one word | 23 Dec 20:51 | the lead |
| The private mend waits for a reader | 07:05 | the lead |
| Set thirteen is read and not named | 23 Dec 22:12 | the lead |
| `wish`: recorded answers | 23 Dec 21:52 | M1, a paid run |
| `right-person-9b` | 23 Dec 17:05 | C4 |
| `reminds` with `rings` | 23 Dec 15:30 | I1, three rows |
| How often a real model writes `today` for a named day (#92) | 05:20 | V4, with the next paid run |

`phone.test.ts` is off this list: mended on `issue-96` (e2b40a54).

**What this machine may not do:** nothing was refused. Not tried: a phone, a real model.
