# 059 Vitamin D is not Vitamin B12

**When: now, with #108. Size: an hour with its tests.** For whoever holds `own-words.ts`. It is so on `build/issue-108` db58ad33, and online (b28c0db2), where it goes wrong with any two names.

**What is wrong.** #108 gives each medicine its own words. `wordsEach` finds out whose they are by the words of the name, but it leaves out every word under three letters and looks at five letters of the others. Then "Vitamin D" and "Vitamin B12" are the same name, and so are "BP tablet" and "vitamin D tablet". Nobody can be told apart, so the whole sentence counts for both, and the fault of 056 is back.

**Proof.** The real engine, Wednesday 23 December 15:26, a stand-in for the model that reads **everything rightly**, and the same without a model:

> "Take Vitamin B12 every day at 8 pm and Vitamin D every Sunday at 8 pm"
>
> "Vitamin **B12, every Sunday**, at 20:00. Is that right?" Yes · "Vitamin D, every Sunday, at 20:00. Is that right?" Yes

Four pairs with such names (Vitamin B12 and D, C and D3, BP tablet and vitamin D tablet, BP medicine and bone medicine), four ways to say it, both orders, Yes to each question, nothing on record:

| | db58ad33 | With the mend |
| --- | --- | --- |
| with a model: right | 0 of 32 | 32 |
| without: right | 0 of 32 | 32 |
| six pairs with names that differ (Folic acid and Methotrexate, ...): right, with a model | 48 of 48 | 48 |

And one that is filed **unasked**: "Next Sunday take Vitamin D at 8 pm and Vitamin B12 every day at 9 pm", where the reader slips and calls both daily, makes Vitamin D a tablet for **every day**.

**What it costs to leave it.** "BP tablet" and "vitamin D" are what people call them, more often than Metformin. All the tests of #108 use long names that begin differently, so they are green.

**The smallest change,** tried and thrown away, two lines: in `wordsEach`, a piece that holds the **whole name** of exactly one act (the longest, as whole words) belongs to that one. Only where that says nothing are the words counted, as today.

**A table of what must not happen** was played beside it, by the warning in 056: 18 sentences where one "Sunday", an "except" or an end may be meant for both, three pairs of names, nine ways for a reader to slip, and no reader: 540. A weekly tablet filed for every day, unasked: 6 before, **0** with it. No case is filed unasked that was asked before.

**To bring along:** the four pairs in the first test of `each-days.test.ts`, and a planted fault for the new line.

**Not tried:** a real model, other languages, one name inside another ("Telma" beside "Telma H").

**The four questions:** nothing new is read, kept or sent.
