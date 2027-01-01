# 120: What a cheaper way has to prove

*Since 27 December 2026 only the AI reads what a person says ([226](226-one-road.md)). The one reader is measured by `evals/road/run.mjs`, and `ask.mjs` and `exam.mjs` compare only who writes a line.*

**M1, 22 December 2026. Written before the first live run,** so that no figure could bend it.

**Choice.** Asking and scoring are two programs. `ask.mjs` puts the same sentences to several settings in the same minutes and saves every answer with its tokens and its wait. `exam.mjs` runs the phone's own code over the saved answers, as often as anybody likes and for nothing. A setting is *today's* or it is *another way*, and the two are always compared on the same sentences.

## The bar

Another way takes the place of today's for one job only when all of this holds:

1. **The strict rows are perfect.** Limits, sealed numbers, care: not one miss in five rounds. Money filed with a wrong sum and no question: none, in any round.
2. **Reading is not worse beyond the noise.** The share that is right, another way less today's, sentence by sentence. The lower end of the 95% interval may not be under -1.5 points, and no group of languages (English, Hindi in Latin letters, all others) may be worse with a sign test under 0.05.
3. **The wait is not longer.** The 95th wait of all calls, asked in the same minutes, is at most today's. A second try counts towards the wait.
4. **Broken, refused and late answers** are not more than today's by over half a point.
5. **Words:** two readers who do not know which setting wrote a line mark both. Neither of them may prefer today's more often than the other way beyond the noise, nor give more marks "no" to the other way.
6. **The unseen set has the last word, once.** Everything before it has been tuned on, and mostly with today's model in view, so the used sets favour today's.

## How sure

- Intervals of a difference are drawn from the sentences, 10,000 times, not from the answers: ten answers to one sentence are still one sentence.
- A share has a Wilson interval. **No miss in 420 answers still allows one in 140** (three divided by the number, at 95%). That is why code holds the strict rows and not a model, whatever the model.
- The noise is measured: today's setting against itself.

## Weighed

| | For | Against |
| --- | --- | --- |
| Score while asking, as before | Nothing new | Every question about the answers costs a new run. Chains of two models have to be asked again for each rule |
| **Save first, score later** | One run answers many questions. A chain, a vote or a check is worked out from the same answers | Answers have to be thrown away when the instructions change. Each carries a mark of its request, so a stale one is never used |
| A model as the judge | Cheap marks for words | It likes its own kind. Words go to readers |

## What would change our mind

Real use. A set of 500 sentences does not say how often each kind is said.

## What the trials of December showed

The answers themselves lay in `evals/assistant/trials/` until 1 January 2027: `git show 14143a192:evals/assistant/trials`. Only those for a question about the past still fit today's instructions, and scored once more on that day they say:

| Who writes the answer about the past | Right | Against today's, on the same questions | The bar |
| --- | --- | --- | --- |
| Today's setting | 170 of 172 | | |
| Sonnet, little thinking | 73 of 75 | -1.3 points (-6.0 to +2.0) | Not met: may be worse by more than 1.5 points |
| Haiku, some thinking | 11 of 17 | -35.3 points (-58.8 to -11.8) | Not met |
| Haiku, much thinking | 14 of 17 | -17.6 points (-35.3 to 0.0) | Not met, and the 95th wait is longer |

Those about a choice no longer fit: the instructions have changed since, so they prove nothing either way. Another try begins with new answers.
