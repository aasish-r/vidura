# 027 What repeats can be ended where it is seen

**When: before the first testers. Size: an hour or two. For U2, right behind `build/done-today`.**

**What is wrong.** `done-today` gives a page with "Stop this" to what repeats. The page works for a class and for the rent too. But no row leads there, unless the thing rings.

**Proof.** `build/done-today` e96f0504. One sentence in a new life, then every view with every input that I could think of, looking for a row that leads to the page of that record.

| Said | Named on | Leads to its page from |
| --- | --- | --- |
| Water the plants every day at 7 pm | Day, Week, the answer, search | all of these |
| Tuition every Tuesday at 5 pm | Day, Week, the answer, search | **nowhere** |
| Rent is 22,000 on the 1st of every month | Track, entries, the answer, search | **nowhere** |

U2's post names a line for the rent, "It will not come again." So it was meant to be reached.

**What it costs to leave.** A course ends, a flat is given up, or the reader got it wrong. The person sees it every week, taps it, and nothing happens. Saying "Stop the tuition" works, but nobody is told so. Together with 021 it is worse: "until 31 March" is lost when it is filed, and what is then there for good cannot be ended by hand. A rent that is over goes on standing ahead of "now" as money that has to go.

**The cause.** `goTo` in `answers/rows.ts` decides whether a row can be opened by asking whether it rings: an hour, and one of the two sides as its place. That rule now stands in three places in slightly different words: in `goTo`, in `ownHour` (`agenda.ts`, on `build/true-ring`), and in the offer to ring (023). They answer two different questions. "Does it ring?" belongs to the agenda alone. "Has it a page?" is true for all that repeats.

**The smallest change.** In `goTo`: a rhythm without a line of its own leads to its page, whether it rings or not. What Vidura made by itself and what only holds hours free stay as they are. For U2 to look at: that page offers "Done" for a class, which is right for today's turn and odd as the first button.

**A test:** for each sentence in a list of things that repeat, some row on Day, Week or Track leads to a page that can stop it. **A break:** only what rings has a page.

**Tried** on e96f0504, one condition changed, and thrown away. The class then leads to its page from Day, Week, the answer and search, the rent from the answer and search. The row on Track still leads nowhere; I did not look why. Ten test files of the engine, those about pages, commands, rings and doses, stayed green (236 tests). So no test holds this in either way.

**Not checked.** The rest of the tests, a real page in a browser, and what came from a calendar, which should not be stopped here.
