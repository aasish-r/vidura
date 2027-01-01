# 148: Who paid, who owes, and what a balance knows

Holds in part: the table of who owes holds; what kind of sentence it was is said by the AI, no longer by words on the device, see [226](226-one-road.md).

By O2, 23 December 2026, for issue #73, numbers 7 and 8 and the balance, and #75, 29 to 33. Accepted by the lead.

Held by: `packages/engine/test/owes.test.ts` "who paid, who owes"; `packages/engine/test/owes.test.ts` "a balance knows what was told before it"; `packages/engine/test/owes.test.ts` "a bill that is ticked after it"; `packages/engine/test/owes.test.ts` "the first word about an account"; `packages/engine/test/owes.test.ts` "with several accounts a balance that names none"; `packages/engine/test/owes.test.ts` "who owes whom is answered"; `packages/engine/test/owes.test.ts` "never the answer about another"; `packages/engine/test/owes.test.ts` "a loan taken back"; `packages/engine/test/owes.test.ts` "lowers what is owed to Kiran"; `packages/engine/test/owes.test.ts` "a rent that was paid before its day"; `packages/engine/test/owes.test.ts` "what is put into a fund"

**The rule.** An account moves only by what left it or came into it. Who owes whom is another matter and never moves it. A balance knows everything that was told before it, and nothing that came after.

## The table

₹50,000 is in the account. "Food" is what the dinner cost *this* person. Above zero on Kiran's line means that Kiran owes them.

| Said | Who paid | Who owes | Account | Food | Kiran's line |
| --- | --- | --- | --- | --- | --- |
| Paid 900 for dinner | I | nobody | −900 | 900 | |
| Paid 900 for dinner, Kiran owes me 300 | I | Kiran, a part | −900 | 600 | +300 |
| The same, Kiran and Asha owe me 300 each | I | both | −900 | 300 | +300, and +300 for Asha |
| Kiran paid 900 for dinner, I owe him 300 | Kiran | I, my part | 0 | 300 | −300 |
| Paid 900 for dinner, lent Kiran 300 | I, twice | Kiran | −1,200 | 900 | +300 |
| Lent Kiran 300 | I | Kiran | −300 | | +300 |
| Borrowed 300 from Kiran | Kiran, to me | I | +300 | | −300 |
| Kiran owes me 300 | not said | Kiran | 0 | | +300 |
| I owe Kiran 300 | not said | I | 0 | | −300 |
| Paid the cook 9,000, still owe her 2,000 | I | I, the rest | −9,000 | | −2,000 on hers |
| 10,000 came in, 4,000 of it is Kiran's | | I | +10,000 | income 6,000 | −4,000 |
| Kiran gave me 300 back | Kiran | nobody any more | +300 | | to 0 |
| Paid Kiran back 300 | I | nobody any more | −300 | | to 0 |

One payment with somebody's part in it is one entry with three ends, as `share` already made it from a statement.

**Before and after a balance,** on the day it was given:

| | Counted in the balance | Taken off it |
| --- | --- | --- |
| With an hour | the hour is before that of the balance | the hour is after it |
| Without an hour, said or ticked | told before the balance, or in the same sentence | told after it, also on a later day |
| From a paper, without an hour | always | |
| The balance is of the end of a day: a statement, or "yesterday I had 50,000" | all of that day | what was paid after midnight |
| A statement whose last day is today | what was there when it was handed over | what is told afterwards |

A debt told after a balance does not move the balance, whoever owes.

**"My account has 50000",** and what is on record:

| Accounts | What happens |
| --- | --- |
| none | One is made, with this balance |
| one | It is a reading of that one |
| one that Vidura made for itself when something was paid, and a bank is named now | That one takes the bank's name |
| several, none of them named | It asks which |

**Afterwards:**

| | What holds |
| --- | --- |
| "How much do I owe Kiran?" | The figure, and which way it goes. The name of the line follows its figure: "You owe Kiran" or "Kiran owes you", on every page |
| "How much does Arjun owe me?", and nothing is known of him | Nothing is found. Kiran's debt is never the answer |
| A loan is taken back, and 2,000 had come back of it | The 2,000 stay in the account, and nobody owes for them. What pays back says so (it `uses` the line), and ends a debt without ever turning it round |
| "Kiran Rao paid me back 500", and there is a Kiran | It asks whether they are the same. After a yes that Kiran is called Kiran Rao |
| "Paid Kiran 1500", read by the device alone | A person on the list is a person, so what is owed to Kiran goes down |
| "Paid the rent, 22,000", two days early | It is this month's rent: at most ten days from its day (three for what is weekly), and only by its own name. "Rent of a bike" is another payment. What was paid is what was said |
| "Added 5,000 to the trip fund", "took 2,000 out of it" | It goes in or out, from or to the account. "The trip fund has 5,000" is what it holds |

## Weighed

1. *The account moves for every debt, as it was.* A dinner for 900 took 1,200, and "I owe Kiran 300" put 300 into the account that nobody had seen.
2. *A field for the reader: did money change hands?* The clearest, and it costs a new version of the instructions and every saved answer. Not now.
3. **The words decide, on the device.** Chosen. Where neither kind of word is known, a debt of others takes money off, as before, and a debt of one's own never adds any: in doubt the account shows less and not more. Beside a payment of one's own, what somebody owes is a part of it.

For the order, the hour a thing was written down was to be a new field. The log knows it already, to the thousandth of a second and for old records too.

## What stays

- "Kiran owes me 300" by itself does not say whether the money left today. If it did, the account shows 300 too much until a payment or a balance says so.
- What a paper prints without an hour, on the day a balance was *said*, may have come after it. It is counted as before.
- A debt for something that has no kind ("for the extra nights") is a debt and not yet spending.

- Money that was paid back before this was written does not say so in its record, and is counted as before.
- "Added to" and "took out of" are known in English, Hindi in Latin letters, Spanish, Portuguese, French, German and Italian. Elsewhere such a sentence, read as a reading, still sets the figure.
- Said twice, once as done and once as paid, a bill is still two payments.

## What would change our mind

A tester whose account is wrong by exactly somebody else's part.
