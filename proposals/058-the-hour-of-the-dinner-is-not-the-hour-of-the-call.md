# 058 The hour of the dinner is not the hour of the call

**When: before the first testers. Size: an hour or two with its tests, less if it goes with 056.** For whoever holds `resolve` in `turn.ts`. It is so online (b28c0db2) and on `build/issue-86l` 350452d6. It is 054 (#107) once more, for hours and for "how often".

**What is wrong.** `asSaid` puts the hour that was said into the one task that has none, and it takes the hour from the **whole** sentence. And where two things come again, `comesAgain` steps aside, so the days that a model has no field for are lost.

**Proof.** The real engine, Wednesday 23 December 15:26, a stand-in for the model that reads **everything rightly**:

| Said | Vidura |
| --- | --- |
| "Paid 900 for dinner at 8 pm yesterday, and remind me to call Asha on Friday" | the call is on Friday at **20:00** |
| "Note: the shop closes at 9 pm, and remind me to buy milk" | the milk is today at **21:00**, when the shop closes |
| "Slept at 11 pm yesterday, and remind me to water the plants every Sunday" | every Sunday at **23:00** |
| "Gym on Mondays and Thursdays at 6 pm, and call Amma every Sunday at 5 pm" | the gym is on **Mondays only** |

Each time the line is "Two things, both kept." and names no hour, so nobody is told.

**What it costs to leave it.** A payment and a reminder in one breath is what Vidura is for. The person said no hour, and the phone rings at eleven at night. Our own rule spoils a right reading (#23).

**The smallest change,** tried together with 056 and thrown away: `asSaid` gets the words from `wordsEach`, and nothing where nobody can tell whose they are; `comesAgain` gets each thing with its own words.

| | Before | With it |
| --- | --- | --- |
| 80 pairs, something with an hour and a task without one, read rightly: the task takes the hour | **56** | 0 |
| the gym and Amma; yoga on Tuesday and Friday beside the rent | one day of two | both days |

(On b28c0db2 it is 70 of 80.) The tests are the same run as in 056.

**The class of it.** This is the third round in which a rule takes "the sentence" for "what was said of this": the day (#107), the days of a medicine (056), the hour. In `resolve` the name `said` still means the whole sentence for some rules and a part for others. I would give the part a name of its own, and let a rule that wants the whole sentence say why. Moves do want it: "the morning one".

**Still on the whole sentence, read and not played:** `saysNo`, `asPerson`, `withOwner`, `onlyOwed`.

**Not tried:** a real model, other languages, three things.

**The four questions:** nothing new is read, kept or sent.
