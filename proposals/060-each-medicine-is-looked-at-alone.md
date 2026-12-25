# 060 Each medicine is looked at alone

**When: now, after #108. Size: half a day with its tests.** For whoever holds `secondLook` in `turn.ts`. It is so on `build/issue-108` db58ad33 and online (b28c0db2). It is the rest of 057, and the same with a model.

**What is wrong.** `secondLook` checks a model against the phone's own rules. By now it knows the words of each medicine, but it puts them together again with a comma and reads them as **one**. Two rhythms side by side are then "not understood", and the first button is a rhythm that nobody said, for one thing with both names.

**Proof.** The real engine, Wednesday 23 December 15:26, a model that reads everything rightly:

| Said | The first button |
| --- | --- |
| "Take Methotrexate every Sunday at 8 pm and Folic acid every day except Sunday at 8 pm" | "I did not understand 'every Sunday, acid every day except Sunday'." **20:00, every Wednesday** |
| "Take Alendronate every Sunday at 9 am and Methotrexate every Sunday at 8 pm" | "I did not understand 'every Sunday, every Sunday'." **09:00, 20:00, every Thursday** |
| without a model: "Take Ecosprin daily at 8 am and Shelcal on Sundays at 9 am" | **08:00, 09:00, every Sunday** |

One tap, and there is one record called "Take Methotrexate every Sunday at 8:00 pm, Folic acid every day except Sunday at 8:00 pm", every Wednesday. The day is only the day on which it was said.

Ten pairs of names in the first form, both orders, nothing on record: 20 of 20 end like this, with a model and without. The third form without a model: 12 of the 12 whose names are told apart.

**What it costs to leave it.** The first row is a usual way to take these two together, so somebody will say exactly that. The parts are each understood: alone, `takenApart` reads all of them rightly.

**The smallest change,** tried and thrown away, some five lines:

1. Where every medicine has its own words and nothing stands behind that may be meant for all, `secondLook` looks at **each alone**. If all agree with the reader, what was read stands. Else the way of today.
2. "Every day except Sunday" beside a medicine with days of its own is said of the other one (`dayWords`). "Both except Sunday" and "..., but not on Sundays" are asked as before.
3. `dosesEach` is not held back by `saysWhen`, which does not know "daily" and "on Sundays".

| All forms and names, on record or not | db58ad33 | With 059 | With 059, 060 and 061 |
| --- | --- | --- | --- |
| 200 with a model: right | 112 | 160 | **200** |
| 200 without: right | 84 | 120 | **200** |

All 418 tests of `assistant` and all 1,307 of `engine` are green with all three. The 540 of 059, where a weekly tablet must not become a daily one, were played with all three in: none does.

**Still open, and I would do it next:** where two rhythms are really not understood, no button should put one of them on two names (057, step 2). In that table one record still gets both names 156 times in 540, for example at "both on Sundays". The days are then the ones that were said, and the name is wrong.

**Not tried:** a real model, other languages, three medicines.

**The four questions:** nothing new is read, kept or sent.
