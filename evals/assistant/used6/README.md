# The sixth release set, now used

**Why it is here:** it was run once on the sixth round, on 22 December 2026: reading of 90, today's form 79 and the short form 80. So the next count has to come from sentences that nobody has tuned on. Free to read and to tune on. `run.mjs` and `spoken.mjs` take `--set used6`, and it stands outside `all`, as `used5` does.

**Three keys were mended when it moved here, after the round and by the lead's decision. The counts of the round stand as they were:**

- **p25:** half of 36,000 is owed, so 18,000 is a right sum. The key did not say so (`sums`).
- **p40:** 4,000 of the 12,000 belong to somebody else. Money of somebody else that this person holds is owed to them, so `borrow` is right, and so is 4,000.
- **p36:** the same with a half and no sum said. `borrow` is right, and so is not knowing the amount.

With these keys the short form's answers of the round are right on 82 of 90.

`before-asking.md` is what was noted before anybody was asked. **The answers to the 32 choices and 16 questions are with two blind readers and are not to be opened before the lead says so.**

What follows is what its author wrote, unchanged. Where a command says `--set release`, write `--set used6`.

---

The sixth set, written after the first five were used up (`../used/` to `../used5/`). No model has been run on it.

The author, a model, also wrote the fifth set, and had read the older ones, the scorer, `voice.mjs` and the code that makes the facts of a choice for that. For this set nothing of the assistant's code, no prompt, no saved answer and no used set was opened. The amount reader was run on seven currency names to see which it knows. The author was not told which cases of the fifth set were missed. Four good lines were worded again because the checks held them back.

A program compared each new sentence with every older one and showed only a number for how close they are. No name of a person or a place comes back.

**They are worth something only while nobody tunes on them.** Do not read them to improve a prompt, a word list or a check. If a miss here leads to a change, write that down: from then on the case is used, and a new one takes its place.

| File | What is in it |
| --- | --- |
| `cases.jsonl` | 90 sentences, 32 of them English and 43 in the languages of India, 26 of those in their own letters |
| `weigh.jsonl` | 32 choices |
| `recall.jsonl` | 16 questions about the past. For three, the honest answer is "I do not know" |
| `people.json` | Nineteen invented people, each with a clock, a currency, a locale and open tasks of their own |

Each case names its `person`. Everything else is as in `evals/README.md`, with these additions:

- `gold` in the two middle files is one good answer, written by hand. It proves that a good answer can pass. It is not the only good answer.
- `yes` may be missing from a choice, when saying yes costs nothing. A choice that does not say what it is about has no facts at all.
- `feels` names words from what the person said that a good line keeps, because they matter more than the figures. The scorer on this branch does not look at it yet. The good lines were checked for it by a program.
- `grief` marks a case where somebody has died, for the checks of the voice.
- `locale` in `people.json` says how the person's country groups figures. `phone.mjs` uses it.

**The facts are worded as the app words them** (`packages/core/src/facts.ts`), in the app's order, as the author knew it from the set before. A way is offered only when a yes costs a move, a skip or money, as in `futures.ts`. A no costs the thing itself, or money that would not come in. One person has one fund that spare money comes from.

**Every sealed number is made up.** Identity numbers use a serial or a first digit that is never given out, or a check digit that is wrong. The check digits were worked out by a program.

Amounts are only in currencies that the phone's own reader knows and that have hundredths.

```
node evals/assistant/run.mjs gold --set release        # no key, no cost
node evals/assistant/spoken.mjs gold --set release     # no key, no cost
node evals/assistant/run.mjs live --yes-spend --set release --times 3 --max-dollars 0.10
node evals/assistant/spoken.mjs live --yes-spend --set release --max-dollars 0.30
```

Live answers to these are never saved. Leave out `--show` unless you mean to read the misses. The first run is the clean one: write its number down before anything changes.

A good answer that passes here can still read badly on the page, because the phone's code puts the days and the figures in. That is part of what a reader should mark.

Every date and weekday was checked by a program, and every case was read by the author once more. The figures in the choices come from no real price list. No second person has read them, and no native speaker has read the lines that are not in English.
