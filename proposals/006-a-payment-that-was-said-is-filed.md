# 006 A payment that was said is filed

**When: now. It is money, and nobody is told. Size: an hour.**

**What is wrong.** "Paid the balance 3000 to the carpenter" makes no entry. The model reads it right, and then our own rule `leftOver` (`told.ts`) takes the amount for what is left of a sum and throws the act away. The person reads "Kept."

**Proof.** On `build/first` 2e7522f, `build/guardrails` e00e89c and `build/voice4` 64131a1, with a model that reads each sentence right:

| Said | Read by the model | Filed |
| --- | --- | --- |
| Paid the balance 3000 to the carpenter | spent 3,000 | words only, "Kept." |
| Paid the remaining ₹3,000 for the sofa | spent 3,000 | words only, "Kept." |
| Got the balance ₹12,000 from the tenant | came in 12,000 | words only, "Kept." |
| Paid ₹3,000 for the sofa | spent 3,000 | ₹3,000, sofa, today |

"Cleared the remaining 800 at the grocer" goes the same way.

The rule was written for "Gave Manoj back 5000, 15 left", when Haiku read. I took it out of the way of a sentence on 64131a1:

- the 500 saved readings: 491 right with it, 491 without it, and no wrong sum in either
- a perfect model in place of the real one: 459 of 462 with it and without it
- 175 of 175 tests of the package pass, because the rule's own test calls it directly
- the four sentences above are all filed

With the 230 saved answers of Haiku it changed one sentence, and that one was not wrong without it either.

**What it costs to leave.** Paying the balance is an everyday sentence. The month's sum is too low, and the person has read "Kept."

**The smallest change.** Take `leftOver` out. If V4 wants to keep it for the rare slip, it may only take away an amount when another amount in the same sentence stays filed, and "only 2000 left" needs a way of its own. Either way the sentences above become cases.

**What I did not check.** How often Sonnet would file "15 left" as money without the rule. The saved answers hold one answer for each sentence.

**Touches.** `told.ts`, `turn.ts`, one test. V4's area.
