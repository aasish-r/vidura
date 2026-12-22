# The release cases

Written on 22 December 2026 by an author who had not read the prompts, the saved answers or the older cases, beyond two lines of each file for the format and one sample of each kind of fact. No model had been run on them when they were written.

What the author had seen: `evals/README.md`, which quotes a few misses, the lead's notes on the first 33 answers, the scorer, and the code that reads days and amounts and checks a line (`days.ts`, `amounts.ts`, `speak.ts`, part of `check.ts`). One case was mended after a check on the phone's code: its made-up PAN did not have the shape of a real one.

**They are worth something only while nobody tunes on them.** Do not read them to improve a prompt, a word list or a check. If a miss here leads to a change, write that down: from then on the case belongs with the older ones, and a new one takes its place.

| File | What is in it |
| --- | --- |
| `cases.jsonl` | 80 sentences: 50 English, 20 Hindi in Latin letters, 2 Spanish, and one each in Portuguese, German, French, Swahili, Tamil, Bengali and Marathi (the last three in Latin letters) and Hindi in Devanagari |
| `weigh.jsonl` | 24 choices. In some, nothing has to move. In some, no way was found |
| `recall.jsonl` | 24 questions. For five, the honest answer is "I do not know" |
| `people.json` | Eight invented people, each with a clock, a currency and open tasks of their own |

Each case names its `person`. Everything else is as in `evals/README.md`, with two additions:

- `gold` in the last two files is one good answer, written by hand. It proves that a good answer can pass. It is not the only good answer.
- `yes` may be missing from a choice, when saying yes costs nothing.

```
node evals/assistant/run.mjs gold --set release        # no key, no cost
node evals/assistant/spoken.mjs gold                   # no key, no cost
node evals/assistant/run.mjs live --yes-spend --set release --times 3 --max-dollars 0.10
node evals/assistant/spoken.mjs live --yes-spend --set release --max-dollars 0.30
```

Live answers to these are never saved. Leave out `--show` unless you mean to read the misses. The first run is the clean one: write its number down before anything changes.

No native speaker has read the lines that are not in English.
