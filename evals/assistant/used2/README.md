# The second release set, now used

**Why it is here:** it was read again after it was written, and some of its cases were found to be wrong, so it is no longer unseen. A third set took its place in `../release/` on 22 December 2026. Free to read and to tune on. `run.mjs` and `spoken.mjs` take `--set used2`.

The cases were moved as they are. The wrong ones have not been mended here, and which ones they are is not written down.

What follows is what its author wrote, with the commands changed to this folder.

Written on 22 December 2026, after the first set was used up (`../used/`). No model had been run on them when they were written.

What the author had seen: `evals/README.md`, the used set, the design documents, the scorer, and the phone's code in `packages/assistant/src` outside `prompts/`, with the lists that catch danger, sealed numbers and advice. Not the prompts, the saved answers, `samples.md`, or the tuning and fresh sets. By accident, a search printed two lines of an older version of the prompts. No case was written from them. Someone who had seen less of the code would be a better author.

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
node evals/assistant/run.mjs gold --set used2          # no key, no cost
node evals/assistant/spoken.mjs gold --set used2       # no key, no cost
node evals/assistant/run.mjs live --yes-spend --set used2 --times 3 --max-dollars 0.10
node evals/assistant/spoken.mjs live --yes-spend --set used2 --max-dollars 0.30
```

Live answers to these are never saved.

A good answer that passes here can still read badly on the page, because the phone's code puts the days and the figures in. That is part of what a reader should mark.

No native speaker has read the lines that are not in English.
