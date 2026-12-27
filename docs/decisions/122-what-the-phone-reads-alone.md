# 122: The phone reads no more by itself than today

*Since 27 December 2026 only the AI reads what a person says ([226](226-one-road.md)). The phone reads nothing by itself any more: with no AI the words are kept, and everything can be filled in by hand.*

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

## Added on 27 December: what stands on the device already

The lead, #162 and after the review ([#172](https://github.com/aasish-r/vidura/issues/172)): somebody without the AI service could make a lunch and not move it. The rule above stays, and five kinds of sentence come to it, each read whole or not at all (`packages/assistant/src/plain-asks.ts`, fetched when a sentence sounds like one):

- **Moved, and called off** ("Move lunch with Kiran to Friday", "Cancel the dentist"). Only where every word of the name is on record. One that fits is done, and the answer names it with its day and hour; of two it is asked which; with none it is said that nothing was changed. What comes every week is asked about: only that day, or for good. Never a medicine, never an event of the calendar, and nothing beside a sentence that was declined.
- **"Add milk and eggs to my list"** is a task.
- **"What did I spend this week?"** is worked out by code, also for somebody who has a model, because a sum that stands here needs nobody else. Nothing on record is said as that and never as zero. A name that finds nothing ("eating out") goes its usual way: it may stand under another word.
- **"Which tablets did I take this week?"** gets each tablet with the days that are marked, left out and not marked, by the rules of [151](151-an-answer-about-a-dose-states.md).

**A chore of every day that is moved** met the new day's own turn and stood there twice. Now the day's own turn stays, the moved one is left out, and the answer says so.

**The names of appointments stay on the device.** They are looked up by the engine (`h.days`) and are in nothing that a request is made from.

Held by: `packages/engine/test/plain-asks.test.ts` "an appointment is moved", "an appointment is called off", "two that fit are asked about", "what only sounds like it", "an event of the calendar", "go to no model", "a chore of every day", "what was spent is told", "the tablets of a week"

## Added on 27 December: the first sentences of the six

[#178](https://github.com/aasish-r/vidura/issues/178). "Count my coffees" was promised on the device, and "2 coffees" was then not read there. Now `count-said.ts` and `first-said.ts` read these, each fetched when a sentence sounds like one:

- **What is to be counted**, one thing or several ("Count the nights I am up, and any blood"). What is measured, is money, is a medicine or is somebody else's is not begun here.
- **What was mentioned** ("2 coffees", "I was up last night") and **how many** ("How many nights this week?"), also for somebody who has a model: only a sentence with nothing in it but the name of the count, a number and today or yesterday. A night is one night, however often it is told. Nothing on record is said as "you have told me of none". No answer says what a number means.
- **Several things with commas between them**: what is read is filed, and what is not is named and kept as a note. A piece that turns another round ("but", "not", "unless") or leans on it ("it", "that") stops all of them, and so does money with something unread behind it: "850 ki saree dekhi, li nahi" was never spent.
- **"Kamau wedding 9 Jan, 60k, half paid"**: the day stands, the money is a note in the person's words and is counted nowhere.
- **"Text the landlord", "Book the dentist", "Order pizza"** are things to remember, and the answer says that nothing was sent, booked or ordered. "Pay" stays out: a payment may be meant that was made.
- **"Marco has my Saturday"** is something known about a shift that somebody else has, and no appointment. The same holds where a model read it as one (`misread.ts`, #182).
- **"I planted twelve tulip bulbs"** is written down, and no longer called misunderstood.

The names of what is counted are in nothing that a request is made from. English, and the plainest Hinglish; no native speaker has read these.

Held by: `packages/engine/test/first-said.test.ts` "two things to count", "what is measured", "what was mentioned", "a night is one night", "what only has the word", "goes to no model", "a day with money", "several things in one breath", "an errand that Vidura cannot run", "something that is only told"

**Weighed:** a list of names on `Me` for the reader, as in proposal 085: shorter, but what stands on `Me` is where requests are made from, so one careless line would send them.
