# What we learned, kept for use

Team L1 keeps this page. A skill steers every agent that comes later, so each one is tried on a real case from this project, by a fresh agent that has it and one that has not. What makes no difference is thrown out, and that is written down too.

**Nothing here is joined to `main` before the lead has read it.**

## Kept

| What | For | How it was proven | Last used |
| --- | --- | --- | --- |
| `blind-reading` | Judging what a model writes, or comparing two models | Round 1: without it the known mistake was made again. Round 3: the script takes one writer alone and asks for the screens. Same result as before, a third fewer calls | 22 Dec 2026, by L1 |
| `deliberate-breaks` | A runner for deliberate faults that changes no file | Round 1: four times as fast, one void break and one weak test found. Round 2: it no longer leaves an endless test running when it is stopped | 22 Dec 2026, by L1 |
| `joining-branches` | A script: which branches clash, and what a merge joined wrongly without a conflict | Round 3: on 92 real merges it found all five with doubled entries, in about two seconds each. An agent without it found the same by hand, so only the script and a page on how to read it are kept | 22 Dec 2026, by L1 |

## Thrown out

| What | Why |
| --- | --- |
| `red-run`: a skill for reading a red run, with a script | Round 1: no difference |
| `test-the-tests`: how to think about deliberate breaks, with a runner that changed files | Round 1: no difference, and the agent without it wrote a better runner. That runner's idea is in `deliberate-breaks` |
| `cloud-teams`: running teams in cloud sessions, with a handover page to fill in | Round 1: no difference but one line. What it knew stands below |
| `slow-on-long-text`: finding code that gets far slower as its text gets longer, with a script | Round 2: no difference, and the agent without it wrote the steadier test |

## Known, and too small for a skill

**A test against slowness**
- Seconds judge the machine. Compare a text with one four times as long: straight code takes about four times the work, quadratic code sixteen. Repeat each call until it has used 60 ms of the process's own time, because that clock ticks coarsely and a short call reads 0. Counting the steps of the patterns instead of time is steadier still, and more work to write.
- Two agents each found triggers that the other did not. A list of short repeated pieces is never the whole list.

**A test that is green by luck** (no skill: round 2 tried one on just this, and it made no difference)
- Make the rare moment happen and do not wait for it. #53 came once in dozens of runs. With a test that holds the wiping open until the new window stands in line, it came three times of three, and the question whose fault it was took minutes.
- Some tests are right only by day. Between 18:30 and 22:30 UTC it is after midnight in India, and two tests were red for that alone. A test of a limit for each minute was red when the minute turned in the middle of it.
- Two suites that share a fixed port turn each other red. One at a time on one machine.

**Teams in the cloud**
- **Before you take up what is nobody's, say so on the board in one line.** Three times on 22 December two sessions mended the same thing.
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
