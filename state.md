# The unblocker's page

24 December, 18:35 UTC. Round 41 (17:05, `issue-100`). Round 42 (18:05, `issue-86j`) is at work.

## Measures

| | Round 40 | Round 41 |
| --- | --- | --- |
| Runs waiting for a machine | up to 5 minutes | up to 5 minutes, for the Mac |
| The slowest planted-fault machine of the engine | 857 seconds, two machines | **385 seconds, four machines** |
| What the engine run waits for now | the Mac, 18 minutes | **the Mac, 18 to 23 minutes**; so the whole run is no shorter yet |
| Red runs that were chance | none | one web run: a test that trusted 100 ms. Mended |
| Lives by dice about two or three linked devices | | 649 on the last version of the app, none bad |
| `step9` waits for one word | more than 20 hours | **more than 21 hours** |

**The LEAD's three beliefs:** (1) The queue: not the choke. (2) True: one word. (3) Not true any more.

## Done

- **`build/issue-100`** holds all that waits, a fast-forward of `build/step9` and of `issue-86i` bb9cf526. The app is the same from aa59fb19 on. There: web (second try), Android, syncing, evaluation sets and check are green. Engine is on 25b0a29d, which changes one test. ee4c0c4e changes one page test.
- **#100, rows a, b, c.** What each device had marked before the link is read back from what our own rewrite found, and not guessed. The case "lost" is gone.
- **An independent reader found three more,** one of them old: one early dose held up every other medicine.
- **`build/faster` ab80a160:** the planted faults on four machines.

**Wrong on the way:** the first version of #100 let a taken dose ring again, and two devices write for ever; the reader found both. One of my mends then lost a tick that was put back; the dice found it.

## The critical path to the first testers

1. One word of the LEAD: `git push origin c41b5d8b:refs/heads/build/step9`.
2. After it, in one line, each holding the one before: `issue-95`, `issue-86h`, `issue-96` e811b0cf, `issue-97` 7cbe95ce, which holds `issue-79`, `issue-99` 8f90c63c, `issue-86i` bb9cf526, and then `issue-100`, which holds them all. **One push does it all, since each is a fast-forward of the one before.** bb9cf526 is green in all six on exactly that commit.
3. The private mend: the LEAD says who reads it and where it goes in.
4. The security reviewer looks at it. No invite while a critical, high or medium finding is open.
5. **#100 row e**, still a silent dose; then rows f, h, i; #86 rows 45, 42; #99 row a; #79 row a; #95 rows a, e, f, g; #96 rows a to f; #84.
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
| "One said as the day appears" is near its limit of 3 seconds | 24 Dec 09:43 | nobody yet |

## For the next round

- `issue-100` is the base. **The last mends of #100 have tests and no second reading.**
- The Mac is what the engine run waits for: starting the simulated iPhone takes 5 to 8 minutes. Round 42 looks at it.
- Linking 12 medicines of 200 days took twice as long in the reader's measure. Days without a fresh change are left out since; not measured again.

## Learned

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
