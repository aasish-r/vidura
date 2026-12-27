# 172 · Two equal payments stay two, and what was taken back stays away

23 December 2026 · team P1, for O2 to read, whose files these are · from the architect's proposal 031, with the lead's ruling · the code is in `packages/money/src/{file,match,mail-file}.ts` and `forget` in `packages/engine/src/commands.ts`

**Choice.** Every payment has its own mail, and one line on a statement. So a second mail or a second line of the same sum is a second payment, unless something printed says that it is the same one.

1. **Lines of a statement** are numbered over the whole paper. The second tea is the second one on every statement and on every device. What was printed on the same day is matched first, then the rest from the oldest on.
2. **A payment that a mail has told of takes no second mail,** unless both print the same reference or the same minute at the same shop. The day and the minute that a witness prints are kept with it (`Source.at`), because a bank books later than it writes.
3. **A bank never books before the payment was made.** So a mail of the 17th is not the line of the 16th.
4. **Taken back or forgotten, it stays away.** A mail is known also when its record was undone. Forgetting a payment forgets the numbers of its mails with it.
5. **Two devices that read at the same time** can write one payment twice. Whoever reads next puts the two together. What the person said, or a statement printed, stays.

## Weighed

- *One id from day, sum and shop, numbered in each reading* (as it was). Two mails that arrive apart both become the first, and the statement then "agrees" with a sum that is too small.
- *Always a new entry for a new mail.* Never too small, but a bank that writes twice would count twice.
- *The printed minute decides (chosen, the lead's ruling).* Two equal teas at one shop within one minute become one.

## Known, and left

- A bank that writes twice about one payment, with neither a minute nor a reference, makes two entries. Too much is seen and can be taken out; too little is not seen.
- Something the person said joins the only payment of that sum near that day, also when the shop is called something else. The sum is right and the name may be the other one's. If in addition two devices were apart, and a statement came in between, one may stand twice.
- An Undo of a reading in which a mail only joined an entry lasts on this device. Another device that reads the same mail joins it again. No entry is added by that.
- Somebody who stops the mail, takes its entries out and connects again does not get the old ones back. The app says so and names the statement.

Held by: `packages/money/test/equal-payments.test.ts` "two teas of one price on one day stay two"
Held by: `packages/money/test/equal-payments.test.ts` "a statement with one tea and then one with two"
Held by: `packages/money/test/equal-payments.test.ts` "a payment that was taken back stays away"
Held by: `packages/money/test/equal-payments.test.ts` "by dice"
Held by: `packages/engine/test/bank-mail.test.ts` "a forgotten one does not come back with its mail"

## What would change our mind

A bank whose mails print the minute of writing and not of paying, so that one payment comes with two minutes. Then the minute counts only for banks where it was seen to be right.
