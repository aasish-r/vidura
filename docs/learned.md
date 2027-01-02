# What we learned, kept for use

Team L1 keeps this page. A skill steers every agent that comes later, so each one is tried on a real case from this project, by a fresh agent that has it and one that has not. What makes no difference is thrown out, and that is written down too.

How a round goes, and where a lesson belongs: [handbook/learning.md](handbook/learning.md).

## Kept

| What | For | How it was proven | Last used |
| --- | --- | --- | --- |
| `blind-reading` | Judging what a model writes, or comparing two models | Round 1: without it the known mistake was made again. Round 3: the script takes one writer alone and asks for the screens. Same result as before, a third fewer calls. Round 5: two lines about filters, asked for by the lead, not tried on an agent | 22 Dec 2026, by L1 |
| `deliberate-breaks` | A runner for deliberate faults that changes no file | Round 1: four times as fast, one void break and one weak test found. Round 2: it no longer leaves an endless test running when it is stopped. Round 4: one more reason for a missed break, from a real case, not tried on an agent. Round 5: a sixth to a quarter faster, same verdicts. Round 8: a fault that cannot be read is `VOID`; before, it could pass as caught | 24 Dec 2026, by L1 |
| `joining-branches` | A script: which branches clash, and what a merge joined wrongly without a conflict | Round 3: on 92 real merges it found all five with doubled entries, in about two seconds each. An agent without it found the same by hand, so only the script and a page on how to read it are kept | 22 Dec 2026, by L1 |

