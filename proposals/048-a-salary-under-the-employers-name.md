# 048 A salary that comes under the employer's name is the salary

**When: before the first testers. Size: an hour for the salary, half a day for the rent. For whoever holds money.** Tried on `build/issue-97` 9824053e. The line it turns on is the same on `build/first`, `step9` and `mail`.

**What is wrong.** "Salary 90,000 on the 1st of every month" is on record. The bank's statement says "NEFT CR-ACME TECHNOLOGIES PVT LTD, 90,000", as most banks print it. `planned` in `match.ts` joins the two only when the name fits or the paper prints a word like "salary". Otherwise it is a new payment, the salary stays open, and the money is counted twice. Nothing is asked. A payment that has **happened** and was said is treated more kindly there: the same sum a day apart is joined when it is the only one.

**Proof.** The real engine and invented statements. The readings are written by hand; no model was called. 10,000 in the account, the salary comes on 31 December, one day early.

| | Paper prints "SALARY" | Paper prints the employer |
| --- | --- | --- |
| It says | "1 entry. It was here already." | "1 entry. It is new." |
| "Shall I buy a sofa for 1,50,000 on 3 January?", asked on the 31st | "runs ₹50,000 short" | **"₹1,50,000 comes out of the account"**: it fits |
| On the 1st they tick "Salary" as well | nothing left to tick | **the account shows 1,90,000. There is 1,00,000** |

When it comes on the very day, the sofa is right again a day later, but "Salary" stands open for good, each month.

**The rent has the same gap the other way.** "Rent 20,000 on the 5th", paid on the 2nd to the landlord's own name: the payment is new and "Not sorted yet", and the rent of the 5th is still to come. That errs on the careful side.

**What it costs to leave it.** It is the mistake of 045 and 046 by a third door, and an ordinary one: many are paid on the last working day. The purchase that "fits" is the harm.

**The smallest change,** 3 lines in `planned`, tried and thrown away:
1. **Money that comes in:** exactly the sum of a turn that repeats, within the days that hold already (4 before, 7 after), is `maybe`. `fileLines` joins a `maybe` only when nothing else could fit.
2. **What was joined once is known the next time:** if an earlier turn of the same thing carries a statement's words with this name, it is the same. No new field: the words are in `from`. A salary that rose by 1,500 in the second month is joined too, and so is a rent that was named in January and not in February.

All rows above are right with it. The 110 tests of `money` and the 35 of `papers` and `said-again` are green. **No test had noticed the fault either.**

**Why money out is not joined in the same way.** A friend who sends back exactly 90,000 on the 30th would be taken for the salary. Then the real one comes, is filed as new, and the sum is right again; until then Vidura counts too little. With money out it is the other way round: a loan of 20,000 to Kiran would close the rent, and money would look free that is not. So that needs a question on the paper, once: "₹20,000 to Kiran on 2 January. Was that the rent?" After a yes, point 2 knows the name.

**What is not good in my version**
- The friend's payment is called "Salary" from then on, and that name is known as the employer's. It needs a way to say "that was something else".
- If the friend's and the salary stand on one paper, neither is joined, and "Salary" stays open, as today. The one on the very day should win.

**To bring along.** The table as a test, with the sofa and the balance as the judge; a planted fault for each of the two points. **Not tried:** a real bank's paper, bank mail, two accounts.
