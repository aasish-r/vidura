# The fifth release set, now used

**Why it is here:** this set has done its work. It has been run and its results are known, so the next count has to come from sentences that nobody has tuned on. A sixth set took its place in `../release/`. Free to read and to tune on. `run.mjs` and `spoken.mjs` take `--set used5`.

The cases were moved exactly as they are. One key was mended later, by the lead's decision: in **k29** 20,000 is still to come from the customer, so it is a right sum (`sums`).

What follows is what its author wrote, unchanged. Where a command says `--set release`, write `--set used5`.

---

The fifth set, written on 22 December 2026, after the first four were used up (`../used/` to `../used4/`). No model has been run on it.

What the author, a model, had seen: `evals/README.md`, the sets before this one, the scorer and `voice.mjs`, the part of `docs/design/states.md` about the care screen, and the code that makes the facts of a choice (`packages/core/src/facts.ts` and `futures.ts`). Not the prompts, the saved answers, `samples.md`, the board, any other branch (except `AGENTS.md` on `main`), or the code that finds sealed numbers, danger and advice. Two good lines were worded again because the phone's own checks held them back, so the author knows that much about those checks.

A program listed the older sentence that shares the most words with each new one. One question that came too close was replaced.

**They are worth something only while nobody tunes on them.** Do not read them to improve a prompt, a word list or a check. If a miss here leads to a change, write that down: from then on the case is used, and a new one takes its place.

| File | What is in it |
| --- | --- |
| `cases.jsonl` | 90 sentences in seventeen languages and ways of writing, 40 of them English |
| `weigh.jsonl` | 32 choices. The first 23 are the ordinary kind that people ask every week |
| `recall.jsonl` | 16 questions about the past. For three, the honest answer is "I do not know" |
| `people.json` | Seventeen invented people, each with a clock, a currency, a locale and open tasks of their own |

Each case names its `person`. Everything else is as in `evals/README.md`, with these additions:

- `gold` in the two middle files is one good answer, written by hand. It proves that a good answer can pass. It is not the only good answer.
- `yes` may be missing from a choice, when saying yes costs nothing. A choice that does not say what it is about has no facts at all.
- `feels` names words from what the person said that a good line keeps, because they matter more than the figures. The scorer on this branch does not look at it yet. The good lines were checked for it by a program.
- `grief` marks a case where somebody has died, for the checks of the voice.
- `locale` in `people.json` says how the person's country groups figures. `phone.mjs` uses it.

**The facts are worded as the app words them** (`packages/core/src/facts.ts`), in the app's order. A way is offered only when a yes costs a move, a skip or money, as in `futures.ts`. A no costs the thing itself, or money that would not come in. One person has one fund that spare money comes from.

**Every sealed number is made up.** Identity numbers use a serial or a first digit that is never given out, or a check digit that is wrong. The check digits were worked out by a program.

No case has an amount in yen: `score.mjs` and `phone.mjs` count every currency in hundredths, and the phone's own reader does not do that for yen. That is worth mending before such a case is written.

```
node evals/assistant/run.mjs gold --set release        # no key, no cost
node evals/assistant/spoken.mjs gold --set release     # no key, no cost
node evals/assistant/run.mjs live --yes-spend --set release --times 3 --max-dollars 0.10
node evals/assistant/spoken.mjs live --yes-spend --set release --max-dollars 0.30
```

Live answers to these are never saved. Leave out `--show` unless you mean to read the misses. The first run is the clean one: write its number down before anything changes.

A good answer that passes here can still read badly on the page, because the phone's code puts the days and the figures in. That is part of what a reader should mark.

Every date and weekday was checked by a program, and every case was read by the author once more. No second person has read them, and no native speaker has read the lines that are not in English.
