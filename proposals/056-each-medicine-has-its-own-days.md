# 056 Each medicine has its own days

**When: now. Size: a day with its tests. For whoever holds `resolve` and `secondLook` in `turn.ts`.** It is so in the version that is online (b28c0db2) and on `build/issue-86l` 350452d6. #107 gave each of two things its own day; medicines were left out of it, and they matter most.

**What is wrong.** The days of a medicine are read from the **whole** sentence, also when a model has read each part rightly. And `secondLook` cuts pieces away, and does not notice when the days went with them.

**Proof.** The real engine, Wednesday 23 December 15:26, a stand-in for the model that reads **everything rightly**:

| Said | Vidura |
| --- | --- |
| "Take Metformin every day at 8 pm and Methotrexate every Sunday at 8 pm" | "Metformin, **every Sunday**, at 20:00. Is that right?" Yes, and Yes: Metformin rings **once a week** |
| "Remind me every Sunday to call Asha at 9 pm, and to take Methotrexate at 8 pm" | files Methotrexate for **every day**. "Two things, both kept.", nothing asked |
| "Take Methotrexate at 8 pm and call Asha at 9 pm. Both on Sundays" | the same: **every day**, nothing asked |
| "Take Metformin every day at 8 pm, and pay the rent every month on the 5th" | "Metformin, **every month**. Is that right?" |
| "Take Metformin at 8 pm and do yoga at 7 am" | the first button is Metformin at **20:00 and 07:00** |

**What it costs to leave it.** Rows 2 and 3 make a weekly tablet a daily one, and nobody is told. Methotrexate is a medicine where that is dangerous. Row 1 is how anybody with two medicines speaks, and one hurried Yes takes away six doses of seven.

**The smallest change,** tried and thrown away, some 15 lines:

1. A task or an event is read from its own words (`wordsEach`), and only where every piece of the sentence has an owner.
2. **For a medicine that is not enough.** Its own words count alone only where the reader says no more than they do, **and** they say how often themselves, or no rhythm of the sentence can be meant for it too. Else the whole sentence is read, and it is asked, as today.
3. `secondLook`: where the reader has a rhythm or an end that the pieces left over do not say, it looks at the whole sentence again.
4. `wordsEach` does not cut at "and" in front of a day or a figure: "Monday **and** Thursday".

| | Before | With it |
| --- | --- | --- |
| 36 pairs of a daily and a weekly medicine, Yes to each question: a wrong rhythm | **36** | 0 |
| 17 sentences where one "Sunday" is meant for both: filed for every day, unasked | **6** | 0 |
| the same, and the reader slips to "daily" | 0 | 0 |
| 90 pairs of a medicine and something else: asked | 54 | 20 (18 are a weekly medicine, which is always asked) |
| 144 pairs with a daily medicine: right, and nothing asked | 52 | 138 |
| of those: the first button has the other thing's hour | 80 | 6 |

All 418 tests of `assistant` and all 1,285 of `engine` are green with it, and **none had noticed the fault**. The 500 recorded answers score the same as before, 484 right.

**A warning.** My first version had only step 1. It was right in all 144 pairs, and it filed "Every Sunday call Asha at 9 pm and take Methotrexate at 8 pm" for **every day**, against a reader that said Sunday. My own table of 17 showed it; I had not run the tests on that version. My second gave moves their own words too, and "the morning one" was no longer found; `held.test.ts` noticed that. So the table of 17 belongs in the tests first, and a planted fault for step 2 and one for step 3.

**Left:** "Take Metformin at 8 pm and do yoga at 7 am every Monday" still offers 07:00. Better: a button for each reading, "every day" and "every Monday".

**Not tried:** a real model; other languages; three medicines; two devices. How often people say this is not known.

**The four questions:** nothing new is read, kept or sent.
