# 041 Money is counted on the day that was said

**When: before the first testers. Size: an hour with its tests. For whoever holds money.** Online as well, by reading (b28c0db2 has the same two lines).

**What is wrong.** Two things that meet at the turn of a month.

1. `lastDay` in `told.ts` puts what is over on the last day of the name that stands beside it. It does so also when the model wrote `today` and was right, because the day belongs to something else.
2. `understood` in `first.ts` says "I will count ₹5,000 **in this month**", whatever month the payment stands in.

**Proof.** On `build/issue-86d` a88ba698, a whole engine. Friday 1 January 2027, the model's reading written by me and right each time:

| Said | Answer | On record |
| --- | --- | --- |
| "concert on Sunday at 7 pm, tickets were 1800" | "… keep Sunday at 19:00 for Concert, and count ₹1,800 under outings" | concert 3 January, tickets **27 December** |
| "Movie on Saturday, tickets cost 600" | "… and count ₹600 under outings" | **26 December** |
| "Paid 5000 for the hall on Saturday" | "I will count ₹5,000 **in this month**" | **26 December** |
| "Paid the plumber 700 on 20 December" | "I will count ₹700 **in this month**" | 20 December, which is right. The answer is not |

**A real saved answer has it too:** `q09`, "lent gareth 40 quid fri, he gave 25 back today". The model wrote `today` for the 25. Our rule files them on Friday. The evaluation does not notice, since the case asks for no day there.

The first row was found by somebody who had not seen our rules and wrote 200 ordinary sentences.

**What it costs.** A payment stands in the wrong week, and at the turn of a month in the wrong month, and the answer names no day. Nobody would look for it.

**The smallest change.** I tried both and threw them away:
1. In `lastDay`: when the model wrote `today`, it stays. `now === today ? a`, in place of the exception for the same weekday, which it contains.
2. In `first.ts`: a payment of another month with no kind of its own gets no sentence there. The usual answer stands then, and it is a good one: "₹700, plumber, Sun 20 Dec."

With both, all 416 tests of the assistant and all 1,117 of the engine are green. The saved answers score as before (484 of 500, 86 and 83 of 90), and `q09` is right.

**What it gives up.** "Paid 600 on Sunday", where the model wrongly writes `today`: that is put right now, and would no longer be. In the saved answers 12 sentences name a weekday beside something that is over. In none of them did the model slip that way. That is few. If it should be kept, the narrower rule is: `today` stays when the sentence says "today", or when something else in it is on that day. It leaves the hall wrong.

**Left as it is:** a payment of another month that has a kind ("under food") is still answered without its day. It says nothing untrue.

**To bring along.** The rows as tests, a day for the 25 in `q09`, and a planted fault for each point. And a reader who had no part in it, with ordinary sentences about what was paid on a named day.

**Touches:** `told.ts`, `first.ts`, tests, `breaks.mjs`. What was filed on a wrong day before is not moved.
