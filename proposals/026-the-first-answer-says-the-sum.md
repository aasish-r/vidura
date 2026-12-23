# 026 The first answer says the sum, and does not turn a name into a verb

**When: before the first testers. Size: an hour. For whoever has `first.ts` (I1) with a word to the voice team, who own the sentences.**

**What is wrong.** The first thing somebody says gets an answer of its own ("Noted. I will ..."). It is put together from the record by code, and in three everyday cases it comes out wrong. The same sentence said second is answered well.

**Proof.** The engine at `trial/next` f4b7ece9, a new life, invented readings, no model called.

| Said first | The first answer | Said second |
| --- | --- | --- |
| Rent is 22,000 on the 1st of every month | "Noted. I will put the rent in your day **day 1**, monthly." No sum | "₹22,000, rent, Fri 1 Jan." |
| EMI of 12,000 every month | "Noted. I will put EMI in your day **day 17**, monthly." No sum | "₹12,000, EMI, today." |
| Water tax 1,200 every month | "... **watering tax** in your day day 17, monthly." No sum | "₹1,200, water tax, today." |
| Book club on Friday at 7 pm | "... tomorrow at 19:00 for **booking club**." | "Book club, Fri 18 at 19:00." |
| Call centre interview on Friday at 11 am | "... for **calling centre interview**." | right |

"Rent is 22,000 on the 1st" is our own example on the Money page.

**Why no set noticed.** I put the saved answers of the real reader to 375 English sentences through a new life. 96 get this kind of answer. One of them has "day day" ("every 1st pay rent"). None is a payment that comes again, because our sets hold none (022 found the same). "Council tax is 142 and its due the 15th" also loses its sum here.

**What it costs to leave.** This is the minute that goal 1 is about. Somebody types a sum of money and gets back a broken sentence without it. They cannot tell whether 22,000 was understood.

**The smallest change.** I tried it on `trial/next` with `done-today` and `true-ring` merged in, and threw it away. Three places:

1. `understood` in `answers/first.ts`: what repeats and moves money has no sentence of its own there, so the usual answer stands. It says the sum. One line; the function already does this for deposits into a fund.
2. The same function: a month is "every month on day 1", and not the text of a table row.
3. `inSentence` in `packages/assistant/src/phrase.ts`: "book", "call", "water", "order", "check", "post" and nine like them are verbs only before "the", "my", a name and so on. Otherwise the name stays as it was said: "for Book club". "Calling the bank", "watering the plants" and "texting Asha" stay as they are. This function also feeds the lines on Day, Tasks and Week, so they get better with it.

**Tests:** the table above, as a first and as a second sentence. **A break:** the sum is left out.

**Run with it,** together with 021's line and 023 on one tree: all unit tests of the core, the assistant and the engine, and the types. Red were the two tests that hold the false offer of 023, and five that are red on `true-ring` without me, because its new words are not in them yet. No browser.

**Not checked.** The other languages, whose first answers I did not read. "File taxes" and "Move house" are now left as they are, which is right and a little stiff. The usual answer still does not say that the rent comes every month: that is 022, point 3.
