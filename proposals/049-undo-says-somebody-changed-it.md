# 049 "Except Account, changed since then", and nobody changed it

**When: before the first testers, but nothing waits for it. Size: an hour. For whoever holds `commands.ts`.** Tried on `build/issue-99` 8f90c63c. The rule is as old as `build/first`.

**What is wrong.** The first lunch, loan, weight or task also makes something nobody spoke of: the account, the kind of spending, the side "Personal". Two devices that are apart each make them, under the same name. An Undo on one of them rightly leaves those alone, because the other device needs them. But it reports them as something that somebody changed.

**Proof.** The real engine, two devices, invented sentences, the button "Undo". "Lunch 200" on one device and "Lunch 340" on the other, then they meet:

| Taken back | It says |
| --- | --- |
| Lunch 200 | "I put it back, except **3 things**, changed since then." |
| Lent Kiran 200 | "I put it back, except **Account**, changed since then." |
| Buy milk | "I put it back, except **Personal**, changed since then." |
| Weight 71 | "I put it back, except **Weight**, changed since then." |
| any of them, on one device | nothing more, and rightly |

It is the same whether the two were linked before or after. In every row the thing itself **is** taken back in full, and the money is right.

**What it costs to leave it.** The first days are when these are made, and when somebody with a phone and a laptop tries Undo. They read that three things were not put back, cannot learn which, and it is not so. Undo is what allows Vidura to act without asking first.

**The smallest change,** one line in `case 'undo'`, tried and thrown away. What was left alone is not named when all three are true:
1. it is a line or a side (`role`);
2. this change had **made** it, and not changed it (the op has no `was`);
3. the change also did something else, and that did go back.

All rows above are then silent. Still named, as before: a task that was renamed elsewhere ("except Buy oat milk"), and a tracked line that both devices were asked for, where the line itself is what was taken back ("except Push-ups"). 205 tests of the engine are green with it, in the 12 files nearest to it, and types too. **No test had noticed the fault.**

**What is not good in my version.** If the other device renamed the account, that is no longer mentioned when the lunch is taken back. I think that is right: the lunch is gone, and the new name stays.

**To bring along.** The table as a test, with the two rows that must still be named, and a planted fault for each of the three points. **Not tried:** the pages, a phone, three devices, a payment read from a paper.

**The four questions:** nothing new is read, kept or sent.
