# What we learned, kept for use

Team L1 keeps this page. A skill steers every agent that comes later, so each one is tried on a real case from this project, by a fresh agent that has it and one that has not. What makes no difference is thrown out, and that is written down too.

**Nothing here is joined to `main` before the lead has read it.**

## Kept

| What | For | How it was proven | Last used |
| --- | --- | --- | --- |
| `blind-reading` | Judging what a model writes, or comparing two models | Round 1: without it the known mistake was made again | 22 Dec 2026, by L1 |
| `deliberate-breaks` | A runner for deliberate faults that changes no file | Round 1: four times as fast, one void break and one weak test found | 22 Dec 2026, by L1 |

## Thrown out

| What | Why |
| --- | --- |
| `red-run`: a skill for reading a red run, with a script | Round 1: no difference |
| `test-the-tests`: how to think about deliberate breaks, with a runner that changed files | Round 1: no difference, and the agent without it wrote a better runner. That runner's idea is in `deliberate-breaks` |
| `cloud-teams`: running teams in cloud sessions, with a handover page to fill in | Round 1: no difference but one line. What it knew stands below |

## Known, and too small for a skill

**Teams in the cloud**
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
