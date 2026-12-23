# 033 The 1,078 questions about a dose become a test

**When: before testers, with `issue-77-h`. Size: an hour. For V1, with the keeper, who wrote them.**

**What is missing.** The best check of "Did I take it?" lies on the branch `unblock` as `dose-gate.mjs`. It takes eight medicines, marked and not, some in Hindi letters, and asks for each by every name. It runs when somebody remembers to. It is not in `step8b`, `step9` or `issue-77-h`.

**Proof.**
- On `step8b` 581d218, which all readers had passed, it found 408 answers that break a rule. The unit tests were red in one (the keeper's post on the board).
- I ran it today, some seconds each. `step8b` 7b66fe0: 4 left, all of one kind: "I know of no Papa's BP tablet" when his is on record in Hindi letters and marked. `step9` 26e89d7: **121 bare yes answers.**

The 121 are known and no new fault: the new form of the answer is on its way in `issue-77-h`. But they show the gap: `step9` breaks the rule that the lead set this morning, and nothing in the repository would notice if a join brought that back.

**What it costs to leave.** This one answer went through at least five commits and three readers since 07:35. Each reading found a row that the last had not. A person who reads finds examples; this finds the rule. A wrong answer here can mean a second dose.

**The smallest change**
1. The script goes into `packages/engine/test` as it is, with its rules as assertions: no bare yes or no; "not marked" never without "I cannot tell"; the mark of another one is never given without saying so; what is on record is not denied.
2. The four that are left are mended, or let off by name with a line that says until when.
3. Whoever adds a language or a way of asking adds a word to its two lists, and all medicines are asked for in it.

**Good, and to be copied:** rules held over a whole table of cases, in place of one more example. The same would fit "You have not told me of an allergy", which is in its fourth reading.

**Not checked:** how long it takes on a busy machine, and whether its patterns for the rules know every language we answer in. They seem to know English and Hindi.
