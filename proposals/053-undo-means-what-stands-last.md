# 053 "Undo" means the last thing that stands

**When: before the first testers. Size: an hour. For whoever holds `take-back.ts`.** It is so in the version that is online (b28c0db2) and on `build/issue-86k` 53ba460b.

**What is wrong.** Something is taken back by its button and put back again. From then on the **sentence** "undo" does not see it any more, and takes back what was said before it.

**Proof.** The real engine, one device, no model:

| Steps | "undo" takes back | Should be |
| --- | --- | --- |
| "Paid 300 for lunch", "Paid 600 for dinner", Undo, Undo of that | **Lunch.** Dinner stays | Dinner |
| "Take Metformin every day at 8 pm", "Remind me to call Asha at 5 pm", Undo, Undo of that | asks **"The last thing that was changed is Metformin. Shall I take that back?"** | the call |

The first row names what it did, so it can be seen, and there is an Undo. The second says something about a medicine that is not true, and one tap on yes ends its reminder.

**Why.** `lastBefore` in `packages/engine/src/take-back.ts` skips every change that some Undo names. Whether that Undo was itself taken back is not asked. `Store.undone` asks exactly that since e529d246, and the same file already uses it 20 lines further down.

**The smallest change,** one line, tried and thrown away: `c.s.undone(x.at)` in place of the list `gone`. Both rows are right then, and 119 tests in the five files nearest to it are green. **No test had noticed the fault.**

**Left open by it.** Lunch, then dinner, then lunch is taken back and put back: "undo" takes dinner, which was said last, and not lunch, which was touched last. Before and after the change alike. I would leave it: the words say what was said.

**To bring along.** Both rows as tests, and a planted fault that puts the list back.

**Not tried:** two devices, the pages, speed after some years (`undone` may have to read the old part of the log; only changes that can still be undone are asked about).

**The four questions:** nothing new is read, kept or sent.
