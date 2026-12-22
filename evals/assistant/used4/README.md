# The fourth release set, now used

**Why it is here:** the lead ran it on the fourth voice round, and its misses in reading were read. They led to changes in the fifth, so nothing here is unseen any more. Free to read and to tune on. `run.mjs` and `spoken.mjs` take `--set used4`, and its answers are saved with the rest. The cases are as their author wrote them, apart from what `evals/README.md` names. What follows is the author's own page.

The fourth set, written on 22 December 2026, after the first three were used up (`../used/`, `../used2/`, `../used3/`). No model has been run on it.

What the author, a model, had seen: `evals/README.md` on this branch and on `build/voice3`, the sets before this one, the first cases of `../weigh.jsonl` and `../fresh/`, the design documents, the scorer, the code that makes facts and looks things up (`packages/core`, `packages/engine`), and the parts of `packages/assistant/src` that read amounts and days, fill them in, and check a line. Not the prompts, the saved answers, `samples.md`, or the lists that catch danger, advice and sealed numbers. The README of `build/voice3` names some misses of the older sets. No case was written from them, but someone who had not read them would be a better author.

A program listed the words that each new sentence shares with every older one, and one that came too close was replaced. Two of the good lines were worded again because the newer checks on `build/voice3` held them back, and one of the two questions was made longer for the same reason. So the author knows two things that those checks do.

**They are worth something only while nobody tunes on them.** Do not read them to improve a prompt, a word list or a check. If a miss here leads to a change, write that down: from then on the case is used, and a new one takes its place.

| File | What is in it |
| --- | --- |
| `cases.jsonl` | 80 sentences: 43 English, 16 Hindi in Latin letters, 1 in Devanagari, 4 each in Dutch, Spanish and French, 3 each in Swedish and Turkish, and one each in Kannada and Punjabi in Latin letters |
| `weigh.jsonl` | 32 choices. The first 23 are the ordinary kind that people ask every week. 19 are in English, 3 in Spanish, and 2 each in Hindi in Latin letters, Dutch, Turkish, French and Swedish |
| `recall.jsonl` | 16 questions about the past. For three, the honest answer is "I do not know" |
| `people.json` | Thirteen invented people, each with a clock, a currency, a locale and open tasks of their own |

Each case names its `person`. Everything else is as in `evals/README.md`, with these additions:

- `gold` in the two middle files is one good answer, written by hand. It proves that a good answer can pass. It is not the only good answer.
- `yes` may be missing from a choice, when saying yes costs nothing. A choice that does not say what it is about has no facts at all.
- `feels` names words from what the person said that a good line keeps, because they matter more than the figures. The scorer on `build/voice3` checks it. The one on this branch does not look at it yet.
- `grief` marks a case where somebody has died, for the checks of the voice.
- `locale` in `people.json` says how the person's country groups figures. `phone.mjs` uses it on this branch.

**The facts are worded as the app words them** (`packages/core/src/facts.ts`, `packages/engine/src/look.ts`), in the app's order. A way is offered only when a yes costs a move, a skip or money, as in `futures.ts`. A no costs the thing itself, or money that would not come in. One person has one fund that spare money comes from, so every purchase of theirs takes from the same one.

```
node evals/assistant/run.mjs gold --set release        # no key, no cost
node evals/assistant/spoken.mjs gold                   # no key, no cost. On build/voice3, add --set release
node evals/assistant/run.mjs live --yes-spend --set release --times 3 --max-dollars 0.10
node evals/assistant/spoken.mjs live --yes-spend --set release --max-dollars 0.30
```

Live answers to these are never saved. Leave out `--show` unless you mean to read the misses. The first run is the clean one: write its number down before anything changes.

A good answer that passes here can still read badly on the page, because the phone's code puts the days and the figures in. That is part of what a reader should mark.

Every date, weekday, clock and sum was checked by a program and then read by the author once more. No second person has read the cases, and no native speaker has read the lines that are not in English.
