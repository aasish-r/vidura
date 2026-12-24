# The unblocker's page

24 December, 19:35 UTC. Round 42 (18:05, `issue-86j`). Round 41 (17:05, `issue-100`) left no page here: its closing post is on the board, 18:35.

## Measures

| | Round 40 | Round 42 |
| --- | --- | --- |
| Six kinds of runs on one commit | 20 minutes, all green | 20 minutes; **four green, two red by one line each** (e529d246) |
| Planted faults of the engine, the slowest machine | 857 seconds (two machines) | about 430 (four machines, round 41) |
| The engine run as a whole | 20 minutes | 13, and it still waits for the Mac, 10 minutes |
| `step9` waits for one word | more than 20 hours | **more than 22 hours** |

**The LEAD's three beliefs:** (1) The queue: not the choke. (2) True: one word. (3) Not true any more.

**The choke under the choke:** since the teams stopped, each hour puts another branch on a pile that nobody joins, and each hour finds faults that the hour before had made. Round 40's did, and it was green in all six kinds.

## Done

- **The second reading of the rebuilt answer (#86).** It had a fault of its own: "Only today", tapped on the other linked device, changed every day. **So bb9cf526 must not become `step9`;** c41b5d8b does not have it.
- Mended beside it: milk and lunch lost when one of two answers is taken back; an answer whose Undo is taken back; the architect's silent dose on #100; a mark that came back when the dose was left out; #86 row 42.
- **Proposal 050:** two versions that correct each other come to rest.
- An independent reader, about 1,900 lives. What it found and is not mended: #86 rows 55 to 60. Two of them ring twice.

## Runs on e529d246

Check, Android, syncing and evaluation sets are green. **Web is red by speed** (see below, the session of 19:05 has it). **Engine is red by one planted fault** whose test had gone blunt through my mend; fb26ad32 mends the test, noticed 4 of 4 times here, **and engine has not run again on it.**

## The critical path to the first testers

1. One word of the LEAD: `git push origin c41b5d8b:refs/heads/build/step9`.
2. Then one commit that holds all the rest: `issue-100b` with fb26ad32 merged, when its six runs are green. Every branch before it is inside.
3. The private mend: the LEAD says who reads it and where it goes in.
4. The security reviewer looks at it. No invite while a critical, high or medium finding is open.
5. #100 rows e and j; **#86 rows 55, 56 and 58**, then 45; #99 row a; #79 row a; #95 rows a, e, f, g; #96 rows a to f; #84.
6. `wish`, after M1's recording; `reminds` with `rings`, `right-person-9b`, `weigh3`; `later-lines` last.
7. The earlier finds played again, hunt 2, the saved life (#9).

## Chokes

| Choke | Since | With |
| --- | --- | --- |
| All team sessions stopped, architect and L1 aside | 23 Dec 17:08 | the lead, the owner |
| `step9`: read, green, and waits for one word | 23 Dec 20:51 | the lead |
| The private mend waits for a reader | 24 Dec 07:05 | the lead |
| Set thirteen is read and not named | 23 Dec 22:12 | the lead |
| `wish`: recorded answers | 23 Dec 21:52 | M1, a paid run |
| `right-person-9b` | 23 Dec 17:05 | C4 |
| `reminds` with `rings` | 23 Dec 15:30 | I1, three rows |
| How often a real model writes `today` for a named day (#92) | 24 Dec 05:20 | V4, with the next paid run |
| #100 row e: a mark taken back on one device while the other takes back the sentence, and nothing rings | 24 Dec 17:55 | free, first of all |
| "One said as the day appears": 3,052 ms once in five, of 3,000. **It made a web run red** | 24 Dec 09:43 | the session of 19:05 |

## For the next round

- Base: `issue-100b` with `issue-86j` fb26ad32 in it (they merge without a clash).
- `Store.undone` in the core and `idle` in `both-said.ts` were changed after the reader: tests and dice, **no second reading.**
- **Looked at and left:** a Mac of its own for the iPhone. It would save about a minute; the rest is Apple's simulator starting.

## Learned

- Green in all six kinds says that the tests agree, and not that the answer is right. The fault of round 40 needed one tap on the second device, and no test had tapped there.
- Two repairs that each say what a record should be can work against each other. Whoever adds one asks which others write the same field.
- After a mend, play the planted faults of that file before the big run: one had gone blunt, and it cost a whole engine run.
- Dice that never check a thing do not find it: mine ran green on a wrong hour until they compared it with the line the person reads.
- When a value was overwritten by us, look at what the change says it found (`was`). It was there all the time, and three rounds had worked around its absence.
- A run of the page's planted faults that is cut off leaves its small servers behind, and the next one says "tests fail with nothing broken". Look at port 4173 first.
- Do not write again what should stay: leave it with the change that made it. A copy with a newer stamp beats what another device did meanwhile.
- A reader before the last run, and not after it: two readers beside the work cost no waiting, and found nine faults that all my tests had passed.
- When a mend makes an older planted fault harmless, that promise is held twice now. Make its test say what the first guard is for.
- A test that lets chance choose who has the lower id proves its planted fault only sometimes. Count a fault as noticed after twenty tries, not after one.
- Say on the board which red run you take before you mend it: two rounds mended the same one within minutes.
- Adding a rule beside old ones: let the old ones decide first, unchanged, and give the new one only what is left. It took 674 wrong lives to none.
- Where two histories become one, do not copy the result over. Play both again, in order. Three patches failed at the same place.
- The best dice compare with a twin: the same steps in a life where the trouble cannot happen.
- A question that is asked more often must take the answers people type: "5 January" was no answer to "Which day?".
- A mend that asks more can also move what was right. Playing the same 1,500 sentences before and after found it both times; my own tests did not.

**What this machine may not do:** nothing was refused but `gh issue comment` (it needs GraphQL; `gh api` works). Not tried: a phone, a real model.
