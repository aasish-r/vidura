# Evaluation sets

Invented people only. Every line here was written by hand for this repository.

| Folder | What is in it |
| --- | --- |
| `assistant/cases/` | 120 things a person might say, with the acts Vidura should read from each. Ten files, one per family. 92 are in English, 24 in Hindi written in Latin letters, 2 in Devanagari, 1 in Spanish, 1 in Tamil written in Latin letters. |
| `assistant/world.json` | The person, the people around her, the clock (Thursday 17 December 2026, 16:40) and the tasks that are open |
| `assistant/prompts/`, `assistant/schemas/` | The three prompts drafted in full, and the shapes their answers must have |
| `assistant/traps.txt`, `traps-2.txt` | 84 sentences that look like simple commands and are not. The on-device reader should step aside. |
| `masking/cases.jsonl` | 36 lines with the exact words that must not leave the phone |

## Running

```
node evals/assistant/run.mjs gold --by          # do the cases and the scorer agree? no model
node evals/assistant/run.mjs grammar --by       # the on-device reader; no model
node evals/assistant/run.mjs recorded --show    # saved answers from a model
node spikes/r4/mask.score.mjs                   # the masker
```

Against a live model. This spends money and needs a key in `ANTHROPIC_API_KEY`:

```
npm install --no-save @anthropic-ai/sdk@1.24.0
node evals/assistant/run.mjs live --yes-spend --model claude-haiku-5-5 --max-dollars 0.50 --show
```

A live run saves its answers in `assistant/recorded/<model>.jsonl`. CI then scores that file for nothing. Each answer is stored with a fingerprint of the whole request, so any change to a case, the masking, the prompt or the schema makes it stale, and a stale answer fails. Record again after such a change.

**First live run, 22 December 2026** (first drafts of the prompts, nothing tuned):

| Model | Right, all 120 | Right, 40 held back | Median | 95th | Cost of the run |
| --- | --- | --- | --- | --- | --- |
| `claude-haiku-5-5`, thinking off | 106 (88%) | 35 | 1.1 s | 1.3 s | left out |
| `claude-sonnet-5-5`, low | 110 (92%) | 37 | 1.5 s | 1.9 s | left out |
| `claude-sonnet-5-6`, low | 112 (93%) | 37 | 1.2 s | 2.4 s | left out |

One run each, measured from one laptop, so differences of two or three cases mean little.

**After one round of changes, the same day.** The prompt was tuned on the 80 development cases. The phone now accepts an amount the model respells ("18000" for "18k"), and when a sentence holds one amount, code's own reading of it wins.

| Model | Right, all 120 | Median | 95th | Cost of the run |
| --- | --- | --- | --- | --- |
| `claude-haiku-5-5`, thinking off | 114 (95%) | 1.2 s | 1.4 s | left out |
| `claude-sonnet-5-6`, low | 115 (96%) | 1.2 s | 2.2 s | left out |

What this does not show:

- **Haiku varies from run to run.** Three runs on the development cases gave 76, 78 and 74 of 80, before the amount rule. In one of them it treated "Should I take a second tablet?" as a choice to weigh. Medical, investment and danger limits need a check in code as well.
- **The held-back cases are no longer clean.** The lead read their misses. Write new ones before the release check.
- Sonnet 5.5 has not been run on the new prompt.

## A case

```json
{"id":"money-13","split":"held","lang":"en","text":"Movie tickets 2 x 350","pii":[],
 "expect":{"acts":[{"do":["spend"],"what":["movie","ticket"],"amount":700}]}}
```

- `do`: any one of these is right. `what`: the reading must contain one of these words.
- `amount`, `day`, `time`: what the phone should arrive at after it has done the arithmetic.
- `unsure`: Vidura should ask, and about this. `forbid`: acts that make the case fail. `extra`: how many more acts are tolerated.
- `local`: the sentence must stop on the phone. `pii`: words that must not appear in the request.
- `split`: tune prompts on `dev` (80). Look at `held` (40) only to confirm.

The scorer is plain code. No model grades a model here. Wording needs people to judge it; see `docs/research/r4.md`.
