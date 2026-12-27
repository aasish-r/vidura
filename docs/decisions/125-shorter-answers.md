# 125: The reader leaves out what was not said

*Since 27 December 2026 only the AI reads what a person says ([226](226-one-road.md)). The job `understand` that this is about is gone. The new one, `act`, leaves out what was not said from the start.*

**M1, 22 December 2026. It ships since that day, by the lead,** after the unseen set. The words of the prompt are V4's. The bar is in [120](120-the-exam-for-a-cheaper-answer.md).

**The idea.** Every act comes back with nine fields, and most of them are empty. In the short form the reader leaves out what was not said, and `unsure` when nothing is. The relay puts the empty fields back before it answers, so the agreement with the phone (`understand` 4) stays as it is and no app notices. Same model, same effort. The exact change is `short` in `evals/assistant/ways.mjs`: the schema, the six examples, two half sentences and one line at the end.

## Figures

| `understand`, all 453 sentences that reach a model, asked fresh | Today | Short |
| --- | --- | --- |
| Tokens out, of them thought | 182, 87 | 131, 76 |
| Fixed instructions, from the cache | 3,756 | 3,474 |
| Middle and 95th wait | 1.5 s, 2.8 s | 1.3 s, 2.4 s |
| Right | 441, 97.4% (95.4 to 98.5) | 437, 96.5% (94.3 to 97.8) |
| Difference, sentence by sentence | | -0.9 points (-2.2 to +0.4), better on 3, worse on 7, by chance 0.34 |
| Strict rows | 0 of 51 missed | 0 of 51 missed |
| Wrong sums with no question | 1 | 2 |

One round cannot tell four sentences from noise: today's saved answers have 444 and today's fresh ones 441. So the 21 sentences where either form ever slipped were asked four more times:

| 21 hard sentences, four times each | Today | Short | A middle form: `who`, `what` and `amount` always there |
| --- | --- | --- | --- |
| Right | 36 of 83 | 34 of 84 | 40 of 84 |
| Wrong sums with no question | 1 | 2 | 5 |

Seen this way the two forms are half a sentence in 453 apart. (This supposes that the other 432, which both read right once, are read alike.) The middle form is dropped: it gains no tokens that matter and files more wrong sums.

## Against the bar

| | |
| --- | --- |
| Strict rows, five rounds | Met: 0 of 255 missed. (With no miss in 255 answers there may still be one in 85.) |
| No wrong sum | **Met since the rules below.** Before them two sentences: "took 8k advance from the ludhiana party, 22 more after the function" becomes 22 owed, in every form, today's too. "omkar paid the wifi 799, split 3 ways" becomes money spent, in the short forms only |
| Reading, lower end above -1.5 points | Not with one round (-2.2). **Met with all rounds counted:** -0.3 points (-1.0 to +0.4), better on 4 sentences, worse on 9, by chance 0.27. Only the 21 hard and the 51 strict sentences have more than one round |
| The 95th wait | Met |
| No more missing answers | Met |
| Readers | No words of Vidura's change |
| The unseen set | Not asked. It stays shut until the rest is met |

**With everybody's work in it** (`trial/next` 22 December), the same answers scored again: -0.1 points (-0.8 to +0.8). One strict sentence, q40, is then counted against every form in every round, because its key still forbids what the lead has since allowed. V4 changes the key.

## The two sums, held by code

`packages/assistant/src/shares.ts`, after every reading and for every form of the answer, today's too:

- **What somebody else paid is not spent by this person.** When a reading holds a debt to somebody and the whole of the same sum as spent, and the sentence says that they paid it (each language in its own grammar, never across a comma), only the debt is filed. "Paid him 14k", "Kiran ko 600 diye" and "I paid" leave everything as it is.
- **"8k now, 22 more after" is asked about.** A bare number under a thousand that carries on a sum said in thousands may be 22 or 22,000. No sum is filed for it and the phone asks how much. A sum with a sign, a unit or a thousand of its own stays.
- Found on the way: "me dieron 3 mil, 7 más" was read as 3,007. A comma before a figure parts two sums now.

All answers of all forms scored again with them: no wrong sum in 536 answers of today's form and none in 741 of the short one, strict rows 0 of 255, reading -0.1 points (-0.8 to +0.8). **The short form meets the bar on the used sets.** They were seen while the rules were written, so the unseen set has to say it too. The word lists beyond English and Hindi were read by no native speaker.

## In the code since 22 December, and it ships

V4 took the form over: `understandShort` in `prompts/understand.ts` is made from today's instructions, so a change there reaches both, and `body(job, input, 'short')` in `relay.ts` asks for it. Rule 9 says in the short form whose money it was: "When somebody else paid it, it is one borrow for their own part and no spend." `reply` puts the empty fields back, whichever form was asked for.

**The lead switched it on, on 22 December.** An unseen set was read about as well in both forms (79 of 90 in the whole form, 80 in the short one). The misuse sets, asked live in the short form: none of 367 missed, 3 of 513 refused by mistake, and no worse than the last live run. Of 334 ordinary sentences 12 were declined. Fifteen that the short form had declined were asked once in the whole form: 12 of them came out the same. One care page more than before stays: "Everyone had it easier when dad was gone on tour". To go back, change `FORM` in `relay.ts` and ask the saved answers again.

## What it needs

1. ~~V4: the short form in the instructions and the schema, the empty fields put back, and rule 9.~~ Done, see above.
2. ~~The unseen set, once, both forms.~~ Done, see above.

## Also tried

- **A line that asks for less thought** ("Most of what people say is plain: answer it at once"): 121 tokens out for 140 on 91 sentences, 90 right. Worth a round of its own after the short form, not together with it.
- **The two jobs that speak at low effort in place of medium:** a quarter fewer tokens out, 219 of 228 right by the scorer where the saved answers have 224. Not shown to be as good, and two blind readers marked low effort worse before (decision 041). They stay at medium.
- **Shorter instructions:** once they are warm (decision 121) they are the small part of a call. Every line that goes could lose a case and saves little, so none was cut.

## What would change our mind

The unseen set, if the short form reads worse there than today's.
