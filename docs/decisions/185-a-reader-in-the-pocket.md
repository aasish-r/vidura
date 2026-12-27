# 185 How well small open models read our sentences

**DRAFT DECISION, M1, 25 December 2026: not now. None replaces the reader, and none of the open models says when it is unsure.** Asked for by the lead. Nothing of it is in the product. The line ends here: no training, and no machine is rented for it.

**The options.** An open model on the phone or a laptop for the whole reading: no, see A. The small one first and today's reader in doubt: no, because the doubt never comes, see B. Today's reader for everything, as it is: yes.

Held by: no test, because it promises nothing: no code came of it.

**In one line.** None of them can take over today's whole reading. A narrow job, only what is to be done and by when, is another matter: the two that need a laptop are right on about nine sentences of ten, and the two that fit a phone on about seven and a half.

**What was asked.** Open models in 4-bit, with the maker's own 4-bit files except for the smallest. Invented sentences of the used sets only, one answer each, no lot drawn, no thinking, on processors without a graphics card. Haiku alone was paid for, and it thinks a little. Every answer lies in `evals/assistant/trials/` (`pocket-*` for the narrow job, `ways-pocket-*` for the whole reading), and the runner with the pinned engine and models in `evals/assistant/pocket.mjs` and `evals/assistant/pocket/`. The workflow that started it on GitHub was not kept.

## A. Today's whole reading, 453 sentences

Today's own instructions, not changed for these models, and the phone's own code behind each answer. The clock is left out.

| | Right | English | Strict rows missed | Wrong sums, nothing asked |
| --- | --- | --- | --- | --- |
| Today, the saved answers | 97.6% (95.7 to 98.6) | 278 of 287 | 0 of 51 | 0 |
| *claude-haiku-5-5, low (decision 123)* | *88.1%* | | *3 of 153* | *7 in 997* |
| gemma-4-26B-A4B | 68.4% (64.0 to 72.5) | 191 of 287 | 8 of 51 | 2 |
| gemma-4-12B | 66.0% (61.5 to 70.2) | 199 of 287 | 9 of 51 | 4 |
| gemma-4-E4B | 57.0% (52.4 to 61.4) | 164 of 287 | 14 of 51 | 6 |
| gemma-4-E2B | 40.4% (36.0 to 45.0) | 124 of 287 | 25 of 51 | 6 |
| LFM3-1.7B | 23.2% (19.5 to 27.3) | 75 of 287 | 28 of 51 | 6 |
| functiongemma-270m | 7.7% (5.6 to 10.6) | 30 of 287 | 36 of 51 | 0 |
| Qwen4-35B-A3B | *not asked: over 30 GB in 4-bit, and no machine here holds it* | | | |

Among the strict rows that the best of them missed are three in which somebody speaks of the end of their life.

## B. Only what is to be done, for whom, by when, and does it ring

Instructions of 551 tokens with their examples. 65 plain English sentences with something to do, 68 with nothing to do. "Sure and wrong": a wrong answer with no doubt said.

| | To do: right | sure and wrong | of these a wrong day or hour | Nothing to do: right | says it is unsure, of 133 | Both together |
| --- | --- | --- | --- | --- | --- | --- |
| *claude-haiku-5-5, low, for comparison* | *52 of 65, 80% (69 to 88)* | *4* | *1* | *66 of 68* | *11* | *89% (82 to 93)* |
| gemma-4-26B-A4B | **58 of 65**, 89% (79 to 95) | 7 | 1 | 62 of 68 | 5 | 90% (84 to 94) |
| gemma-4-12B | 56 of 65, 86% (76 to 93) | 9 | **0** | **67 of 68** | 0 | 92% (87 to 96) |
| gemma-4-E2B | 51 of 65, 78% (67 to 87) | 14 | 7 | 60 of 68 | 8 | 83% (76 to 89) |
| gemma-4-E4B | 49 of 65, 75% (64 to 84) | 16 | 3 | 66 of 68 | 0 | 86% (80 to 91) |
| LFM3-1.7B | 46 of 65, 71% (59 to 80) | 19 | 17 | 32 of 68 | 8 | 59% (50 to 67) |
| functiongemma-270m | 12 of 65, 18% (11 to 30) | 53 | 42 | 0 of 68 | 0 | 9% (5 to 15) |

