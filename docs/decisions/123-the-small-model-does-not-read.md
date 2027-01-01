# 123: The small model does not read the sentence, alone or first

Holds in part: the job `understand` is gone, and nobody has measured this for `act`, see [226](226-one-road.md).

**M1, 22 December 2026. Closed by the lead** for `understand`, until there is a newer small model.

**Choice.** `claude-haiku-5-5` stays with the short jobs. With thinking it reads much better than without (decision 041 had 70 to 73% on unseen sentences), and still not well enough.

| Used sets, 453 sentences that reach a model | Answers | Right | Strict rows missed | Wrong sums, nothing asked | Middle, 95th wait | Tokens out |
| --- | --- | --- | --- | --- | --- | --- |
| Today, the saved answers | 453 | 98.0% | 0 of 51 | 0 | | |
| Haiku, low | 997 | 88.1% (85.9 to 89.9) | 3 of 153 | 7 | 1.0 s, 2.8 s | 144 |
| Haiku, low, short answers | 906 | 87.3% (85.0 to 89.3) | 3 of 102 | 8 | 1.3 s, 3.0 s | 213 |
| Haiku, medium, short answers | 453 | 90.3% (87.2 to 92.7) | 0 of 51 | 2 | 2.0 s, 3.7 s | 339 |
| Haiku, high, 91 of them | 91 | 94.5%, where today has 97.8 | 0 of 51 | 0 | 2.6 s, 4.9 s | 480 |

The first look at 91 sentences had shown no strict miss and three more errors than today. On all of them it is one error in ten. **Ninety sentences are not enough to choose a reader on.**

## The small one first, the larger one in doubt

Worked out from the same saved answers with `doubts.mjs`. "Lets through" is a wrong reading that no check doubted.

| The second reader is asked when | How often | Lets through |
| --- | --- | --- |
| it says itself that it is unsure | 6 of 100 | 10.3 of 100 |
| two answers of one setting do not agree, or unsure | 28 to 35 | 5.3 to 6.5 |
| the same, or the sentence is in another language, a sum is not accounted for, three acts | 54 to 57 | 2.8 to 3.4 |
| two different settings do not agree, or unsure | 54 | 1.5 |
| any two of five answers do not agree, or unsure | 67 | 0.7 |

Put together on all 453 sentences, two answers of the low setting and the short form of today's reader (decision 125) in doubt: the second is asked for 28 of 100, 92.6% right, 5.2 points under today (3.0 to 7.5), 8 wrong sums, one strict miss, and a 95th wait of 4.7 seconds where today has 3.0.

- What a check lets through comes on top of what the larger reader gets wrong itself.
- A model that is wrong is mostly wrong the same way twice. Agreement finds slips and not misunderstandings.
- Whoever is asked about twice waits for two models, one after the other. As soon as that is more than one sentence in twenty, the 95th wait is longer than today's, and the bar of decision 120 says no.

## The two jobs that speak

46 answers each: medium effort is right on 34 where today has 45, high on 42 with a 95th wait of 4.3 to 5.7 seconds. Not followed further.

## What would change our mind

A newer small model. `ask.mjs --ways ...` on all sentences, not on a part, and then the table above with `exam.mjs`.
