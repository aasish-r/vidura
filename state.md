# The unblocker's page

24 December, 16:30 UTC. Round 39 (15:05 to 16:30, `issue-99`). Round 40 (16:05, `issue-86i`) is at work.

## Measures

| | Rounds 37 and 38 | Round 39 |
| --- | --- | --- |
| Runs waiting for a machine | for minutes only | **for minutes only**: web's machines came 7 seconds after they were asked for |
| Six kinds of runs on one commit | 18 minutes | **26 minutes** (15:33 to 15:59). Engine is the long one, all others were there after 18 |
| Red runs that were chance | not counted | **one engine run in four,** by one planted fault (missed 6 of 24, now 0 of 24). A second of the kind is with round 40 |
| Lives in which a salary under the employer's name goes wrong that was right before | | first version **674 of 4,000**, last **0**; on two devices **5 of 1,500** |
| `step9` waits for one word | more than 18 hours | **more than 19 hours** |

**The LEAD's three beliefs:** (1) The queue: not the choke. Red by chance costs more. (2) True: one word. (3) Not true any more.

## Done

- **`build/issue-99` 8f90c63c** holds all that waits. Check, web, Android, syncing and evaluation sets are green on cf091661; above that lies one test. Check is green on 8f90c63c. **Engine is red** by the second fault that hangs on chance.
- **#99 (proposal 048):** a salary printed under the employer's name is one salary. Only income, only statements. Rows a to e on the issue.
- **The red page test** of `issue-97` (`track.spec.ts`): cause named, mended, green in all four parts.
- A planted fault of #98 is tried both ways and no longer by chance.

## The critical path to the first testers

1. One word of the LEAD: `git push origin c41b5d8b:refs/heads/build/step9`.
2. After it, in one line, each holding the one before: `issue-95`, `issue-86h`, `issue-96` e811b0cf, `issue-97` 7cbe95ce, which holds `issue-79`, and then `issue-99` 8f90c63c.
3. The private mend: the LEAD says who reads it and where it goes in.
4. The security reviewer looks at it. No invite while a critical, high or medium finding is open.
5. #86 rows 46 and 47 (round 40), then 48, 45, 41, 42; #99 row a; #79 row a; #95 rows a, e, f, g; #96 rows a to f; #84.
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
| Planted faults of `both-said` that are noticed only by chance | 24 Dec 15:59 | round 40 |
| "One said as the day appears" is near its limit of 3 seconds | 24 Dec 09:43 | nobody yet |

## For the next round

- `issue-99` 8f90c63c with what round 40 adds is the base. Engine once on that.
- The rules for a paper are at 39,954 bytes of 40,000: what comes next there has to take something out first.

## Learned

- A test that lets chance choose who has the lower id proves its planted fault only sometimes. Count a fault as noticed after twenty tries, not after one.
- Say on the board which red run you take before you mend it: two rounds mended the same one within minutes.
- Adding a rule beside old ones: let the old ones decide first, unchanged, and give the new one only what is left. It took 674 wrong lives to none.
- Where two histories become one, do not copy the result over. Play both again, in order. Three patches failed at the same place.
- The best dice compare with a twin: the same steps in a life where the trouble cannot happen.
- A question that is asked more often must take the answers people type: "5 January" was no answer to "Which day?".
- A mend that asks more can also move what was right. Playing the same 1,500 sentences before and after found it both times; my own tests did not.

**What this machine may not do:** nothing was refused but `gh issue comment` (it needs GraphQL; `gh api` works). Not tried: a phone, a real model.
