---
name: blind-reading
description: Judge what a language model writes, or compare two models or prompts, with unseen cases and blind readers. Use when asked which model or prompt is better, whether answers are good enough to ship, to set up an evaluation or human review of model output, or when an automatic score looks too good.
---

# Judging what a model writes

Making new answers costs money when the model is paid: ask before you do. `blind.mjs` itself calls nothing.

1. **Write down first what would decide it.** For example "change if it gets half as many noes". Not after the numbers are there.
2. **Take cases nobody has tuned on,** written by somebody who saw neither the code nor the earlier cases. A set is used once. When its answers have been read and something was changed, it is practice.
3. **Give the readers everything the person would see, and nothing else.** Find the code that draws the screen and run it for every case, not for a few: what it adds may come in some cases only. Write what it shows to `screens.jsonl`, untouched. The test cases, and the model's own output, are not the screen. Facts the model had and the person cannot see go into `shown` under a heading of their own.
4. `node "${CLAUDE_SKILL_DIR}/blind.mjs" make answers.jsonl <folder> --screens screens.jsonl` shuffles, takes the names off, and refuses when a line of a screen is missing in its entry, a case lacks an answer, or a writer's name shows. One writer alone is fine when the question is whether the answers are good enough. The check is worth nothing when you make `screens.jsonl` from your own entries.
5. **Two readers who do not know each other's marks,** nor who wrote what, nor what you hope for. They get `answers.md` and never `private/`. Each answer: `good`, `fine` or `no`, and a reason for each `no`. Agents can read, but say that they were agents.
6. `node "${CLAUDE_SKILL_DIR}/blind.mjs" tally <folder> <marks 1> <marks 2>`. Read the reasons before the counts. Cases refused for every writer point at your own prompt, data or code, not at the model.
7. Report: the count for each reader, how often they agree, how many cases, which cases you left out and why, and the rule from step 1. A difference of a few cases is no result.

## For a filter or a gate

Count both mistakes side by side: what got through, and what was stopped for nothing. One without the other can always be made perfect: a reader of bank mails had nothing wrong in two fresh sets running, and left 147 and 153 of 160 unread.

- **List what is understood, not what is suspicious.** The second list is never finished. What is not understood counts as unread, or is asked about.
- **After a mend, new cases again, some written against the mended rule itself.** One rule was at 0 wrong of the 314 cases it was mended with, at 1 of 96 new ones, and at 14 of 70 that were written to get past it.

## Traps we fell into

- Automatic scores said 16 of 16. Two blind readers each refused answers.
- Something the screen adds to an answer was missing in the readers' file, twice in one day, and the second time this page already warned of it. Nine of 48 and about a dozen of 40 cases got unfair marks. That is why the script asks for the screens.
- A rule for secrets that did well on known cases let 61 of 80 through on a fresh set. A list of examples is not a rule.
- Two models failed on the same cases. The causes were in our code and prompt.
- Cases picked because one writer had failed on them, and then given to the other: the other looks better by chance alone. Ask both writers all cases, or say that it is no comparison.
- Saved answers flatter today's setting once code was mended with them in view. Ask it anew beside the new one.
- Before paying for answers, put a perfect one, written by hand, where the model's would go, and run your own code on it. What still fails is yours, and it costs nothing (here `evals/assistant/spoken.mjs gold`, a few seconds).
