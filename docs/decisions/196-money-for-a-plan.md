# 196. Money that is said for a plan stays with the plan, and any other sum is a note

25 December 2026, V1, on the owner's order in issue 142.

**The choice.** Vidura keeps no money record any more. "Spent 200 on the website for my project" is kept with that project, and its page shows what was told so far, each currency by itself. "Lunch 400" is a note in the person's own words. "The rent of 22,000 is due on the 5th" is something to do, and the sum stands in its words. Asked how much was spent, Vidura says that it counts only what belongs to a plan, and shows the notes there are.

**Weighed**

1. *A new field on the project that holds its sum.* An older version would not know it, and a correction or an Undo would need rules of their own.
2. *An entry that only serves the plan, without an account.* The rule of the records forbids it: nothing can be given to a plan that did not move. Loosening that rule would let a broken entry through on every device.
3. **The whole entry, as it always was, with the plan it serves.** Chosen. Every version reads it, Undo and corrections work as they are, and no page shows its account or a category.

**What follows**

- Two names that fit are asked about once. The whole name counts before a part of it.
- A correction without a currency keeps the one of the entry. Money for a plan in dollars does not make a bare "500" dollars.
- What a model is asked stays as it was. What it answers is turned into the above on the device (`packages/assistant/src/rests.ts`), and the engine refuses once more at the last edge, for a button that was drawn earlier.
- A phone without a model reads money for a plan only where the sentence says one thing. "…and took my tablet" is a second one, and is left to be read or kept.
- The rules about doses see a sentence before any of this.

**The four questions.** *What new thing can be read, by whom?* Nothing. *Who could misuse it?* Whoever holds the unlocked phone sees what a project cost, as before. *What stops them?* The lock, as before. *When that fails?* No more than before. One thing leaves less: the last answer goes to the model with the next sentence, and of a note it now says only that there is one.

**What would change our mind.** People who keep money for many plans and miss a sum across them, or who say sums that are often put with the wrong plan.

Held by: `packages/engine/test/plan-money.test.ts` "stands with the project, is corrected and taken back"
Held by: `packages/engine/test/plan-money.test.ts` "a sum that belongs to no plan is a note"
Held by: `packages/engine/test/plan-money.test.ts` "a dose beside money is never lost in it"
Held by: `packages/engine/test/old-entries.test.ts` "it can be forgotten, on both devices"
