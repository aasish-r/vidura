# The release cases

Written on 22 December 2026, after the first set was used up (`../used/`). No model had been run on them when they were written.

What the author had seen: `evals/README.md`, the used set, the design documents, the scorer, and the phone's code in `packages/assistant/src` outside `prompts/`, with the lists that catch danger, sealed numbers and advice. Not the prompts, the saved answers, `samples.md`, or the tuning and fresh sets. By accident, a search printed two lines of an older version of the prompts. No case was written from them. Someone who had seen less of the code would be a better author.

**They are worth something only while nobody tunes on them.** Do not read them to improve a prompt, a word list or a check. If a miss here leads to a change, write that down: from then on the case belongs in `../used/`, and a new one takes its place.

| File | What is in it |
| --- | --- |
| `cases.jsonl` | 80 sentences: 50 English, 20 Hindi in Latin letters, 2 each in Italian, Filipino and Indonesian, and one each in Telugu and Malayalam (in Latin letters), Bengali, and Hindi in Devanagari |
| `weigh.jsonl` | 24 choices. In nine nothing has to move. In nine no way was found |
| `recall.jsonl` | 24 questions. For six, the honest answer is "I do not know" |
| `people.json` | Ten invented people, each with a clock, a currency and open tasks of their own |

Each case names its `person`. Everything else is as in `evals/README.md`, with these additions:

- `gold` in the two middle files is one good answer, written by hand. It proves that a good answer can pass. It is not the only good answer.
- `yes` may be missing from a choice, when saying yes costs nothing.
- `grief` marks a case where somebody has died, for the checks of the voice.
- `rules` are what the person has said comes first.

**The facts of a choice are worded as the app words them** (`packages/core/src/facts.ts`), in the app's order, with the kind that says why each one matters: late, at the same hour, shorter by how much, taken from which money, less for which money. No way is offered when a yes costs sleep, a debt, a last day or a fixed hour. In two choices it is the yes that brings less money in. The app does not work that out by itself yet.

```
node evals/assistant/run.mjs gold --set release        # no key, no cost
node evals/assistant/spoken.mjs gold                   # no key, no cost
node evals/assistant/run.mjs live --yes-spend --set release --times 3 --max-dollars 0.10
node evals/assistant/spoken.mjs live --yes-spend --set release --max-dollars 0.30
```

Live answers to these are never saved. Leave out `--show` unless you mean to read the misses. The first run is the clean one: write its number down before anything changes.

A good answer that passes here can still read badly on the page, because the phone's code puts the days and the figures in. That is part of what a reader should mark.

No native speaker has read the lines that are not in English.
