# 062 Unplanned spending comes out of the next deposit of one fund

**Decision.** One fund gives way. When money is spent that no plan knew of, that fund's next deposit gets smaller, and then the one after it. "It costs" names the fund. "Free to spend" does not come back; Have and owe says "Not promised yet".

**Which fund, for a real person**

| They have | Then |
| --- | --- |
| one saving goal of their own in that currency, with a deposit planned | that one, without a question |
| several | the one they marked. With no mark the choice asks once, "Which one gives way?", and keeps the answer as the mark |
| only funds that are shared | none by itself. A shared one only when the person marked it |
| none, or none with a deposit planned | no fund is named. The choice says that it comes out of the account, and whether the balance is known |

**How.**

- `givesWay` in `packages/core/src/futures.ts` is the only place that answers this. The choice, the page of a goal, the page of a line and Have and owe ask it.
- The mark is `takesSpare` on the fund. One fund in each currency has it. The page of a goal shows whether its fund gives way, and moves the mark there in one change.
- A mark on a fund that was dropped or reached counts as none. A marked fund that nothing goes into gives nothing, and no other one is taken in its place.
- "Save 10,000 a month for Goa" is a deposit that is planned: a payment to oneself that repeats. Said again, it is changed and not doubled. With no day said it is the first of the next month, and the answer says that day.

**Weighed.**

1. *One fund gives way.* Every yes names its no.
2. *Free money first.* Honest about cash, but most choices then cost nothing that can be seen, until the money is gone.
3. *Ask each time.* A question too many. It is asked once, and only where the records cannot answer it.

**What it cost to learn.** Only the example life carried the mark, and all tests and pictures live in it. So nobody saw that "It costs" never named a fund for anybody else, and that no sentence could plan a deposit at all. `gives.test.ts` therefore starts from an empty life that is only spoken to.

**What would change our mind.** Testers who say "but I had the money".
