# The unblocker's page

24 December, 00:15 UTC. Round 25, 23:05 to 00:15. A session that began at 00:05 works beside this one, on `build/issue-86` (rows 4 to 7).

## Measures

| | Round 24 | Round 25 |
| --- | --- | --- |
| Runs waiting when I looked | none | none; with two branches asked for at once, 6 waited |
| All six kinds of runs, asked for until the last first result | not asked for | **18 min** (23:37 to 23:55), 35 with the three parts that ran again |
| Branches that waited to be tested together | 4, each alone | **one commit, tested** |
| Teams that pushed or posted since 17:08 | none | **none** |

**The LEAD's three beliefs:** (1) The queue: not true any more. (2) and (3): true for reading and for one word, and those wait for teams that are away.

## Done

- **`trial/step9-ready` 266d38ec: all six kinds of runs are green on it.** In it: `step9` 01f4c808, `medicine-stops` 60434d03, `statements-first`, `choose-day`, `first-start`, #85. Check 51465062351, evaluation sets 51465065482, engine with the Mac 51465068480, web 51465071471, Android 51465074942, syncing 51465078546. Three parts were green only at the second try, see below.
- **#86, rows 1 to 3** are mended. An independent reader found six new faults in my first version; those are mended too, and so are two older ones. Eight planted faults, all noticed.
- **#85** was the app: words typed after a send could be put away before the sentence itself. Mended, `build/issue-85`.

## Learned

- **Let somebody else attack a mend about medicines before it is called done.** My tests were green, and "Move it to 9 am and 8 pm" lost an hour. It took the reader three minutes.
- **`wish` cannot join yet, and this page said that it could.** It changes the reader's instructions, and 1,275 recorded answers are stale. Recording is a paid run, for M1.
- Branches that fit alone can be too large together: 5 bytes over, for the answers about a dose. Mended by taking out a check that could never be true. That file and "what stops a medicine" are nearly full.

## The three parts that were red first

- **Mac:** the simulator did not open a page seven times. The same step on `medicine-stops` 70b8db30 was red as "stands still"; with `first-start` in, the page says that it waited 10.3 s for the answer, and is green.
- **Android:** the 40 MB file was saved whole; only the command that clears it away failed.
- **Speed:** "one said as the day appears", 3.2 s of 3.0. Five versions, ten openings each on one machine: middle 2.5 to 3.0 s, and no branch stands out. **The figure sits at its limit and will be red again by chance.** I changed no limit.

## The critical path to the first testers

1. One word of the LEAD on `trial/step9-ready` 266d38ec.
2. The security reviewer looks at it. No invite while a critical, high or medium finding is open.
3. #86, rows 4 to 11, and #84.
4. `wish`, after M1's recording: the clash with the medicines is solved on `trial/step9-all`, which has an older state of them.
5. `reminds` with `rings`, `right-person-9b`, `weigh3` after set thirteen; `later-lines` last.
6. The earlier finds played again, hunt 2, the saved life (#9).

## Chokes

| Choke | Since | With |
| --- | --- | --- |
| All team sessions stopped | 17:08 | the lead, the owner |
| `step9-ready`: C4's reading, O2's reading, a word each of W1 and U2 | 20:51 | the lead, instead of the four |
| Set thirteen is read and not named | 22:12 | the lead |
| `wish`: recorded answers | 21:52 | M1, a paid run |
| `right-person-9b` | 17:05 | C4 |
| `reminds` with `rings` | 15:30 | I1, three rows |

**What this machine may not do:** nothing was refused. Not tried: a phone, a real model, native readers for the new lines.
