# 045 A bill that is said again is one bill

**When: now, before the first testers. Size: half a day with its tests and a reader. For whoever holds money.** It is in `trial/step9-ready` 266d38ec and in `build/issue-95` 4fa45643 alike, and online (b28c0db2): there all four rows end the same way. The sofa below was tried there too and says nothing: it "fits" with one salary as well.

**What is wrong.** A payment that repeats is filed anew each time it is said. Nothing is asked and nothing is said. The rent went up, or somebody is not sure that it was taken in and says it once more: from then on there are two.

**Proof.** A reader's answer written by hand, in the form the tests use. No model was called. Balance 80,000; for the sofa 10,000.

| On record | Said | Afterwards |
| --- | --- | --- |
| Rent 20,000 on the 5th | the same sentence again | two rents of 20,000 on 5 January and 5 February |
| Rent 20,000 on the 5th | "Rent is now 22,000 every month on the 5th" | 20,000 **and** 22,000, each month |
| Netflix 649 on the 12th | "Netflix is 799 every month on the 12th now" | both |
| Salary 90,000 on the 1st | the same sentence again | **two salaries** |

**The last row is the worst.** "Shall I buy a sofa for 1,50,000 on 3 January?" With the salary said once: "the account runs ₹50,000 short", rightly. Said twice: **"₹1,50,000 comes out of the account", and it fits.** Vidura counts on money that nobody will pay.

Two things make it harder to mend by hand:
- "Paid rent" on the 5th closes one of the two. The other stays open.
- "Stop rent" asks "2 things fit that. Which one?" and offers "Rent, Fri 5 Feb" and "Rent, Fri 5 Feb".

And there is a push towards it: weeks later, "Rent is now 22,000", read as `correct` and naming no record, was "I kept your words but could not file them". So people say the whole sentence again.

**The product knows the rule already,** for one case only: a deposit into a fund that is said again "is changed and not doubled" (decision 062, `deposit` in `deeds.ts`). `money()` beside it has no such line.

**The smallest change.** Before a payment that repeats is filed, look for one that runs already, with the same name, the same direction, the same currency and the same person.
- The same sum and day: nothing is written. "Rent is on record already: ₹20,000, day 5, monthly."
- Another sum or day: **ask**, as for a medicine. "Instead of ₹20,000", "As well", "Leave it". Never changed in silence: two flats have two rents.

I tried it and threw it away: 10 lines in 4 files (`hands.ts`, `turns.ts`, `turn.ts`, `deeds.ts`). Every row above has one payment after "Instead", and two only after "As well". The sofa is 50,000 short again. All 1,568 tests of the engine and the assistant are green with it. **No test had noticed the fault either.**

**What is not good in my version**
- **The day that nobody said.** "Rent is 22,000 every month now" gets today's date before my line sees it, so "Instead" moves the rent from the 5th to the 22nd. It is the trap of 044 again. What was not said has to stay as it is, so the check needs to know whether a day was said.
- The question is in English only. It needs its line in all languages.
- Names are compared letter by letter. "House rent" beside "Rent" is still two.
- A rise should count from its day on. Months that are over and were never marked would get the new sum.
- The size of the opening was not measured.

**To bring along.** The rows above as a test, held against the records of two months and not against the line; the sofa; one planted fault that takes the check away; and labels for "Stop" that tell two of one name apart.

**Not tried.** What the real reader writes for "Rent is now 22,000". Two devices that each hear it. A bill that came from a statement or a mail beside one that was said.

**Beside it, smaller, not measured further.** The same holds for an appointment: "Yoga every Sunday at 9 am", after eight, leaves both. That is seen on the day and costs no money, so it can wait.
