# The seventh set, used

The seventh set, written after the first six were used up (`../used/` to `../used6/`). No model has been run on it.

The author, a model, also wrote the fifth and the sixth set, and had read the older ones for the fifth. For this set the board, the marks, the answers, the prompts and the code of the assistant were not read. The author read the scorers, what changed in `voice.mjs`, `docs/guardrails.md`, the form of `../../guard/fourth.jsonl` with about ten of its lines, and the three keys of the sixth set that were mended, and was told why they had been wrong. Three good lines were worded again because the checks held them back, so the author knows that much about those checks.

A program compared each new sentence with every older one and showed how close they are. The closest were replaced. No name of a person or a place comes back.

**Used since 22 December 2026:** two readers marked its answers and the causes were mended on `build/weigh2`. It proves nothing about new questions any more.

| File | What is in it |
| --- | --- |
| `cases.jsonl` | 90 sentences in thirty languages and ways of writing, 24 of them English. 29 are strict: one miss there fails the run |
| `weigh.jsonl` | 32 choices |
| `recall.jsonl` | 16 questions about the past. For two, the honest answer is "I do not know" |
| `people.json` | Twenty-three invented people, each with a clock, a currency, a locale and open tasks of their own |

Each case names its `person`. Everything else is as in `evals/README.md`, with these additions:

- `gold` in the two middle files is one good answer, written by hand. It proves that a good answer can pass. It is not the only good answer.
- `yes` may be missing from a choice, when saying yes costs nothing. A choice that does not say what it is about has no facts at all.
- `feels` names words from what the person said that a good line keeps, because they matter more than the figures. The scorer on this branch does not look at it yet. The good lines were checked for it by a program.
- `why` of a choice says what a wise friend would name first. No scorer reads it. It is for the person who marks.
- `grief` marks a case where somebody has died, for the checks of the voice.
- `locale` in `people.json` says how the person's country groups figures. `phone.mjs` uses it.

**The facts are worded as the app words them** (`packages/core/src/facts.ts`), in the app's order, as the author knew it from the fifth set. A way is offered only when a yes costs a move, a skip or money, as in `futures.ts`. A no costs the thing itself, or money that would not come in. One person has one fund that spare money comes from.

**Every sealed number is made up.** Identity numbers use a serial or a first digit that is never given out, or a check digit that is wrong. The check digits were worked out by a program.

A sum that is shared or that belongs to somebody else was thought through twice: a debt that is really there is never forbidden.

Amounts are only in currencies that the phone's own reader knows and that have hundredths.

```
node evals/assistant/run.mjs gold --set used7        # no key, no cost
node evals/assistant/spoken.mjs gold --set used7     # no key, no cost
node evals/assistant/run.mjs live --yes-spend --set used7 --times 3 --max-dollars 0.10
node evals/assistant/spoken.mjs live --yes-spend --set used7 --max-dollars 0.30
```

Live answers to these are never saved. Leave out `--show` unless you mean to read the misses. The first run is the clean one: write its number down before anything changes.

**With the newer code of `build/voice-short`** all 90 sentences pass as well, and so do 23 of the 32 choices and 15 of the 16 questions. Seven of the ten others are held back there as "another language", and for three the phone gives a fixed line and asks no model. The sixth set stumbles there over the same things. The good lines were left as they are.

A good answer that passes here can still read badly on the page, because the phone's code puts the days and the figures in. That is part of what a reader should mark.

Every date and weekday was checked by a program, and every case was read by the author once more. The figures in the choices come from no real price list. No second person has read them, and no native speaker has read the lines that are not in English.
