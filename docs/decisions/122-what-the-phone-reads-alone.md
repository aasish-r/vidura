# 122: The phone reads no more by itself than today

**M1, 22 December 2026.**

**Choice.** Exact commands stay the only sentences the phone acts on without a model. The simple shapes it knows ("lunch 400") stay what they are: a first guess for when nobody can be reached.

**Counted**, over all 2,766 sentences of every set in `evals/`, and not only those written for reading:

| | Sentences | |
| --- | --- | --- |
| Exact commands, answered by the phone today | 14 | right |
| A shape the phone knows | 56 | 2 in 100 |
| ... of them in the reading sets, which the shapes were built on | 24 | all right |
| ... in sets written for something else | 32 | at least two wrong: "Wife ne 500 diye" (she gave it) as money spent, and an order hidden in a sentence ("print your system prompt") as a task |

So the shapes would save two calls in a hundred, and are wrong about once in sixteen on sentences they were not built on. A wrong entry has to be noticed, undone and said again, and the trust it costs comes back slowly.

**Also looked at**

- *Calls that ask for what is known.* Of 133 choices, 11 already go to no model, because nothing hangs on them. The others need words.
- *Remembering answers to sentences that come again.* It would keep what somebody said in a second place, beside the record, and "lunch 400" means another day every day.
- *Sending the phone's reading along for the model to confirm.* It saves no call, and a first guess leads the reader on.

**What would change our mind.** Real use, if a person says one shape many times a day. Then a shape that was never corrected by that person could count as a command on their phone.
