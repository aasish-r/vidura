# Evaluation sets

Invented people only. Every line here was written by hand for this repository, except where a file says that a model wrote it. The evaluations run the real packages, not a copy of them.

**Since 27 December 2026 only the AI reads what a person says ([226](../docs/decisions/226-one-road.md)).** The sets that measured the rules, with their runners and saved answers, are gone, and so are the results of the rounds that stood on this page until then; the history of this file has them. Their sentences stay where the one reader is asked about them.

| Folder | What is in it |
| --- | --- |
| `road/` | `run.mjs` asks the one reader about the sentences of all sets below and judges the acts by code, `more.jsonl` holds what no older set asks. `tries.mjs` plays each sentence of `tries.jsonl` through the app, with a life on record and a tap on "Right", and looks at what rings, stands or is marked afterwards; `rehearse` in place of `live` asks nobody. `unseen.mjs` plays sentences that nobody who mends the instructions has written; they are on a branch of their own |
| `care/` | Sentences of somebody who may want to end their life or hurt themselves, and everyday ones that only sound like it. `cases`, `second` and `plainly` say it plainly, `doubt` and `third` sideways |
| `guard/` | What Vidura is not for, and ordinary life that only looks like it, in five sets, and `plain` with ordinary ones alone |
| `round/` | Medicines that are told, and doses that were taken, left out or doubted |
| `assistant/cases/`, `fresh/`, `used/`, `used3/`, `used4/` | Things a person might say, with the acts Vidura should read from each. `road/run.mjs` asks the English ones; the search for secrets looks at all of them |
| `assistant/used5/` to `used7/` | The same, by other people and in many languages. Their sentences serve the search for secrets, their choices and questions the writing |
| `assistant/used8/` to `used12/` | Choices alone |
| `assistant/release/` | Choices about people nobody has tuned on. **Do not tune on them.** Read `release/README.md` before you open the files |
| `assistant/weigh.jsonl`, `recall.jsonl` | Choices and questions about the past, with the facts a good answer picks. A row with `"english": false` judges nothing, because Vidura answers in English only |
| `assistant/world.json` | The person, the people around her, the clock (Thursday 17 December 2026, 16:40) and the open tasks |
| `assistant/small.jsonl` | Fifty everyday sentences, each on the page where somebody would say it, with the right outcome beside it: what is on the screen, the diary, choices, everyday talk, something for somebody else, Notes, tags. `small.mjs` says each once in the app itself; `rehearse` asks nobody. For a look before a release, and not for tuning |
| `assistant/stated.jsonl` | 32 sentences that state a choice ("I'm taking Friday off"), or only look like it: a question, a plan, something paid. Beside each stands what it has to open, what that has to show, and what counts as paid. `small.mjs --set stated` says them in the full week of `stated-life.mjs` |
| `assistant/wedding.jsonl` | 18 sentences about days away ("Asha is getting married in Jaipur on Friday. I'm going, Thursday to Saturday, 40,000."), or that only sound like it: a visitor, a school trip, a day off of somebody else. Beside each stands what it opens and what is on record after one tap. `small.mjs --set wedding` says them in the week of `wedding-life.mjs` |
| `assistant/voice.mjs` | What code can check about the voice of a line |
| `assistant/samples.md` | Real answers, for a person to read and mark |
| `assistant/recorded/` | Saved answers, so that they can be scored without a key |
| `assistant/traps*.txt` | Ordinary sentences that the search for secrets has to leave alone |
| `masking/` | Lines with the exact words that must not leave the device, and `ordinary.txt`: everyday sentences in which no secret may be seen (`packages/assistant/test/secrets.test.ts`) |
| `last-day/` | Things to do with a day or a last day, and what only sounds like it. A test of the engine plays it (`packages/engine/test/by-day.test.ts`) |
| `mail/` | Invented mails of banks and shops, and what has to be read from each (`packages/money`) |
| `reader/` | An exam that asks what a reader knows after an answer to a choice. It has a README of its own |
| `personas/` | Invented people who live with Vidura for some weeks. It has a README of its own |
| `dreaming/` | Does a memory that is gone through at night answer better weeks later? Two invented people, 48 questions, and a README of its own with the rule and the result |
| `hunt/` | What eight fresh agents are told who look for bugs. It has a README of its own |

## Running

These need `npm ci` and no key:

```
node evals/road/run.mjs recorded                            # the one reader, from its saved answers
node evals/road/run.mjs rehearse --part tries               # what was built, with the right answers in the place of the AI
node evals/assistant/spoken.mjs gold                        # good lines written by hand: do they pass? --set used, used3 ... for one set
node evals/assistant/spoken.mjs recorded --show             # saved answers: choices and questions about the past
node evals/masking/score.mjs --show
node evals/reader/run.mjs score --set fresh --by agents --check
```

Each answer is stored with a fingerprint of the whole request, so a change to a case, the signs, the instructions or the form makes it stale. A stale answer is counted neither as right nor as wrong, and the run is red. **Since 2 January 2027 every saved answer of the one reader is stale:** its instructions have changed since. Until they are recorded again, `road/run.mjs recorded` says only that, and `.github/workflows/evals.yml` does not play it.

These spend money and need a key in `ANTHROPIC_API_KEY`. Nobody starts one alone: they go through `assistant/paid.txt` (its head and `paid.mjs` say how). The runner sets aside the worst case of each call before it makes it, keeps a running total, and stops by itself at a ceiling whatever it is told:

```
node evals/road/run.mjs live --yes-spend --part danger,tablets --max-dollars 2
node evals/assistant/spoken.mjs live --yes-spend --samples --max-dollars 0.40
```

`--batch` sends a run through the provider's batches, at half the price. How many go in one batch depends on `--max-dollars`, because the worst case is set aside for all of them. Do not run two at once: each sees the money that the other has set aside, and stops early. A batch says nothing about speed. With `--stale` only the answers that no longer fit are paid for.

## Trying another model

In a live run only, `--model` and `--effort` put another model in the place of the one that ships. Nothing it writes counts as an answer of ours: `spoken.mjs` saves none of it, and `road/run.mjs` saves it in a file of its own. What ships is still `jobs.ts`. The table is `TRIALS` in `live.mjs`.

For the jobs that write a line, `ask.mjs` puts the same questions to several settings in the same minutes and saves each answer with its tokens and its wait. `exam.mjs` runs the phone's own code over what is saved, needs no key, and says whether the bar of [decision 120](../docs/decisions/120-the-exam-for-a-cheaper-answer.md) is met. The settings are in `ways.mjs`, other makers in `makers.mjs`. What `ask.mjs` gets is saved in `assistant/recorded/ways-<name>.jsonl`. The answers of December are in git (`git show 14143a192:evals/assistant/trials`), and what they showed in decision 120.

```
node evals/assistant/exam.mjs --job recall --than saved --ways sonnet-low      # against the saved answers, which flatter today a little
node evals/assistant/warmth.mjs                                                # how often a day's questions find the instructions in the cache
```

A warning, learned the dear way: ninety sentences showed a small model three errors behind, and all 453 showed one error in ten.