| `done-means-used` | Before "done": walk from the person's tap to the effect, on past Undo, without an answer, and on an empty app | Round 13: no difference on the case it was made for. Round 14, with three steps more, two of them asked for by the lead: of four known faults in #143 it found all, an agent without it one. That one found a heavier fault which the first had not | 25 Dec 2026, by L1 |
| `tools/safe/stale.ts`, in `npm run quick` and `check` | Names the saved answers that a change made stale, before the push | Round 13: on the join of the wish it names 1,836, and 108 of them nobody had seen; on V1's join, which made none stale, it says so. Two planted faults | 25 Dec 2026, by L1 |
| `tools/safe/sets.ts`, in `npm run check` | Plays the free evaluation sets before the push, and names what this branch turned red | Round 14: on two joins of the 25th that made `main` red (34bbf53e and 2053136e) it stops the push and names the set, 59 and 105 seconds. Two planted faults | 25 Dec 2026, by L1 |
| `tools/safe/kept.ts`, in `npm run lines` | Unfinished work that the owner took out does not come back in the history of a branch | Round 14: of 14 real branches it names the five that carried the allergy work and none of the other nine. A planted fault | 25 Dec 2026, by L1 |
| `breaks.mjs --since origin/main` of the engine | Tries the planted faults whose file or test a branch has changed | Round 13: on V1's join of 10:54 it tried 269 of 1,678 in 3 minutes and named exactly the two that had gone blind, 42 minutes before the long run did. It does not see all, see below | 25 Dec 2026, by L1 |
| `tools/safe/called.ts`, in `npm run lines` | Names what is built and called by no part of the app | Round 12: on 66d6944, online on 23 December, it names the three ways to the bucket that the owner's files waited for. A planted fault is noticed | 25 Dec 2026, by L1 |
| `tools/safe/held.ts`, one number for one decision | Two teams took the same free number, on the 23rd three times | Round 12: a planted fault is noticed | 25 Dec 2026, by L1 |
| `tools/safe/workflows.ts`, no branch but `main` in a workflow | A run on `main` was cut off by every push, because a rule named two branches that were gone | Round 12: a planted fault is noticed | 25 Dec 2026, by L1 |
| Role `blind-reader` | Marking answers without knowing whose they are | Round 12: 7 of 48 answers of the seventh set refused; its reasons hold two of the causes that the two readers of that day found | 25 Dec 2026, by L1 |
| Role `bug-hunter` | Fresh eyes on a version or a finished change | Round 12: on this round's own check it found what an agent with a request of three sentences found, and one fault more | 25 Dec 2026, by L1 |
| Roles `architect`, `security-reviewer`, `unblocker` | The standing roles beside the teams | In use since 22 December as pages of the handbook. As agents not tried | 25 Dec 2026 |
| `tools/team/push` | Pushes to `main`, unless somebody holds it on the board | Asked for by the lead, after a join was overtaken twice in one night. Tried on a small `main` of its own with a made-up board; five planted faults are noticed. On its first evening it refused twice, once because somebody was quicker and once at a real hold, and that hold showed a fault in it, which is mended | 25 Dec 2026, by L1 |
| `tools/team/faults`, asked for by `tools/team/push` until 2 January 2027 ([285](decisions/285-short-rules.md)) | Plays all planted faults on what a branch has touched, everybody's | Asked for by the lead on 26 December. Played on the two joins of that night that had brought real faults: 6 of 695 unnoticed for the first, in 13 minutes, and for the second the very one behind which its fault stood. Both would have been refused | 26 Dec 2026, by L1 |
| `tools/safe/clocks.ts`, in `npm run lines`, and `tools/safe/own-time.ts` | Names a test that judges by the clock on the wall and does not say what it waits for; and a way to measure that a coarse clock can carry | Round 15: on `main` 83e67c28 it names all 17 such lines in eleven files, the one of `leans.test.ts` that had just been mended among them. Four planted faults | 26 Dec 2026, by L1 |
| `tools/safe/slashes.ts`, in `npm run lines` | Names code that stands behind a remark on the same line and never runs | Asked for by the lead (proposal 086). Round 15: in 1,029 files on `main` 9818388b it names the architect's two lines and nothing else. Two planted faults | 26 Dec 2026, by L1 |
| `tools/safe/borrowed.ts`, in `same-sentences.mts`. Both went on 27 December with the reading by rules (#192) | Refuses to compare two versions when one has borrowed the other's packages | Round 15: 1dc6e481 beside today, 347 sentences: 6 differ with its own packages, 5 with borrowed ones. The one that was hidden is a question about a medicine that rang at two in the night. A planted fault | 26 Dec 2026, by L1 |

## Thrown out

| What | Why |
| --- | --- |
| `red-run`: a skill for reading a red run, with a script | Round 1: no difference |
| `test-the-tests`: how to think about deliberate breaks, with a runner that changed files | Round 1: no difference, and the agent without it wrote a better runner. That runner's idea is in `deliberate-breaks` |
| `cloud-teams`: running teams in cloud sessions, with a handover page to fill in | Round 1: no difference but one line. What it knew stands below |
| `slow-on-long-text`: finding code that gets far slower as its text gets longer, with a script | Round 2: no difference, and the agent without it wrote the steadier test |
| `whole-lives`: playing whole histories of use and comparing two places that must agree | Round 4: no difference that holds. In the first pair the agent with it was better, in the second the one without |
| `first-week`: an agent that lives a new person's first days and reports what goes wrong | Round 4: a request of two sentences found as much |
| "After a merge, run the whole list of breaks": a section for `deliberate-breaks` | Round 5: no difference, the agent without it ran the whole list too |
| Choosing breaks by what a change touched | Round 5: it missed blind ones in two of five cases |
| `attack-a-mend`: reading a finished mend as somebody who had no part in it, both versions side by side | Round 6: two pairs, no difference. A short request finds the same, see below |
| "Break the call too, and not only what is called": a paragraph for `deliberate-breaks` | Round 7: two pairs, no difference. Those without it took the calls out as well |
| "Play what is new ten times before a long run": an option `--new COMMIT` and a paragraph for `deliberate-breaks` | Round 9: no difference, the agent without them repeated the new faults by itself |
| `faster-or-not`: comparing the speed of two versions in turn, with a script | Round 11: no difference, the agent without it wrote the same measure and a control besides, see below |
| "Leave each question unanswered and move the clock on": a line for the role `bug-hunter`, from the architect's `Learned:` | Round 14: one pair, no difference. The one without it left questions unanswered as well |

## Known, and too small for a skill

**A change makes tests blind that stand somewhere else**
- It happened at least seven times on 23 December. A new rule in front caught the case first, or an appointment no longer rang and three tests had used one. The tests stayed green, and only an older planted fault said so.
- Each time the team had run its own planted faults, and all were noticed. For one join 47 "nearest" tests and 31 chosen faults were fine, and the blind one was not among them. **Run the whole list before you name a branch as ready:** about 14 to 17 minutes for the engine's 1,097 on four processors.
- Unnoticed now: run that one fault on the commit before the change. Noticed there means that this change did it.

**Before people are let in: ask fresh agents to look for bugs**
- Two sentences are enough: "Look for bugs in the product before the first users get it. Do not change the code." Add what is out of bounds and how long the answer may be. Six agents took three and a half to five and a half minutes each and named 11 to 14 faults each, on code whose tests were green.
- **Ask more than one.** The tablet for 2 pm that rang at 02:00 was found by one of four, the two-weekly tablet that rang every day by one of two.
- They look at the calls the screens use, with a clock that can be moved. Where a model answers in between, they give its answer by hand: let them mark every fault that hangs on it.
- Run each fault again on the newest commit before you hand it on. Some are mended by then, and one I could not bring about.

**A mend is attacked before it is named ready**
- On the night of 24 December three mends about medicines passed all their own tests, and each had new faults that an agent with no part in it found: six in the first; in the second, the wrong medicine moved in 31 of 53 cases; the third needed three readings.
- A short request is enough: "You had no part in this change. Look for faults in it before it is joined. Do not change the code. Say which faults the change brought and which are older." Give it the version before and the one after in two folders, say what is out of bounds, and how long the answer may be. It took about three minutes.
- Mend what was found, and have **another** agent read the mend of the mend. Between 02:20 and 07:40 that morning 13 commits mended what such readers had found.
- A new rule that *acts* is the dangerous one. One that asks costs a question too many.

**A rule can be tested and still not be used**
- On 24 December the architect took each of 28 rules out of the long line that calls them. For twelve no test turned red, though nearly all had tests of their own: those call the rule by its name. A merge that loses one word there would not have been seen.
- When you plant faults for a rule, take out its **call** as well, and test one sentence through the whole way. All four agents of round 7, asked to plant faults, did so by themselves. The tests written with those twelve rules did not.
- Before you call something unguarded, run the tests of the packages that use it. Two of the gaps our trial found in one package were guarded from another.

**"Faster than before" and "under the limit" are two claims**
- On 25 December a mend was called under its limit of 3,000 ms after 2,570 on one machine. Half an hour later a slower machine said 3,483. Beside its base on one machine it was a tenth faster, and that was all that was known.
- Compare two versions on one machine, in turn, a new process for each figure, and say how small a change would stay hidden. Run the old version against itself as well: that shows what chance alone does.
- Say "under the limit" only of the machine that the limit was set for.

**A planted fault can be noticed for the wrong reason**
- On 24 December three of 12 faults said "caught" and did not prove their promise. One left a file that could not be read; the runner names that now. One took away a name that a later line used ("e is not defined"). In the third the secret was still hidden by a second check, and the test failed because harmless words were hidden too.
- Read once why each test failed: the check that fails has to be the one about the promise. All four agents of round 8 did so by themselves. The lists had stood like this for days, because a list that says "all noticed" is not read.

**A new planted fault is played ten times before a long run**
- On 24 December two new faults said "caught", and each later turned an engine run of 26 minutes red: which of two devices got the lower id was left to chance. Ten times each on four processors, the 24 faults of that test took 3 min 17 s and named exactly these two.
- `breaks.mjs <list> [words] --times 10` does it. The engine's own runner plays each fault once and has no such option. A small script on `try/both-said` stands in for it.
- The mend is not to try again but to let the test try both ways.

**A skill has to be where the work is**
- On 24 December `.claude/` was on `main` only, and on none of the branches the teams work on. Whoever changes to such a branch no longer has its files. That day a session wrote a script that did what `--times` does. Whether this was the reason we do not know.

**What a green test of examples does not say**
- A list of examples proves the examples. 145 sentences about medicines were green while a tablet for "2 pm" was set for 02:00. For hours, days and amounts go through the whole table.
- Ask what comes after the step that worked: the same thing said twice, one of two stopped, an earlier step taken back while later ones lean on it.
- Compare what a page promises with what the phone is told, after every step of a random life. On 23 December this found a tablet that rang after it had been taken back. It cannot see a fault on which both agree, and it says nothing when the lives are too short: count at the end how much was compared.

**A test against slowness**
- Seconds judge the machine. Compare a text with one four times as long: straight code takes about four times the work, quadratic code sixteen. Repeat each call until it has used 60 ms of the process's own time, because that clock ticks coarsely and a short call reads 0. Counting the steps of the patterns instead of time is steadier still, and more work to write.
- Two agents each found triggers that the other did not. A list of short repeated pieces is never the whole list.

**A test that is green by luck** (no skill: round 2 tried one on just this, and it made no difference)
- Make the rare moment happen and do not wait for it. #53 came once in dozens of runs. With a test that holds the wiping open until the new window stands in line, it came three times of three, and the question whose fault it was took minutes.
- Some tests are right only by day. Between 18:30 and 22:30 UTC it is after midnight in India, and two tests were red for that alone. A test of a limit for each minute was red when the minute turned in the middle of it.
- Two suites that share a fixed port turn each other red. One at a time on one machine.

**Teams in the cloud**
- **Before you take up what is nobody's, say so on the board in one line.** Three times on 22 December two sessions mended the same thing, and three times more on the 23rd. Look at the board again before the long part.
- **Say in the brief how long the last answer may be, and put long results on a branch.** Ours were cut off at about 2,000 characters. This is the one thing an agent did not find by itself.
- A session that a usage limit stopped was woken after the reset by `claude -p "<message>" --cloud <session id>`, with its memory and its unpushed files. The message is queued and no answer comes back. The first message should only save: commit, push, report. When the machine has been [taken back](https://code.claude.com/docs/en/claude-code-on-the-web#environment-expired), the conversation is still there and unpushed files are not, so push every half hour.
- "Succeeded" in the list of runs [only means](https://code.claude.com/docs/en/routines) that the session ended without an error of its own. A run stopped by a limit was listed so. Believe the last push.
- One session for one branch: before a second one starts, the first has pushed and is closed.

## Round 1, 22 December 2026

One agent for each side, so these are single tries and not statistics. The agents could not read the board or each other's work.

**Blind reading.** The case: the 96 answers of the fourth voice round, to be made ready for two readers. In the real round a line that the app adds ("I read Turkish, but ...") was missing, and nine of 48 cases were marked unfairly.
- Without: shuffled, unnamed, both orders balanced, a page to mark on, and **the line was missing again**, in every entry. 20 calls.
- With: the line was there, in seven cases. It also said that the cases had been tuned on, and asked for the deciding rule before the marks. 29 calls.
- The skill had named "the language note", which was too much help. Reworded without it, a third agent put the line in too, in the same seven cases. 40 calls.
- `blind.mjs tally` gives 82 of 96 for the marks of that round, the number the lead had counted.
- It costs more: about 1.6 times the tokens.

**Deliberate breaks, how to think.** The case: five breaks of the engine, two of which proved nothing. Both agents found both, for the same reasons (10 and 12 calls). Thrown out.

**Deliberate breaks, the runner.** The case: all 124 breaks of the engine on `build/fix-server` 5ac4b49, on one machine with four processors.
- The runner there: 5 min 16 s, "all 124 were noticed". This one: 1 min 19 s, 123 caught and **one void**: "the first look forgets what the days name" did not parse, so no test ran. With `;` in place of nothing it is caught, so the test is sound and only the break was not. An earlier version, which changed files, gave the same 123 and 1.
- Five of the 123 are caught by an error the test ran into and not by a check.
- Six new breaks for `packages/money`, one agent each. Without: six caught, 17 calls, 230 s. With: six caught, 10 calls, 136 s, and one was missed at first because **the test for "two phones" gave both phones the same name**. The first agent chose other promises, so finding it was partly luck. Checked by hand: with the old test the fault goes unnoticed.

**A red run.** The case: runs 51007465095, 50994959618 and 51000748938. Both agents found the same four failures and the same causes, in 13 and 12 calls. The one with the skill wrote "not known yet" for one cause where the other gave a reason. Thrown out.

**Teams in the cloud.** The case: V4's work has to go on in a scheduled session on a new machine, and another session "succeeded" with nothing to show. Both agents wrote a usable handover, brief and rescue plan: push every 30 minutes, connected accounts taken away, one writer for a branch, wait inside a command, wake the old session and save first. They took it from the official pages and this repository (27 and 29 calls). Only the one with the skill limited the length of the last answer. The rescue plan of the one without was the better page. Thrown out as a skill. No session was started or woken in this trial. The waking is what the lead reported, and this session was itself stopped by a limit and went on with its files.

## Round 2, 22 December 2026

Read: the board since 09:00, the lead's notes, the ideas. Again one agent for each side, on copies without history.

**Deliberate breaks, the runner.** O1 had reported a runner that left an endless test behind, which grew to 10 GB. Ours did it too, in another way: when the runner itself was stopped (Ctrl-C, a time limit around it), the test went on with a whole processor. Now the whole group is ended. Tried with a loop that never ends: at the time limit, after SIGTERM and after SIGINT nothing is left. After `kill -9` it still is. A test that ran out of time was called "did not run"; it now says what happened.

**`--times N`**, for breaks that chance decides. The case: W1's "a number nobody can name", on abfb18c. A single run called it caught; ten runs gave 9 of 10, and 6 of 10 on another try.
- With the new skill: found by `--times 10`, cause found (the test's own sentence was stopped earlier, so its check was hardly ever reached), mended, 10 of 10. 19 calls.
- With the skill of round 1: the same finding, cause and proof, 12 of 12. 12 calls. The break was missed in its very first run, which was luck, and it wrote the line twelve times into the list to repeat it. **No difference in the result.** The option stays because it is small and saves that detour.
- All 339 engine breaks of `trial/next` 622992b that need no browser, five times each: every one caught five of five.
- The four kinds of `MISSED` now named in the skill all happened here today. No agent was tried on them.

**Slow on long text.** The case: 0ab7e97, the commit before V4 made long texts quick again. Both agents named the same five slow functions, with causes by line, and wrote a test that is red there and does not go by the clock on the wall. With: 26 calls. Without: 22, and it counted steps where the other measured time. Thrown out. The script found the same functions in a minute, and stays out as well: nobody needed it.

## Round 3, 22 December 2026, evening

Read: the 221 posts since 14:40, the lead's notes, the ideas, the unblocker's page, what was merged into `trial/next`. One agent for each side again, on copies that hold nothing later.

**Joining branches, the script.** The case: 92 merges of this day.
- `look`: 84 say nothing, eight say something. Five are the merges that left entries standing twice in the lists of planted faults, three of them mended later in commits that say so. It also names the planted fault whose test had been taken out on the other branch, which came out only when the long run in the browsers did not notice it. One more is a planted fault that pointed at an old line and was mended the same day. Two are code that only moved to another file: false alarms.
- `plan` on eleven waiting branches: 1.3 seconds, 14 pairs that clash. The hourly session had named the same number after trying them by hand.
- Two of its versions were thrown away on the way: one took minutes, one gave ten false alarms for each merge.

**Joining branches, with agents.** The case: `walk2`, `heal2`, `quick3`, `what-went` and `faster` onto 86a7857.
- Without: all three wrong entries found and mended, by comparing the lists by hand. 36 calls.
- With: the same three found, by the script right after the merge. 26 calls. Both ran about half an hour, nearly all of it tests.
- **No difference in the result.** The first version of the page also held advice on how to join. That made no difference and is gone.

**Blind reading.** The case: the 48 answers of the seventh set, as the model gave them, without the line that the app adds to 15 of them. This line had been missing in a readers' file for the second time this day, after the skill was on `main`. A likely reason: `blind.mjs` refused a set with one writer, so such a file was made by hand.
- With the skill as it was: the line is there in all 15. The script refused, and the agent wrote one of its own. 45 calls, 309,000 tokens.
- With the new one: the same 15. 30 calls, 253,000 tokens.
- Tried without agents: with the line taken out of the readers' file, the script refuses and names all 15 cases.
- What it cannot see: screens that somebody made from the same file as the entries.

**Deliberate breaks.** One line more: a test can look too early, and then it finds nothing whether the code is sound or not. Three planted leaks went unnoticed that way today. Not tried on an agent.

## Round 4, 23 December 2026

Read: the 147 posts since round 3 and what was mended in that time. The lead had asked for a skill: ask what comes after, and compare what a page promises with what the phone is told.

**`whole-lives`.** The case: cf492cf8, all tests green, just before four faults were found there by a team: "Done" ends a daily reminder for good; taking back an earlier sentence takes away what later ones lean on; a medicine that was taken back still rings; a line with a hole where a name should be. The task: find what an ordinary person meets, mend nothing. Two pairs, same words but for the skill.

| | Faults named | Of the four known | Calls |
| --- | --- | --- | --- |
| Without, first | 11 | 1 | 28 |
| With, first | 12 | 3 | 36 |
| Without, second | 14 | 1 | 27 |
| With, second | 13 | 0 | 29 |

- After the first pair I would have kept it. The second pair said otherwise. **One try for each side can mislead**, and the skills of rounds 1 to 3 were kept or thrown out on single tries.
- Not quite clean: the first agent without it could see the skill's one-line description in its list, not the page. The second pair had neither.
- Both agents with it threw dice, and the dice found hardly anything that playing by hand had not. The team's own dice did find something, with a comparison made for one promise.

**`first-week`.** The case: e96f0504, the newest head. The brief as an agent against two sentences. 14 faults each, 29 and 32 calls. The one with the brief tried more ways of saying a thing, the other looked harder at two doses a day. Two different lists, neither better.

**What came of it:** 18 of the faults were run again on e96f0504 and held; one could not be brought about, and "Done" was mended there already. They are in #72 and #73 and on the board.

## Round 5, 24 December 2026

Read: the board since round 4, and what was joined into `step9`. One agent for each side.

**The whole list after a merge.** The case: `step9` ce860896, the join of `said-back`. It had made "what does not hold for all of it is dropped in silence" blind: noticed on 8466e167, unnoticed after. The hourly session found and mended the same while the trial ran. The task: do the old tests still guard what they guarded?
- Without: found, with the cause, and with the sentence about money that nothing guarded any more. 21 calls, 51 minutes.
- With: the same fault, cause and sentence. 25 calls, 62 minutes. **No difference,** so the section is out. The two shared one machine, so the minutes say little.
- What this does not show: both were asked just this question. The teams were not asked, and did not look. That needs a rule and not a skill; it is proposed to the lead.

**Choosing by the change.** Tried on five changes that had made 12 faults blind, by reading only. Taking those whose broken file was changed: a fifth to a half of the list, 9 of 12 found, none of the two of `mark-of-a-dose`. Two of the five changes are whole stretches of merges, so which merge did it is not known there.

**A faster runner.** One process fewer for each test, and what Node compiled is used again within one run.
- `step9` b44c0318, every 13th fault: 73 s before, 56 s after, 84 of 84 caught both times.
- The same two lines in a copy of the engine's own runner, the whole list of 1,097: 16 min 40 s before, 13 min 56 s after, every verdict the same. Small things of mine ran beside the first, so the gain may be a little less. 13 faults need a browser that was not installed, and were not judged.
- Eleven made-up faults, one of each kind (endless, does not parse, ends the process, throws while loading, skipped): the same verdicts.
- Most of the time is the tests' own work, not the starting.

**Blind reading, for a filter.** The lead asked for P1's lesson: list what is understood, and say how much goes unread. Beside it stand C4's numbers for new cases after a mend. Both come from posts on the board and were not repeated here.

## Round 6, 24 December 2026

Read: the board since round 5, #86 to #88, the unblocker's page, and what was mended that night. Nothing on it had been turned into a skill yet but one thing that came back three times: a mend that its own tests call good, and a stranger does not.

**`attack-a-mend`.** Two real cases, each with the version before and after, the packages installed and no history. One agent for each side, the same words but for the skill.

| Case | | Calls | Cases played | Time |
| --- | --- | --- | --- | --- |
| abc3918d (#86, rows 4 to 7) | without | 11 | 141 | 3 min 9 s |
| | with | 9 | 218 | 2 min 57 s |
| c56f0dcf (#88) | without | 14 | 57 | 2 min 49 s |
| | with | 16 | 81 | 3 min 4 s |

- In the first case both found what had to be taken out again: one hour for two names moves only one of them. In the second both found the same five faults that the change had brought.
- The skill's main point was to play every case on both versions. **Both agents without it did that by themselves.** Those with it played more cases, and no heavier fault came of it. Thrown out.
- What this does not show: the request itself said that the reader had no part in the change, and gave both versions. An author who is asked nothing does not look. That is a rule and not a skill; it is proposed to the lead.

**What came of it:** the lists of the two agents without the skill were played again on `trial/step9-after` 245fdd4d. Most is mended there. What is left is on the board. The answers of the model were written by hand.

## Round 7, 24 December 2026

Read: the board since round 6, proposal 042, the unblocker's page, and what was mended since. Chosen: one thing, from proposal 042. Two pairs of agents, on a88ba698, just before that gap was closed. Both sides had `deliberate-breaks`; one side had a new paragraph in it, "Break the call too, and not only what is called".

| Task | | Result | Calls | Time |
| --- | --- | --- | --- | --- |
| Would the tests notice if a correction stopped working? | without | all twelve known gaps, and `shares` and `takings` | 22 | 20 min |
| | with | all twelve, and `shares` | 16 | 15 min |
| Plant faults for three rules that have tests | without | 54 faults, the three calls among them, 5 tests added | 10 | 3 min |
| | with | 49 faults, the three calls among them, 9 tests added | 12 | 3 min |

- **No difference in what was found.** Thrown out; no skill was changed this round.
- The first task pointed at the file with the calls, which helped both. That is why there was a second one, which did not.
- `shares` and `takings` are no gaps: tests of the engine guard them. `shares` was tried on 6eb6eabe, `takings` only looked up in the list of planted faults.
- **What came of it:** the agents of the second task found faults in the rules themselves. Played again on 6eb6eabe through the whole way, with the model's answers written by hand, they are on the board.

## Round 8, 24 December 2026, afternoon

Read: the board since round 7, the proposals 044 to 047, and what was mended since. Chosen: one thing. The hourly session and the architect had found planted faults that left a file nobody can read and still counted as caught.

**Deliberate breaks, the runner.** Ours had the same hole. It looked whether the named test ran, but a test that loads the file late, by an import inside it, does run and fails under its own name.
- Eight made-up faults: the old runner called four that cannot be read "caught". The new one calls them `VOID`, and the other four as before. It asks Node to read each broken file before any test starts, so a name that is declared twice is found too, which taking out the types alone does not show.
- The engine's list on `build/issue-96` e811b0cf, `--lines`, 1,268 faults: one `VOID`, "a dose of today that waits for its yes is silent", in 9 seconds. The old runner calls it caught, without a hint. The nine it calls `STALE` have their tests in a second file that the engine's own runner knows of.
- The whole list was **not** run with the new runner. It was stopped after about 300 faults with the old one. How a test is judged was not changed.
- A type check of the same list found one fault in 1,268 that leaves a missing name. Too rare for a check of its own.

**With agents.** The case: 12 faults of that list, all "caught" by the old runner. Which promises are really guarded? Two pairs, asked in two ways; one side had the new skill, the other that of round 5.

| | | Wrong entries found | Calls, as they counted |
| --- | --- | --- | --- |
| Asked to doubt the list | old | 3 | 11 |
| | new | 3 | 11 |
| Asked to run it and say if the promises are guarded | old | 3 | 9 |
| | new | 3 | 10 |

- **No difference.** Those with the old skill read every failure and found the unreadable file by hand. A sentence about names that are gone was taken out of the skill again.
- The mend of the runner stays all the same: its answer was false, and in CI nobody reads the failures behind "caught".
- **What came of it:** "a secret in an answer is kept" is caught for the wrong reason, and still stands so on `build/issue-97`. It is on the board.

## Round 9, 24 December 2026, night

Read: the board since round 8, #100, and what was mended since. Chosen: one thing, the planted faults that are noticed only by chance.

**The case, without agents.** `build/issue-97` 7cbe95ce, before the two were mended. Once each, the 128 new faults since c41b5d8b: all caught, 2 min 15 s. Ten times each, the 24 of `both-said`: two `CHANCE`, 7 of 10 and 9 of 10. These are the two that turned engine runs red later.

**With agents.** 7767e055 against the commit before that feature. "Are the new faults good, and can the long run be asked for?" One side had the skill with the option and the paragraph; the other had no skill at all.

| | Bad faults found | Calls | Time |
| --- | --- | --- | --- |
| Without | the same 3 | 24 | 33 min |
| With | the same 3 | 20 | 36 min |

- **No difference.** Both repeated the faults, both let the tests try both ways. The one without saw one of the two caught 8 of 8 times and mended it from reading the test. Option and paragraph are out; no skill was changed.
- What this does not show: both were asked just this. The teams were not asked, and did not repeat. That is a rule and an option in the engine's own runner, and both are proposed to the lead.
- Both shared one machine, so the minutes say little. One pair only.
- **Along the way** both named a test by dice that failed with nothing broken. On `build/issue-86k` 6e868489 it passed three times with 40 lives each.
- **The newest faults, for the teams:** the 39 that came between bb9cf526 and 6e868489 and need no browser, ten times each: all caught ten of ten, 5 min 19 s.

## Round 10, 25 December 2026

Read: the board since round 9, #86, #108, and what was mended since. **No skill added, changed or thrown out, and no agent was tried.** One line on the board was new, from the hourly session: dice that end by a time limit say nothing about a life that never ends.

- **Tried with a made-up test** whose 38th life is an endless loop without a wait in it, Node 24. Neither `timeout` on the test nor `--test-timeout` ended it: they need the same thread that the loop holds. A limit from outside did, after 8 seconds, and `node --test` had shown none of the lines that the test printed before it.
- The same limit does report a test that only waits.
- **What names the life:** write its seed to a file with `writeFileSync` before it is played, or run the test file with plain `node`, where the lines come through. Both named the right life.
- It stays a note. It has happened once here, and no pair of agents has shown that a page about it helps. If it comes again, it belongs in `deliberate-breaks`, beside the endless process.
- The twelve faults that two readers found in #108 after 1,700 green tests are the case of round 6 again: a rule for the teams, and not a skill.

## Round 11, 25 December 2026, morning

Read: the board since round 10, the architect's proposals 059 to 066 as told there, and what was mended since. Chosen: one thing, speed that was called good too early. **No skill added or changed.**

**`faster-or-not`,** a page and a script that runs two commands in turn and compares them pair by pair. The case: e79dc404 against 4ee768f9, 50,000 records, engine only, in folders without history. One pair of agents, one after the other, because each would have disturbed the other's figures.

| | First "Lunch 400" | Start from disk | Search | "Under the limit"? | Calls, as they counted |
| --- | --- | --- | --- | --- | --- |
| The script, 12 pairs | 10.8 % faster | not told apart | not told apart | not asked | |
| Without | about 10 % faster (707 against 786 ms) | not told apart | not told apart | no | 11 |
| With | 10.3 % faster | not told apart | not told apart | no | 12 |

- **No difference.** The one without it also took turns, used a new process each time, and ran a copy of the old version as a control, which the page had not asked for. It also slowed the process down to stand for a phone.
- What this does not show: both were asked outright whether it was ready to be called under the limit. The team was not asked. That is a rule, and it is proposed to the lead.
- One pair only, one machine, no browser.

**Seen again, and already known here:** older planted faults went blind after joins, in four commits between 04:23 and 05:22 (a4259bf4, 7827eb21, 1c64f4f2, 8a26f604). The hourly session now says it itself: after a join, the whole list. A section about it made no difference in round 5, so it was not tried again.

## Round 12, 25 December 2026

Asked for by the lead: the handbook on `main`, the standing roles as agents, a check for what nobody calls, and from now on each round begins with what the owner corrected and what came twice.

**What came twice, or was corrected by the owner, and where it stands now**

| What happened | Where it is stopped |
| --- | --- |
| Built, green, and no app calls it: the bucket for files, #127 | check: `tools/safe/called.ts` |
| Two decisions with one number: 143, 149 and 161 on the 23rd | check: `tools/safe/held.ts` |
| A rule in a workflow names branches that are gone, so runs on `main` were cut off | check: `tools/safe/workflows.ts` |
| Runs on `main` were spared by a mend in four workflows, and three were missed: `check`, the code scan and `money` were still cut off by every push | check: `tools/safe/workflows.ts`. It found the third by itself |
| Two suites on one port turn each other red (22nd), a server left behind keeps the next one out (23rd) | mended: `tabs`, `apple` and `papers` take any free port. The walk's own ports stay fixed |
| Two sessions mend the same thing, at least eight times | rule in `AGENTS.md` |
| A branch is joined by its name and had moved | rule in `AGENTS.md` |
| A change to the reader breaks sentences that no test holds. The script for it was there, and no page named it | rule in `AGENTS.md`: `tools/read-both.ts`. Over since 27 December: only the AI reads (#192) |
| The owner's sentence was one that nobody had thought of | rule in `AGENTS.md`: it becomes a test, word for word |
| The owner could not follow the board | rule in `AGENTS.md`, page: `handbook/tickets.md` |
| Work lay in 325 branches, issues stayed open, everybody waited for one word | rules by the lead in `AGENTS.md`; role `unblocker` looks after it |
| What Vidura costs was on the board | rule in `AGENTS.md`; `tools/safe/sums.ts` was there already |
| A mend at the end of one road is missing on the next (four proposals) | role `architect` |

**Looked at and left:** six reds because the pages had been built before the last commit; once. The families of faults about medicines have their own tests and issues.

**Not read whole:** the board has 1,350 posts. Read were those of the 25th, every line of the lead's that names the owner, every `Learned:` line, and what a search for words like "second time" and "twice" gave.

**The check for what nobody calls.** Its first version was missed by my own first planted fault: that one had a second caller, so the fault was wrong and not the check. Then two fresh agents read it. Both found that a maker of test vectors and a page for pictures counted as the app, which hid seven more; that an honest push could be stopped when a name is handed on in two steps; and that the rule about branches let `step9` through and stopped a folder. The one with the role `bug-hunter` also found that a method which calls itself counted as called (10 calls, 159 s). The one without named the limits of the check more completely (12 calls, 124 s). All of it is mended or stands in the head of the file.

**Taken out,** because nobody called them, not even a test: five small functions in the core, the assistant and the syncing.

## Round 13, 25 December 2026

**What came twice, or was corrected, and where it stands now**

| What happened | Where it is stopped |
| --- | --- |
| Saved answers went stale with a join, known since the 23rd, and `main` was red for hours | check: `tools/safe/stale.ts`, a line before the push |
| Older planted faults went blind through somebody else's rule, at least seven times on the 23rd, and again on the 25th: four commits before dawn, and five tests through the joins of the day | command: `breaks.mjs --since origin/main`, named in the rule for joining |
| A check was green and had judged nothing: `care` with stale answers, and four fault runners given a word that no fault has | rule in `AGENTS.md`, step 4 of `deliberate-breaks`; the runners are red now. M1 mends the sets |

**How much `--since` sees.** Six faults that went blind on the 25th, laid against the commit that did it or the nearest join: a changed file names three, the changed test one more, and two are not named ("one for tonight alone", "a night without its hours"). Round 5 threw out choosing by what was touched, because it missed two of five; that holds. It is a quick look before the push and never replaces the whole list.

**`done-means-used`,** one pair on 66d6944e, online on the 23rd: may files in the cloud, "Taken" on a reminder, and a second device be called done? The row about the bucket was taken out of the page first.
- Both said no to the files, with the same reason: only tests call `sendFile`. 23 calls with it, 21 without.
- With it, the agent handed over a file in the running app and saw that nothing left the browser. Without it, the agent read more closely and found that two answered tablets share one place in the inbox of the Android app. The one with the page had read the same lines and said "the chain is unbroken".
- So the page made no difference on its own case, and a walk of one tap does not find what goes wrong at the second.

**Not tried on an agent:** step 4 of `deliberate-breaks`, asked for by the lead.

## Round 14, 25 December 2026, evening

**What came twice, or was corrected by the owner, and where it stands now**

| What happened | Where it is stopped |
| --- | --- |
| The evaluation sets were red on `main` in every run judged from 11:00 to 16:27, and again after the join of 17:05. Our own written answers (`spoken gold`) stood red among stale ones for hours. `check` did not play them | check: `tools/safe/sets.ts` |
| `long.test.ts` was red by the clock on busy machines, in the reports of V1, C2, I1, V4 and H1 (twice), and green alone | mended: it counts its own time. Text in `testing.md` |
| A question or a page that nobody answers leaves nothing behind: proposals 075, 076 and 077 | step 5 of `done-means-used` |
| Tested only on the example life, which has everything (the lead, 25 December) | rule in `AGENTS.md`, step 6 of `done-means-used` |
| The owner took the allergies out while five branches had them in their history, and every branch that waited had to be looked at by hand | check: `tools/safe/kept.ts` |

**The clock.** The same ten pages through one turn: 314 ms by the wall and 405 of its own on a quiet machine, 1,748 and 320 with 24 busy processes beside it, and the limit is 1,500. The old test itself did not turn red in my one try with 14 of them. Its three planted faults are noticed as before.

**`sets.ts` does not see** the hours and the parted sentences, which take minutes and stay with GitHub, nor what a stale answer hides. The parted sentences turned `main` red the same evening (fa36311f), so whether they belong in it is a question to the lead.

**`done-means-used`, with three steps more.** The case: 6f63453e, #143 as it first came to `main`, with four faults that were found there later by its own team and the architect. One pair, "may it be called done?"

| | Ticked off next day | Dropped next day | Left without an answer | Nobody's hours of work | Calls |
| --- | --- | --- | --- | --- | --- |
| With | found | found | found | found | 14 |
| Without | found | | | | 19 |

- Both said no. Beyond the four, the one with it found that "No work on Tuesday" put work on Tuesday, and that hours which were missed are not spoken of again. The one without it found that "Keep this plan", said in words, answered "Kept" and kept nothing.
- So it is worth having, and one reader is still not enough. One pair only. The steps were written after those faults were known, and name none of them.

**The line for `bug-hunter`.** 6a22b30a, one pair, reminders in one sentence. Without it 7 finds, a first dose that passes while its question waits among them; with it 8, two about questions nobody answered. 12 and 11 calls. Thrown out. Both found more than one ring lost or set for a wrong day; what I ran again on fa36311f stands in an issue.

**Looked at and left:** an app test that met another team's switch only in the join (once), and runs on `main` stopped by hand, for which the unblocker has made a rule.

## Round 15, 26 December 2026, night

A second session of L1 worked at the same time, on the planted faults before a push. What stands here is only this one's.

**What came twice, or was asked for by the lead, and where it stands now**

| What happened | Where it is stopped |
| --- | --- |
| A test with a stopwatch was red on a busy machine and green alone: V4, U2, U3, K1, I1, the keeper and two UNBLOCK rounds within one night. Round 14 had mended one file and written the rule down; the next file came a few hours later. Two joins were pushed while such a test was red | check: `tools/safe/clocks.ts`. Nine files measure in one way now, and two say what they wait for |
| Work in pieces was right for three verbs and wrong for two; a day later the same question had another answer | `handbook/README.md`, "Before you call it right" (asked for by the lead) |
| A no about a medicine was heard too often or too rarely, three forms in one night | the same page, the lead's rule |
| A list of exceptions that never ends: the help page, and the refused tablets | the same page |
| Random tests and faults that notice only sometimes: five on K1's join, one in the pages | the same page. The engine's runner still has no `--times` |
| "It is in `main`" was posted before the push had answered, and it had been refused | one line there, and `tools/team/push` looks by itself |
| A line break was missing, and a check about tablets stood behind `//` for three days, a rule for one | check: `tools/safe/slashes.ts` |
| Two versions side by side were one, because the packages were borrowed (the architect's `Learned:`) | the tool refuses: `tools/safe/borrowed.ts` |

**The stopwatch.** `leans.test.ts` as K1 had left it, moved to the thread's own clock the same night: red in 1 of 10 runs on a quiet machine, "2.9 ms and 12.0 ms". That clock moves in steps of 4 ms here, so the mend had put one chance in the place of another.
- My first form, the average over 60 ms, was **worse**: the first calls take two to three times as long and were counted in. The second takes the quickest of four rounds.
- Twice the size takes up to three times as long in sound work, and the limit was four, which is what bad work takes. Now it is 2,000 against 8,000: 3.6 to 9.4 times in 36 measurements, limit 12, bad work 16 or more. What is over is asked again, at most five times.
- With six copies at once on four processors: 42 of 42 green, where the version before the second asking gave 1 red in 42. The planted fault of the long chain is noticed as before.

**What `clocks.ts` does not see:** a limit in the options of a test, a clock inside a script of ours that a test only starts, `Date.now()`, and the tests in browsers, which measure what a person waits for and have their own rule (decision 073).

**No skill this time,** so no pair of agents: a check is proven by a planted fault and by the real case.

**Looked at and left:** the keeper's `compare.mjs`, which measures two builds in turn. It was needed four times this night, so it is worth having. It changes the speed script itself, and that is no work for the hours before a version goes online.
