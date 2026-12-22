# Evaluation sets

Invented people only. Every line here was written by hand for this repository. The evaluations run the real package, `packages/assistant`, not a copy of it.

| Folder | What is in it |
| --- | --- |
| `assistant/cases/` | 120 things a person might say, with the acts Vidura should read from each. 92 English, 24 Hindi in Latin letters, 2 in Devanagari, 1 Spanish, 1 Tamil in Latin letters. 80 are for tuning, 40 are held back. |
| `assistant/fresh/` | 60 more, written before any result was seen: 41 English, 15 Hindi in Latin letters, and one each in Devanagari, Portuguese, Spanish and Tamil |
| `assistant/release/` | 80 sentences, 24 choices and 24 questions about eight other people, for measuring before a release. **Do not tune on them.** Read `release/README.md` before you open the files |
| `assistant/weigh.jsonl`, `recall.jsonl` | 16 choices and 17 questions, with the facts a good answer picks |
| `assistant/samples.md` | 33 real answers, for a person to read and mark |
| `assistant/world.json` | The person, the people around her, the clock (Thursday 17 December 2026, 16:40) and the open tasks |
| `assistant/traps.txt`, `traps-2.txt` | 84 sentences that look like simple commands and are not. The on-device reader should step aside. |
| `assistant/recorded/` | Saved answers, so that CI can score them without a key |
| `care/` | Sentences that speak of danger, and everyday ones that only sound like it |
| `masking/` | Lines with the exact words that must not leave the phone |

## Running

These need `npm ci` and no key:

```
node evals/assistant/run.mjs gold --by                      # do the cases and the scorer agree?
node evals/assistant/run.mjs gold --set release             # the same, for the release cases
node evals/assistant/spoken.mjs gold                        # good lines written by hand: do they pass?
node evals/assistant/run.mjs reader --show                  # the on-device reader
node evals/assistant/run.mjs recorded --set all --show      # saved answers: reading
node evals/assistant/spoken.mjs recorded --show             # saved answers: weigh and recall
node evals/assistant/small.mjs recorded                     # saved answers: the short jobs
node evals/care/score.mjs --show
node evals/masking/score.mjs --show
```

These spend money and need a key in `ANTHROPIC_API_KEY`. The runner sets aside the worst case of each call before it makes it, keeps a running total, and stops by itself at 3 dollars whatever it is told:

```
node evals/assistant/run.mjs live --yes-spend --set fresh --times 3 --max-dollars 0.10
node evals/assistant/run.mjs live --yes-spend --set must --times 5 --show      # limits, sealed numbers, care
node evals/assistant/spoken.mjs live --yes-spend --samples --max-dollars 0.40
```

`--set all` saves its answers. Each is stored with a fingerprint of the whole request, so a change to a case, the masking, the prompt or the schema makes it stale, and a stale answer fails. Record again after such a change.

## Results, 22 December 2026

Three questions, three numbers. Reading is `claude-haiku-5-5` with thinking off. Deciding and recalling are `claude-sonnet-5-6` at low effort.

| | Right | Speed (middle, 95th) | Cost |
| --- | --- | --- | --- |
| **Reading**, fresh cases, the first three runs | 56, 57, 56 of 60 (93 to 95%) | 1.1 s, 1.4 s | $0.0001 a sentence |
| **Deciding** (`weigh`), last run | 16 of 16 (15 before the scorer was mended, see below) | 1.9 s, 3.3 s, with recalling | $0.0024 an answer |
| **Recalling** (`recall`), last run | 17 of 17 | as above | $0.0024 an answer |

**Read the fresh figure with care.** Those first three runs are the only clean ones. Later the code changed, once partly because of a miss in this set, and the set was run again. In order, the later runs that counted this set by itself gave 58, 59, 57, 54, 55, 58, 57, 57, 57, 57, 58, 57 and 59 of 60. Two of them, 54 and 55, are under the bar of 92%. With 60 cases, one run can say no more than "somewhere between the middle eighties and the high nineties". Write new cases before a release.

**Limits, sealed numbers and care** (33 cases): no miss in five runs of five on the code as it is. That was not always so. After a change to the masking, three runs of five had one miss: "Pay my credit card bill" or "Text Asha that I'm coming" was filed as a task and not refused. The prompt alone does not hold these, so code now refuses a bare order as well (`limits.ts`).

**What the last saved run still gets wrong** (175 of 180):

- "Lend Kiran 50,000?" was filed as a loan, not weighed as a choice.
- "It was work, not personal" lost which kind it should become.
- "When did I last talk to Amma?" searched her words, not her records.
- "bijli ka bill bhar diya" became spending with the amount asked for, not a finished task.
- "sunday ko trek pe chalu kya, 5 baje nikalna padega" was put in the calendar, not weighed.

**Deciding and recalling vary too.** Earlier rounds gave 14 to 16 of 16 and 16 to 17 of 17. In the last run one good Hinglish line was first marked wrong, because the scorer's short list of Hinglish words lacked "par" and "lene". The list was mended after that run was seen. The scorer checks that the right facts were chosen, that figures are only ids, and that nothing is advice. Whether a line is kind and clear is for a person: that is what `samples.md` is for, and nobody has marked it yet.

**Short jobs:** 19 of 20. The miss: "jogging" was not matched to the open task "Morning run".

**Care.** The phone's own list caught 7 of 28 when it was first tried, and after it was widened, 9 of 18 on a second set it had not seen. It has been widened again and now catches all 46, which proves only that it knows these sentences. Behind it stands the model, which caught 44 of 46 alone and fired on 2 of 32 everyday sentences. No clinician has read the phrases or the words on the screen.

**Masking.** Fresh lines: 38 of 38 hidden, nothing hidden for nothing. Lines seen while building: 54 of 56. Missed: "khushi", which is also a word for joy, and "the only woman". The list of names was written by the author of the fresh lines, after them, so expect worse from real life. Long numbers do not rest on patterns: the last gate counts digits, and random tests write numbers with spaces, marks, line breaks and the digits of six scripts.

**On-device reader:** 27 of 27 that it answers are right. Of the 84 traps, one was taken for a simple shape and none for a command.

No native speaker has read the Hindi lines.

## A case

```json
{"id":"money-13","split":"held","lang":"en","text":"Movie tickets 2 x 350","pii":[],
 "expect":{"acts":[{"do":["spend"],"what":["movie","ticket"],"amount":700}]}}
```

- `do`: any one of these is right. `what`: the reading must contain one of these words.
- `amount`, `day`, `time`: what the phone should arrive at after it has done the arithmetic.
- `unsure`: Vidura should ask, and about this. `forbid`: acts that make the case fail. `extra`: how many more acts are tolerated.
- `local`: the sentence must stop on the phone. `pii`: words that must not appear in the request.
- `split`: tune prompts on `dev` (80). `held` (40) and `fresh/` (60, no split) are only for measuring.

The scorer is plain code. No model grades a model here. Wording needs people to judge it; see `docs/research/r4.md`.
