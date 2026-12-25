# The unblocker's page

25 December, 00:05 UTC. Round 47 (23:05, `issue-86l`). Round 46 was 22:05, `issue-100p`; it wrote no page here, its close is on the board (23:17).

## Measures

| | Round 45 | Round 47 |
| --- | --- | --- |
| Web, from start to result | 13 minutes | 12 |
| Engine, from start to result | 30 minutes | 18 |
| Android | 14 minutes | 17, most of it waiting for a machine |
| All six kinds green | second try for some | **at the first try,** 18 minutes for all |
| `step9` waits for one word | more than 25 hours | **more than 27 hours** |
| Commits that nobody has joined | 205 | **214** on top of `step9` |

**The LEAD's three beliefs:** (1) The queue: not the choke. (2) True, and it is one word. (3) Not true any more: the page branches are long inside.

**The choke under the choke:** nobody joins.

## Done, on `build/issue-86l` 350452d6, a fast-forward of `issue-100p` be928ff8

- **#86 rows 66, 67, 68, 71,** and the tick on one device with "No" on the other.
- **#106 and #107.**
- An independent reader found an endless loop on two devices in the first version, before any run. Mended, with a test.

## Runs on 350452d6

Check, web with speed, engine with the Mac, Android, syncing and evaluation sets: all green, all on exactly that commit.

## The critical path to the first testers

1. One word of the LEAD: `git push origin c41b5d8b:refs/heads/build/step9`.
2. Then one commit that holds all the rest: **350452d6.** Not bb9cf526 and not 6e868489: each has a fault that makes extra tablets ring.
3. The private mend: the LEAD says who reads it and where it goes in.
4. The security reviewer looks at it. No invite while a critical, high or medium finding is open.
5. **#86 row 72:** "No" taken back leaves nothing that rings. One device. A decision first.
6. #102; what is left of #107, #106, #104 and #103; #99 row a; #79 row a; #95 rows a, e, f, g; #96 rows a to f; #84. The other rows of #86 and #100 wait until `step9` is joined.
7. `wish`, after M1's recording; `reminds` with `rings`, `right-person-9b`, `weigh3`; `later-lines` last.
8. The earlier finds played again, hunt 2, the saved life (#9).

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
| "One said as the day appears", at most 3 seconds, red by itself now and then: a ruling is asked for (post of 19:46) | 24 Dec 09:43 | the lead |
| The emulator's own launcher stops answering and covers the app: red without a fault of ours | 24 Dec 20:49 | the next round, if it comes again |
| The simulated iPhone: 13 minutes to start in round 45, and no answer at all once in round 46. Green at the next run, engine in 17 minutes | 24 Dec 22:15 | whoever has it a third time |

## For the next round

- Base: `build/issue-86l` 350452d6. Players: `try/putback`, `putback.ts` and the wider `pb3.ts` (it looks for silence too; `RAW=1`, `TR=1`).
- **No reading yet:** `sameMarks` after its last mends (`since-said.ts`), and `wordsEach` with its use in `resolve` (`turn.ts`).
- `both-said.test.ts` takes some two minutes by itself on four processors.

## Learned

- **Dice that end by a time limit say nothing about a life that never ends.** Mine were cut off without a word, and I counted the rest as good. Print each life before it is played, and read the exit code.
- What says "what should be" must write only what differs, over exactly the fields it compares.
- Do not edit the tree while its tests run: 50 false reds. Test a commit, in a folder of its own.
- A test whose clock moves with each look at it turns red by one look more. That was no fault of the app.

- **Look at the result of `quick` before the push, and not in the same command.** A planted fault had lost its line and I pushed it.
- Play the planted faults of every file that was touched, and not only the new ones: one had gone blunt and cost an engine run. It is the second round that writes this down.
- A test for a fault that a reader found, played for both devices and not for the one in the report, found another one that was silent.
- **Read the last form of the last round first.** It took one reader 14 minutes and found two faults that all six green runs had passed.
- When a mend covers what an older guard did, look by dice for the life that only the older one holds, before taking it out: there was one in 220, and it is the test now. Do it before the engine run: it cost one.
- A net that asks at everything it does not know asks too much. Try it with sentences picked to provoke it: 91 of 164 needless questions became 7.
- "Queued" over a run says nothing: its jobs were working. Look at the jobs.

- **An issue can have the cause the wrong way round.** #101 said that old words came back. They had never been replaced: the other device lacked them. Print what each side holds, step by step, before mending.
- A reader before the last run, twice this round: seven faults of mine that all my tests had passed. The second reading cost nine minutes beside the runs.
- A mend in the core reaches every Undo there is. Ask first whether the place that knows the answer can do it.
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
- A test that fails in one folder sixteen times and never in the other is no chance. Compare with the base before calling it that.
- When a mend covers what an older step did, take the older step out. The planted fault that goes unnoticed says which one.
