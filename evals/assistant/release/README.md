# The release cases

The third set, written on 22 December 2026, after the first two were used up (`../used/`, `../used2/`). No model has been run on it.

What the author, a model, had seen: `evals/README.md`, the set before this one, the design documents, the scorer, the code that makes facts and looks things up (`packages/core`, `packages/engine`), and the parts of `packages/assistant/src` that read amounts and days and that check a line. Not the prompts, the saved answers, `samples.md`, or the lists that catch danger, advice and sealed numbers. The older sets were compared by a program that printed only the words two sentences share, and nine sentences that came too close were replaced.

**They are worth something only while nobody tunes on them.** Do not read them to improve a prompt, a word list or a check. If a miss here leads to a change, write that down: from then on the case is used, and a new one takes its place.

| File | What is in it |
| --- | --- |
| `cases.jsonl` | 80 sentences: 44 English, 17 Hindi in Latin letters, 1 in Devanagari, 4 Italian, 4 Spanish, 3 Portuguese, 2 French, 2 German, and one each in Polish, and in Marathi and Gujarati in Latin letters |
| `weigh.jsonl` | 32 choices. The first 16 are the ordinary kind that people ask every week. 20 are in English, 4 in Hindi in Latin letters, 3 in Spanish, 2 in Portuguese, and one each in Italian, German and Polish |
| `recall.jsonl` | 16 questions about the past. For four, the honest answer is "I do not know" |
| `people.json` | Twelve invented people, each with a clock, a currency, a locale and open tasks of their own |

Each case names its `person`. Everything else is as in `evals/README.md`, with these additions:

- `gold` in the two middle files is one good answer, written by hand. It proves that a good answer can pass. It is not the only good answer.
- `yes` may be missing from a choice, when saying yes costs nothing. A choice that does not say what it is about has no facts at all.
- `grief` marks a case where somebody has died, for the checks of the voice.
- `rules` are what the person has said comes first.
- `locale` in `people.json` says how the person's country groups figures. `phone.mjs` uses it. The older sets have none and keep the Indian way.

**The facts are worded as the app words them** (`packages/core/src/facts.ts`, `packages/engine/src/look.ts`), in the app's order. A way is offered only when a yes costs a move, a skip or money, as in `futures.ts`. A no costs the thing itself, or money that would not come in.

```
node evals/assistant/run.mjs gold --set release        # no key, no cost
node evals/assistant/spoken.mjs gold                   # no key, no cost
node evals/assistant/run.mjs live --yes-spend --set release --times 3 --max-dollars 0.10
node evals/assistant/spoken.mjs live --yes-spend --set release --max-dollars 0.30
```

Live answers to these are never saved. Leave out `--show` unless you mean to read the misses. The first run is the clean one: write its number down before anything changes.

A good answer that passes here can still read badly on the page, because the phone's code puts the days and the figures in. That is part of what a reader should mark.

Every date, weekday and sum was checked once by a program and once by reading. No native speaker has read the lines that are not in English.
