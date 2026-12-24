# 046 A medicine that was told to two devices is one medicine

**When: now, before the first testers. Size: a day with its tests and a reader. For whoever holds medicines or syncing.** Tried on `build/issue-96` e811b0cf and on `trial/step9-ready` 266d38ec: the same on both, so it is no fault of the last days.

**What is wrong.** Somebody tries Vidura in the browser and says their medicine, their salary and their rent. Then they take the phone app, say the same there, and link the two. "Two devices that were used alone end with both lives" is what we promise and test. But everything that was said on both is there twice from then on, and nobody is told.

**Proof.** Two engines, the real linking, one server in memory. "Take Metformin every day at 8 pm" was said on both. The readings are written by hand; no model was called.

| | Happens | Should |
| --- | --- | --- |
| "Took Metformin" on the phone at 20:05, or a tap on "Taken" in the day | one of two rows is marked. **At 20:30 the phone rings again: "Medicine, 20:00"** | silence |
| Marked in the browser at 20:05, and linked after that | **the phone rings at 20:30** | silence |
| "Did I take my Metformin today?" | "20:00: not marked. 20:00: marked at 20:05. I cannot tell whether you took what is not marked." | "marked at 20:05" |
| "Move Metformin to 9 pm" | "Instead of 20:00", "Instead of 20:00" | one of them |
| Salary 90,000 on both; a sofa for 1,50,000, with 10,000 there | **"₹1,50,000 comes out of the account"**: it fits | "runs ₹50,000 short" |
| Rent on both | due twice | once |

**What it costs to leave it.** The first two rows ask somebody who has taken a tablet to take it. The way there is an ordinary one: the browser first, the phone later. #96 closes the same fault on one device, and cannot see this one, because each device was right by itself. The same happens to two linked devices when one has no connection.

**The smallest change.** When something came in from another device, look for two that repeat with the same name, person, days, hour and sum, **first written on different devices**. The one with the lower id stays, so two devices that do it at once do the same. The other ends, and its marks go over to the one that stays. The place is there already: `met` in `host.ts`, beside `even` and `bothParts`.

I tried it and threw it away: a file of 17 lines and 2 lines in `host.ts`. All rows above are right with it, on both devices, and all 1,175 tests of the engine are green.

**Two traps I fell into**
- `met` runs after a sentence on one device as well. My first version folded two that somebody had said on **one** device, and an answer lost its "This page cannot ring". So it has to look at which device wrote them.
- It must not build the whole context (`ctx()`) each time just to look: two tests in which each look at the clock costs a second went red. `bare()` is enough, and they were green again.

**What is not good in my version**
- It says nothing. It should say it once, in the bell, with an Undo: "Metformin at 20:00 was on both devices. I count it once."
- What is **nearly** the same is left as it is: 20:00 on one device and 21:00 on the other both ring, each day. That needs a question in the bell and never a guess. The question of #96 has the words for money, and that of #95 for an hour.
- People: Kiran on both devices is two people, and two lines say "Kiran owes me".
- A mark that is taken back after the two became one was not tried.

**To bring along.** The rows as a test, with the ring list and not the page as the judge; dice over when the two meet and who marked what; a planted fault that leaves the marks behind.
