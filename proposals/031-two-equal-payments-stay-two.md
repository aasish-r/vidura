# 031 Two equal payments stay two, and what was taken back stays away

**When: now, while the reader of bank mail is being built (#78). Point 1 is wrong for statements today, so before testers. Size: half a day with tests. For P1, with O2, whose files these are.**

**What is wrong.** `proposeMail` and `fileLines` in `packages/money/src` were written for one handful of mails at once. Mails arrive one by one, are read again, and are read on two devices. Then a payment is lost, or one comes back that somebody took away.

**Proof.** `step9` 26e89d7, the example life, invented mails. The switch `MAIL` is off everywhere, so only the last row can happen to anybody today.

| What happens | Now | Right |
| --- | --- | --- |
| Two teas of ₹120 on one card, one shop, one day; both mails read together | two entries | two |
| The same, each mail read as it comes | **one** | two |
| And then the card's statement with both teas | "2 agree", still **one** | two |
| A payment is undone, the mails are read again | **it is back** | stays away |
| Said, joined by its mail, forgotten, the mail read again | **it is back** | stays away |
| **A statement up to the 16th with one tea, then one up to the 17th with two** | "2 agree, 0 added", **one tea**; the same on `step8b` 7b66fe0 | two |

UPI is right, because its reference tells two payments apart. A card's mail has none.

**Why.** `fit` takes a second witness of the same kind on the same day for the same payment. That holds for two statements that overlap, and not for two mails. What is left over is numbered from 1 again in each reading, gets the id of the first tea, and counts as "she has changed this one". And `told`, the list of mails that are known, looks only at records that still stand.

**What it costs to leave.** A sum that is too small and says of itself that the statement agrees. #78 asks for "zero wrong sums". And an Undo that lasts until the next reading is none.

**The smallest change, tried and thrown away: 8 lines more, 5 fewer, in three files**
1. `file.ts`: number equal lines over the whole paper, and not only over what is left. For a mail, take the next free number.
2. `match.ts`: a payment that has a bank mail already takes no second one, unless both have the same reference.
3. `mail-file.ts`: a mail is known also when its record was undone.
4. Forgetting a payment forgets the ids of its mails in the same change. `Store.forget` takes them as they are, no new field. I did this by hand in the store and not through the app.

With it all six rows are right. The 107 tests of the package, 49 of the engine about papers and forgetting, and the types are green. **No existing test holds one of the six.**

**Tests:** the table. And by dice: the same mails in any order, in any pieces, on two devices, end in the same payments as all at once. **A break:** each of the four.

**To decide**
- One bank that writes twice about one payment without a reference would then make two entries. The minute is printed in most card mails, and the patterns read it and drop it: same minute, same payment. Not tried.
- Somebody stops mail, removes its entries and connects again later: with point 3 nothing old comes back. I would say so there and offer the statement.
- After a forget, the id of a mail stays on record. It says nothing without the mailbox, and the page on forgetting should still name it.

**The same outside money:** a calendar event and a weight that were read from the phone also come back after an Undo at the next reading (`filed` in `inbox.ts`, tried). After a forget they stay away. Smaller, for V3, later.
