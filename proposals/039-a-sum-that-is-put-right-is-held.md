# 039 A sum that is put right is held against the records

**When: now, before `step9` goes online: two of the rows are new in it. Size: half a day with its tests. For whoever holds money, read by O2.**

**What is wrong.** `keepsTo` in `deeds.ts` asks before anything is written whether the records will hold what the answer says. Since #88 it asks that of a medicine as well. Of a sum it asks nothing. And `correct` rewrites what it cannot change as **money spent**: `this.legs({ ...x, do: 'spend' })`. It does so for every payment of more than two parts, for every other currency, and for a balance.

**Proof.** On `trial/step9-ready` 266d38ec and `trial/step9-after` 245fdd4d. The answer each time: "That was wrong. It is …, and I have changed it."

| Said, then corrected | On record afterwards | Online (b28c0db2) |
| --- | --- | --- |
| "Paid 900 for dinner, Kiran owes me 300", "No, 950" | ₹950 of food, and **Kiran owes nothing.** Asked: "₹0. What Kiran owes you." | the 300 stay |
| "10,000 came in, 4,000 of it is Kiran's", "No, 12,000" | **₹12,000 spent,** nothing came in, Kiran's part is gone | income stays income |
| "My account has 50,000 rupees", "No, 52,000" | **₹52,000 spent,** and no balance | the same |
| "Lent Kiran 500", "No, $500" | $500 spent, and Kiran owes nothing | the same |
| "Save 60,000 for Goa", "No, 80,000" | 60,000 still | the same |
| "Netflix 500 every month", "No, $10" | ₹10 every month | read, not run |

All need a reader's answer. I wrote those myself; no model was called. On the device alone these corrections are not read, and nothing is changed.

**The smallest change.** One more question in `keepsTo`, for a correction with a sum:
1. The sum stands on that record, in the currency that was said.
2. A debt is still a debt of the same person (unless another one was named), money that came in still came in, and a balance is still a balance.

Else nothing is written, and "Your words are kept. I could not change that." is said, as for everything else. I tried it, 7 lines in `deeds.ts` on 245fdd4d, and threw it away.

| 1,350 made-up lives, one thing said and its sum corrected (seeds 7, 23, 41) | Said and not so | Refused |
| --- | --- | --- |
| as it is | **821** | 0 |
| with the check | **0** | the same 821 |

So it refuses what was wrong and nothing that was right. The kinds are chosen to provoke this: the share says nothing about people. All tests of the engine and the assistant stay green, which also says that none of them corrects such a sum.

**What it does not do.** It refuses, and does not understand better. Worth doing next, in this order, each a line or two in `correct`:
- a balance: its reading gets the new sum;
- a goal: its target gets it;
- another currency: what was lent stays lent, what came in stays income;
- a shared dinner: who carries the difference is not said. Ask, or leave it refused.

**To bring along.** The rows as tests, the lives as a test by dice, and a planted fault for each of the two points.

**Touches:** `deeds.ts`, a test, `breaks.mjs`. No record changes its shape. What such a correction did before is not mended by it; its Undo still takes it back.