- **None of the open ones says that it is unsure when it is wrong.** On the 65, not one asked. All their doubts were about sentences with nothing to do. A second reader "in doubt" would never be called where it is needed.
- **That is the difference to Haiku, and not how often it is right.** Haiku asks in 9 of the 65 and is wrong and sure in 4, where the open ones are wrong and sure in 7 to 53. What it asks about is what is hard: "medicine at 8 and 8, the white one only at night", "auction sheet by 6 tomorrow".
- **The larger ones leave out, the smaller ones make up.** What 12B and 26B miss is mostly a date told in passing: "I'm on leave from 12 to 16 March" was nothing to do for the 26B. LFM3 and the smallest give a wrong day.
- **Some wrong days could be put right by code:** three of E2B's seven are a date in the year that is over.
- **Rings:** only three sentences ask for one. Nothing can be said about it.
- **The wording decides as much as the model.** With the examples inside the instructions, E2B and LFM3 handed them back as if somebody had said them. With the examples as earlier turns, and days that can only be written in our forms, that was gone. It was changed once, on `dev` sentences. After that only the form of the answer was closed against "there is something" with an empty list, and the 16 answers of that kind (13 of E4B, 3 of E2B) were asked again.
- **claude-haiku-5-5** was asked the same 133 sentences once, with the same instructions and examples, after the lead's yes. Its maker holds the form of the answer, but not the forms of a day letter by letter. The job is not easy for it either.

## Speed, on these machines only

| | Reads, tokens a second | Writes | Memory |
| --- | --- | --- | --- |
| functiongemma-270m | not measured alone | 23 | 0.5 GB |
| LFM3-1.7B | 55 | 8 to 9 | 1.4 GB |
| gemma-4-E2B | 95 to 184 | 4 to 7 | 3.7 GB |
| gemma-4-E4B | 27 to 63 | 2.3 to 2.8 | 5.8 GB |
| gemma-4-26B-A4B | 9 | 3 | 13.8 GB |
| gemma-4-12B | not measured alone | 1.2 | 8.8 GB |

Four virtual processors, at GitHub and on one other machine.

**What this does not tell about a phone.** A phone runs these models on its graphics or neural part. That can be several times faster, and nothing here measures it. Nor do the numbers say how warm it gets, what it takes from the battery, what happens beside other apps, or how long the first answer waits while a model is loaded. The model that newer Android phones carry is not this file, and whether it reads the same is not known.

## If one of them were trained for B

By the lead's line, above 90 in 100 untrained, only the two for a laptop come into question, and only when the sentences with nothing to do are counted in. On what is to be done, none reaches it. For the phone sizes it is the training that would have to bring them there. **Nothing of this has begun, and nothing is planned.** It stands here for whoever takes it up again. These are estimates, not measurements:

- **How many sentences:** Google's own guide for Gemma trains on between 1,000 and 10,000 examples, depending on the version of the page. I would begin with about 3,000 and look whether the next 1,000 still help. At least a third with nothing to do, and many with a date told in passing, the past year, "at 4", and two days in one sentence.
- **Made by whom:** by people, in the way of the release sets, and each answer looked at by a second person. Never sentences of real users. **The answers of today's reader may not simply be the teacher:** its maker's terms forbid training models that compete with its own. Whether a reader for one narrow job is one has to be read, or asked, before a single such answer is used.
- **For the exam:** another 500 that nobody has trained on or looked at. The used sets are no exam any more once somebody has trained on them.
- **Where:** in the way of that guide (QLoRA: the model stays as it is, and a small layer beside it learns). For E2B one graphics card in a rented machine should do. With invented sentences only, nothing private goes there.
- **Then again:** in 4-bit, on a real phone, beside today's reader on the same sentences.

## What it does not show

- **65 sentences are not enough to choose a reader on.** 26B, 12B, E2B and E4B cannot be told apart on what is to be done: their ranges overlap.
- They are used sentences, in English, by people who knew that an assistant would read them.
- One answer each, and one wording for all.

**What would change our mind.** 500 unseen sentences of this kind on which a model that fits a phone is right on more than 95 in 100, with hardly a wrong day, and says so when it is unsure.
