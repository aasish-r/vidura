# 051 "At 5 pm on March 14" is not 5 March

**When: before the first testers. Size: an hour with its tests. For whoever holds `days-said.ts`.** It is so in the version that is online (b28c0db2) and on `build/issue-86k` 53ba460b.

**What is wrong.** After a model has read a sentence, the phone looks for the day in the words too (`dayOfIt`). Where the hour stands in front of a date whose month comes first, it takes the figure of the **hour** for the day.

**Proof.** The real engine, invented sentences, a stand-in for the model that gives the answer named here:

| Said | The model read | Vidura |
| --- | --- | --- |
| "Remind me to call Asha at 5 pm on March 14" | 14 March, **rightly** | asks "Which day?", **5 March** or 14 March, the wrong one first |
| "... at 9 am on March 14" | 14 March, rightly | asks: **9 March** or 14 March |
| "Remind me at 17:30 on March 14 ..." | 14 March, rightly | asks: **30 March** or 14 March |
| "Remind me at 5 pm on December 25th ..." | no day | **filed for 5 December**, nothing asked |
| "... on March 14 at 5 pm" | 14 March | right |

**Why.** `oneDay` in `packages/assistant/src/days-said.ts`: before a month it looks up to three words back for a figure, because "the 5th of March" is four words. It does so also when a figure stands right behind the month.

**What it costs to leave it.** It is an everyday way to say a date. The person is asked about a day they never said, or finds the reminder on it. It is our own rule that spoils what the model read rightly (#23).

**The smallest change,** one condition, tried and thrown away: where a figure stands right behind the month, and no "st", "nd", "rd", "th", "of" or "de" right before it, that figure is the day. All rows of the table are right then. Beside it, 700 made-up sentences with a right reading: none is asked about. 37 tests about days, turns and rhythms are green.

**To bring along.** The table as a test, each row with a right reading and with none, and a planted fault.

**Not tried:** a real model, other languages, the whole test suite with this change.

**The four questions:** nothing new is read, kept or sent.
