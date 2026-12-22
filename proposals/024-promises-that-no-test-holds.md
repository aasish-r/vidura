# 024 Promises to a person that no test holds

**The lead asked for this on 22 December, 19:00. When: rows 1 to 6 before the first testers, the rest as teams pass by. Size: rows 1 and 5 half a day each, the others minutes to an hour.**

All of `docs/decisions` and `first-week.md` was read, on `trial/next` 19702fae. By estimate there are 150 promises, and some 120 have a test. Those tests were found by name and text; nobody tried whether they bite.

**Not true** = the app does something else. **Unguarded** = true today; it was broken on purpose and all 1,543 unit tests stayed green. The browser, Android and evaluation tests were only searched, not run.

| | Where | The promise | State | What a person meets | Smallest mend |
| --- | --- | --- | --- | --- | --- |
| 1 | first-week, "It is filed under him" | A medicine for somebody in your care is kept as theirs | **Not true** | "My BP tablet at 8", then "Papa has his BP tablet at 8": the answer says it is filed, and **nothing is**. One ring for two people. `build/hours` asks instead, but stores nowhere whose it is, unless the name is in the medicine's name | The person on the record (`about` is there), and compare by medicine **and** person. V1 |
| 2 | first-week, order 1 | "I will ring you" | **Not true** | The dentist does not ring | 023 |
| 3 | first-week, "none on a bad day" | No offer on a bad day | **Not true** | "My father died this morning", then a dentist: "Doctor's appointments can come from your calendar." | `calm` before every offer, as `mayCount` has it. The one for ringing: the lead decides, a tablet may hang on it |
| 4 | 064 | No free sum when a payment cannot be read | Unguarded | Too much money called free, unseen | One case in `odd.test.ts` |
| 5 | first-week, 3 | Your own words come back at a choice like the last one, and **never** words of grief or anger | **Not true**, twice | In a life that is only spoken to, nothing is ever quoted: `earlier` drops each sentence that has an answer, and "Kept." is one. **Mend only that, and the second half breaks:** "I cried all night" is quoted | Both halves in one change. Silent until then is right |
| 6 | 050 | A line of a statement that could not be read is said | Unguarded | A payment missing without a word | One line in `papers.test.ts` |
| 7 | 071 | No "madam" beside health, and once on a screen | **Not true**, and a test holds the opposite | "Weight is 1.7 kg lower than in October, madam." | Take it out, and mend `engine.test.ts` |
| 8 | first-week, a no is final | Not asked to ring again after a no | **Not true** (by reading) | The question stands above the bar on every page | 023 |
| 9 | first-week, day 5 | "You have typed four payments" | Unguarded, and wrong | "You have typed Six payments." | Small letter, one test |
| 10 | first-week, day 3 and later | The offer of the health hub, and "Can I take Friday off?" | Unguarded | They could vanish as the lock's did | One test each |
| 11 | first-week, 1 | "I will ring you" after a yes, "I will not" after a no | Unguarded | The two could be swapped | One browser test |
| 12 | first-week, the return | One line says what matters | **Not true** | After 20 days: "Nothing is fixed today." The line (`dayBack`) is written and used nowhere | Draw it, one test |
| 13 | first-week, 2 | A future draws what it does to a goal | **Not built** | The cost in words only | Build it, or mark it as a wish |
| 14 | first-week, 041 | "Reading that." after a second, and an end to waiting | Unguarded; the app waits 16 and 24 s, the texts say 6, 8 or 12 | A slow line, and nothing on the page | One upper limit in a test, and one text |
| 15 | 072 | Sleep is the darkest thing in the dark theme too | Unguarded; the test that 072 names is gone | White at night | Five lines in `look.test.ts` |

I ran rows 1, 2 and 3 again myself, and the first half of 5. The rest is the work of an agent that I briefed.

**What they have in common, and what I would change for good.** Rows 5 and 12, and the lock's offer, work or are written, but no test starts from **an empty life that is only spoken to**. The example life hides it. So: *a decision that promises something names the test that holds it, in one line, "Held by: ..."*. A small check reads that line and looks whether the test exists, as `npm run lines` does for the breaks. Only for new decisions, and for these rows as they are mended.

**Only out of date:** the notice on Hello and "Three things, all kept" in `first-week.md`. Later rulings changed them.

**Left out, because a team has it:** getting in and the lock, after midnight, copying, medicines without a model, "has not been told".
