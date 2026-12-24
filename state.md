# The unblocker's page

24 December, 12:15 UTC. Rounds 35 (11:05 to 12:15, `issue-96`) and 36 (12:05 to 12:10) on one page.

## Measures

| | Round 34 | Round 36 |
| --- | --- | --- |
| Runs waiting for a machine | none | **none** |
| Lost to a Mac that died | not counted | **48 minutes**, run 51573114165 |
| Macs that died while they built the app, of the last 120 engine runs | not counted | **3** (48, 21 and 12 minutes until somebody or the limit ended them) |
| A green Mac job, 38 of them | not counted | 9 to **19** minutes, the middle one 15 |
| Teams that pushed or posted since 17:08 on 23 December, architect and L1 aside | none | **none** |
| All six kinds of runs on one commit, side by side | 21 minutes | **20 minutes** (Sync 20, Android 17, engine 20, the web without the repeat 17) |
| `phone.test.ts` with 48 busy loops beside it | red 3 of 3 | **green 3 of 3** |
| Red by chance | one | **three**: `phone.test.ts` (mended), and the speed part twice, green when repeated |
| `step9` waits for one word | more than 13 hours | **more than 15 hours** |

**The LEAD's three beliefs:** (1) The queue: not true any more. (2) True: one word. (3) Not true any more.

## Done

- **`build/issue-96` e811b0cf** holds all that waits, #96 (proposal 045) and the mended `phone.test.ts`. Green: check 51576234707, evaluation sets 51576237911, web 51576243998 (speed at the second try), Android 51576246812, syncing 51576249717, all on e203adb5; engine 51578763071 on 7f9a9294. Above it only the limit of the Mac.
- **A planted fault that proved nothing** is a real one now (`breaks.mjs`, "a move is silent about the days that stay").
- **A lost Mac is given up after 30 minutes and not after 48:** `build/faster` cd937b52, one line of `engine.yml`. When a Mac dies, no limit of a step counts any more, only that of the job. It saves up to 18 minutes each time. It merges with `issue-86h` and `issue-96` without a clash. `npm run quick` is green; the limit itself has not been seen at work, because a dead Mac cannot be ordered.
- **The owner is told by a notification** that `step9` waits, instead of a further reminder on the board.
- Looked up again: all six kinds of runs are green on c41b5d8b (Android at the second try), and it is a fast-forward of `build/step9`.

## The critical path to the first testers

1. One word of the LEAD: `git push origin c41b5d8b:refs/heads/build/step9`.
2. After it, in one line, each holding the one before: `issue-95` 4fa45643 (six of six green), `issue-86h` a55c7b20, `issue-96` e811b0cf (green, see above). The last one alone brings all of them.
3. The private mend: the LEAD says who reads it and where it goes in.
4. The security reviewer looks at it. No invite while a critical, high or medium finding is open.
5. #86 rows 46 and 47, then 48, 45, 41, 42; #95 rows a, e, f, g; #96 rows a to f; #84, #79.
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
| "One said as the day appears" is at its limit: 2.6 to 3.3 of 3 seconds on a fair machine. It counts before `main` | 09:43 | nobody yet |

`phone.test.ts` is off this list: mended on `issue-96` (e2b40a54).

## Learned

- Five readings of one change found something each time, mostly in the mend before. Money and days deserve a reader for each mend, and one that knows its earlier lives is done in a minute or two.
- A planted fault that does not parse counts as caught where its file is loaded late.

**What this machine may not do:** nothing was refused. Not tried: a phone, a real model.
