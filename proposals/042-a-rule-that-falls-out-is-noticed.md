# 042 A rule that falls out is noticed

**When: before the first testers, or with the next change to `understood.ts`. Size: an hour. Tests only.**

**What is missing.** 28 rules put a model's reading right, one inside the other, in two long lines of `understood.ts`. Many have a test that calls the rule itself. Such a test stays green when the rule is no longer called. Those lines are edited by every team that adds a rule, and a merge that loses one word there would not be seen.

**Proof.** On `build/issue-86d` a88ba698 I gave each rule a switch and took it out of the chain. All tests of the assistant, the engine, the 680 saved answers, and `perfect.mjs`:

| Taken out | Who notices |
| --- | --- |
| `sold`, `owed`, `pushed`, `ticked`, `fever`, `lastDay` | **nobody** |
| `dated`, `forgets`, `partly`, `happened` | no test. One saved answer each, and one in 500 is far inside what the evaluation allows |
| `claims`, `leftOver` | no test, but the evaluation is red |
| the other 16 | at least one test |

What it would mean, with a model that slips once:

| Said, and read the wrong way round | With the rule | Without it |
| --- | --- | --- |
| "Kiran owes me 500", read as borrowed | he owes 500 | **you owe Kiran 500** |
| "Sold the old bike for 9000", read as spent | came in | **spent** |
| "Push the dentist, not this week", read as dropped | moved | **the dentist is gone** |

**The smallest change.** One table in `told.test.ts`, where `readAs` already goes the whole way: a sentence, the slip, and what has to come out. One row for each of the twelve. One planted fault that takes `owed` out of the chain.

**It also serves goal 6.** The table is the list of slips that we mend. When a better model comes, its rows say what each rule is there for.

**Touches:** `told.test.ts`, `breaks.mjs`.
