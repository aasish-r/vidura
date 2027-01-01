# 266: A payment is proven, and not the whole mail

1 January 2027 · the Money reads team · the owner: "If the code is failing because of some regex based rules etc look at it comprehensively and fix the root cause"

This replaces the two strict rules in point 3 of [170](170-bank-mail-is-read-on-the-device.md): "every word must be known", and "a mail that is not plain is unread". Who is believed, what is opened, and that no mail goes to a model stay as they are.

**What happened.** The first real mailbox had several hundred mails from banks, and not one was understood. Four rules looked at the whole mail: the list of known words, the words for a failed payment, those for money that came back, and every "not" and "without". Real mails have a footer. "For more details on Service charges and Fees, click here" was enough to leave the mail out.

**Choice.**

1. **Find what tells of the payment first:** a sentence that has the sum, that money moved, and the person's own side; or else the table around the sum with the line above it. Only that is asked for proof.
2. **Everything else has no say,** whatever words it has: footers, addresses, offers, balances, limits, questions, and what a mail says of itself.
3. **One thing outside it may take the payment back:** a sentence, a heading or a cell that says so *of a payment*: "the amount has been reversed", "Payment failed", "Status: pending". Not a "not" that stands somewhere.
4. **Three results.**

| | When | What becomes of it |
| --- | --- | --- |
| Certain | Sum, side, direction and day are proven, and every word said about the payment is known | An entry |
| Likely | The sum is one, money moved, and one doubt is left (below) | An entry that says "Please check" |
| Out | No payment, or a doubt that can turn the sum or the direction round | Counted, with the step that gave up |

**Which doubts are likely:** a word about the payment that nobody here knows; a direction that only "from your account" or "to your account" tells; a payment that failed and is said to be back; a second day within three; a table with parts and a total. In each of them the sum and the direction are still said in one way only.

**Which are not:** two sums with nothing that tells them apart, a direction that is said both ways, a sum that is no clear figure ("1.5 lakh", cents set small beside it), somebody else's account, money between two own ones, a mail that looks back at an old payment, and whatever is still to come. There a guess would be wrong as often as right.

5. **The device counts which step gave up,** for each bank: sum, sums, direction, day, taken back, other account. "What went wrong?" reads these numbers out, and no word of a mail.
6. **When the reader learns, all of it is read once more.** The reader has a number (`EYES`). A device that finds an older one looks again at the mails of the last 90 days. The entries stay, and since each carries the id of its mail none is written twice. What was taken out stays out. Senders that a version before had called "refused" from a later day on ([170](170-bank-mail-is-read-on-the-device.md)) are asked for from the first day again.

## What a likely payment may do

- It stands among the entries and in the sums, marked "Please check", with one tap for yes and one for no. The same question comes under the bell, one at a time. No new screen and no new kind of record: the witness of the payment carries one word, `maybe`, and yes takes that word away.
- **No takes it out** like any payment that is deleted, with its Undo, and its mail does not bring it back.
- **It decides nothing:** it ticks no bill, changes no figure and asks nothing about gifts. Where the same payment stands already it is one more witness of it.
- **A second witness settles it** without anybody: the statement, a certain mail, or the person's own word.
- An older version of the app shows such a payment without the question.

## What the page of money says after a reading

On an empty app every payment waits until somebody says whose the account is. The page said "No payment found yet" meanwhile, with two hundred of them found. Now the card says how many were found and asks that question itself, as the bell does; only while mail is being read it stays with the bell. Below the line stand where the money went, as it was drawn from the beginning, and the last five entries. In the first week of a month the last thirty days stand there, because the month has little to show.

## Counted

Whole mails with footers and advertising, written from memory by agents who had not seen the reader, the answers first. Hardly any real wording could be reached in public, so **these are plausible mails and no real ones.** Only the nine layouts of the lead (`packages/money/test/make/whole.ts`, and the first set) are real.

| First look at mails nobody had opened | Payments | Before: in | In | of these certain | Wrong, certain | Wrong, with a question |
| --- | --- | --- | --- | --- | --- | --- |
| The second half of the first writer, first look | 94 | 0 | 54 | 22 | 2 | 0 |
| Half of that again, after mending | 46 | 0 | 33 | 17 | 2 | 2 |
| A second writer, with harder footers | 150 | 1 | 63 | 19 | 2 | 0 |
| Half of that again, after rule 3 was written | 78 | 1 | 55 | 12 | 0 | 3 |
| A third writer, an ordinary mailbox | 104 | 1 | 87 | 55 | 0 | 0 |

(Two of the four in the second line were a reminder read as a bill, which names a true sum and day and is no longer counted as wrong.) The last line is the clean figure: 84 of 100, and nothing wrong. After mending, the six sets have nearly all of their 426 payments in and none wrong; that is practice and no clean figure. The eight older sets, made to mislead, have none wrong among the certain ones.

Count again: `node evals/mail/tally.mjs real5 missed`. Which words are not known: `node evals/mail/strange.mjs real5`.

## Weighed

- *More words on the list.* The list is never finished: each bank has its own footer, and it changes.
- *A form for each bank.* Exact until the bank changes it, and blind for the next one.
- *A small AI that points at the sum.* Nothing of it is built, and the owner decides. On the device it would read only the mails that stay out, and nothing would be sent; an app cannot count on every phone having such a model, and one of our own would be far larger than the app. Through the relay it would read the one sentence or table with the sum, with names, numbers and links masked, a few hundred words for each such mail, and may only point at words that stand there; whatever it points at would still have to be proven here, and would go in with a question at most. Whether it is needed shows when a real mailbox was read with this.

## The same kind of rule elsewhere

- **Statements** are not brittle in this way: a line counts because the sums of the paper hold, and an unknown word changes only the name or the kind. What can keep a whole statement out is its heading: the names of the columns and the words for "opening balance" and "total due" are lists (`packs/in.ts`). A bank with other words is "not a statement". Columns could be found from the sums instead.
- **Payment apps** never make an entry by themselves. For somebody whose bank sends no mail about UPI these payments are counted and not seen. To be decided with real numbers from "What went wrong?".
- **Notifications and SMS** are read by nothing in Vidura.

## The four questions

Nothing new can be read, and nothing leaves the device. New on the device: numbers for each bank. Who could misuse it: a bank's own mail that says something false, as before; the signature that Google checked is still the only reason to believe one. When it fails, a wrong entry stands there, and one that was not certain asks to be looked at.

## What would change our mind

One wrong sum or direction among the certain ones in a real mailbox: then the way it came through is closed first. More than one real payment in ten that stays out.

Held by: `packages/money/test/mail.test.ts` "what stands in a footer changes nothing", "nobody has read before", "a whole mail, with its footer"
Held by: `packages/money/test/mail-sets.test.ts` "goes in for certain"
Held by: `packages/engine/test/bank-mail.test.ts` "the reader has learned", "at which step a mail was not understood", "all their ninety days"
Held by: `packages/money/test/mail-pace.test.ts` "stopped and gone on with several times"
Held by: `packages/money/test/mail.test.ts` "decides nothing by itself", "three months of one mailbox", "each tell of is one payment"
Held by: `packages/engine/test/bank-mail.test.ts` "stands among the entries with its question"
Held by: `apps/web/e2e/mail-filled.spec.ts` "hundreds of bank mails are read on the phone"
Held by: `apps/android/test/mail.test.ts` "which reader this is"
