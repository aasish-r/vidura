# 185 How well small open models read our sentences

**DRAFT, M1, 25 December 2026. A measurement for a decision, not a decision.** Asked for by the lead. Nothing of it is in the product, and the branch is not joined. Two models are still being asked where the table says so.

**What was asked.** Open models that fit a phone or a laptop, in 4-bit as a phone would run them, with the maker's own 4-bit files except for the smallest. Invented sentences of the used sets only, one answer each, no lot drawn, no thinking, on processors without a graphics card. `evals/assistant/pocket.mjs`, engine and models pinned in `evals/assistant/pocket/`.

## A. Today's whole reading, 453 sentences

Today's own instructions, not changed for these models, and the phone's own code behind each answer. The clock is left out. For comparison, decision 123: `claude-haiku-5-5` at low 88.1%.

| | Right | Strict rows missed | Wrong sums, nothing asked | Cannot be read |
| --- | --- | --- | --- | --- |
| Today, the saved answers | 97.6% (95.7 to 98.6) | 0 of 51 | 0 | 0 |
| gemma-4-E2B | 40.4% (36.0 to 45.0) | 25 of 51 | 6 | 2 |
| LFM3-1.7B | 23.2% (19.5 to 27.3) | 28 of 51 | 6 | 0 |
| gemma-4-E4B, 12B, 26B-A4B, functiongemma-270m | *running* | | | |

## B. Only what is to be done, for whom, by when, and does it ring

Instructions of 551 tokens with their examples. 65 plain English sentences with something to do, and 68 with nothing to do. "Sure and wrong" is a wrong answer with no doubt said.

| | To do: right | asks | sure and wrong | of these a wrong day or hour | Nothing to do: right | asks |
| --- | --- | --- | --- | --- | --- | --- |
| gemma-4-E2B | 51 of 65 | 0 | 14 | 7 | 60 of 68 | 8 |
| LFM3-1.7B | 46 of 65 | 0 | 19 | 17 | 32 of 68 | 8 |
| gemma-4-E4B, 26B-A4B, 12B, functiongemma-270m | *running* | | | | | |

- **The wording decides as much as the model.** With the examples written into the instructions, E2B and LFM3 handed the examples back as if somebody had said them. With the examples as earlier turns, and days that can only be written in our forms, that was gone. The wording was changed once, on `dev` sentences, and not again.
- **claude-haiku-5-5** has no saved answers for B, and no paid run was made for it.

## Speed, on these machines only

| | Reads | Writes | Memory |
| --- | --- | --- | --- |
| gemma-4-E2B | 95 to 184 tokens a second | 4.4 to 6.7 | 3.7 GB |
| LFM3-1.7B | 55 | 7.6 to 9.2 | 1.4 GB |

Four virtual processors at GitHub and on one other machine. **What this does not tell about a phone:** a phone runs these models on its graphics or neural part, with other limits. Its speed can be several times higher, and nothing here measures it. Nor do these numbers say how warm it gets, how much of the battery it takes, what happens beside other apps, or how long the first answer waits while the model is loaded. Whether a phone's own version of a model reads the same as this file is not known either.

## What it does not show

- 65 sentences are not enough to choose a reader on: 51 of 65 can be anything from 67 to 87 in 100.
- They are used sentences, in English, written by people who knew an assistant would read them.
- One answer each. Nobody tried a second wording for each model.
