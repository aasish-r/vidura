# 204. Money that is said for a plan hangs on that plan, and is an entry like any other beside

Holds in part: `for-plan.ts` is gone: the AI says which plan the money was for, and without it the words are only kept, see [226](226-one-road.md).

25 December 2026, V1, on the owner's order in issue 142. Changed on 27 December, when the owner brought money back: until then a sum that belonged to no plan was only a note.

**The choice.** "Spent 200 on the website for my project" is an entry of its kind, out of an account, as every payment is. It serves that project beside: the page of the project shows what was told so far, each currency by itself, and leads to its entries. The same goes for a goal, and for a piece of work that somebody took on (`packages/engine/src/work.ts`). "Lunch 400" is an entry and hangs on nothing.

**Weighed**

1. *A new field on the project that holds its sum.* An older version would not know it, and a correction or an Undo would need rules of their own.
2. *An entry that only serves the plan, without an account.* The rule of the records forbids it: nothing can be given to a plan that did not move. Loosening that rule would let a broken entry through on every device.
3. **The whole entry, as it always was, with the plan it serves.** Chosen. Every version reads it, Undo and corrections work as they are, and what was paid for a plan is in the month as well.

**What follows**

- Two names that fit are asked about once, with "None of them" beside. The whole name counts before a part of it.
- "It was for the Goa trip" hangs a payment on that plan, or takes it over from another one. What came in, and what was no money, is never moved, and that is said.
- A correction without a currency keeps the one of the entry. A payment in dollars does not make a bare "500" dollars; an account in dollars does.
- What a model is asked stays as it was. Which plan was meant is found on the device, in the person's own words (`packages/assistant/src/for-plan.ts`).
- A phone without a model reads money for a plan only where the sentence says one thing. "…and took my tablet" is a second one, and is left to be read or kept.
- The rules about doses see a sentence before any of this.

**The four questions.** *What new thing can be read, by whom?* Nothing. *Who could misuse it?* Whoever holds the unlocked phone sees what a project cost, as before. *What stops them?* The lock, as before. *When that fails?* No more than before. The last answer goes to the model with the next sentence, also "₹400, lunch, today."; of a note it says only that there is one.

**What would change our mind.** People who keep money for many plans and miss a sum across them, or who say sums that are often put with the wrong plan.

Held by: `packages/engine/test/plan-money.test.ts` "stands with the project, is corrected in its own money"
Held by: `packages/engine/test/plan-money.test.ts` "a sum that belongs to no plan is an entry and hangs on none"
Held by: `packages/engine/test/plan-money.test.ts` "a dose beside money is never lost in it"
Held by: `packages/engine/test/old-entries.test.ts` "it can be forgotten, on both devices"
