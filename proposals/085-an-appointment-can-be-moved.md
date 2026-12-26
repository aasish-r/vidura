# 085 Without a model an appointment can be made and not moved

**When: before the first invite. Size: about ten lines, one test, two planted faults; a patch is there.** For whoever has `reader.ts` next, after V1's join.

**What is wrong.** Vidura keeps to one thing: your plan, and how it changes. The phone alone understands "Lunch with Dan on Wednesday at 12:30". It does not understand that the lunch changes. That is everybody before the yes to AI, and everybody without a connection.

**Proof:** [`085/verbs.mts`](085/verbs.mts), on `main` 83e67c28, without a model.

| Said | "Call the bank" (an errand) | "Lunch with Dan", "Dentist" (an appointment) |
| --- | --- | --- |
| "Move ... to Friday" | moved | **a note** |
| "Move ... to 5 pm" | a note | **a note** |
| "Cancel ..." | a note | **a note** |

Nothing untrue is said: "I did not understand it, so I have done nothing else". But the lunch stands on Wednesday, and "What do I have on Wednesday?" goes on naming it. With a reading given by hand all of these work, so only the hearing is missing.

**The cause.** The phone moves a thing when exactly one name on a list fits. `hands.ts` says what is on that list: "open tasks, **events** and rhythms". `meOf` in `turns.ts` puts tasks, rhythms and goals on it, and no event.

**One trap.** Putting the events on that list would mend it, and would **send their names to a model**: `match_thing` gets the titles of the same list. C4 has just made sure that no meeting's name goes. So they need a field of their own, for the phone alone.

**The change,** tried: [`085/fixed.patch`](085/fixed.patch).
- `Me.fixed`: the names of what stands fixed in the next 60 days. What came from a calendar is not among them, because it is not ours to move.
- "Move ... to Friday" and "to 5 pm", "cancel ..." and "call off ...", only where one name fits. A name that is exactly right wins: the dentist, and not "Call the dentist".
- "I finished the slides", beside "finished the slides", which was understood already.

**Checked with it:** 31 sentences beside medicines and look-alikes, [`085/near.mts`](085/near.mts). Two lunches with Dan: nothing is moved. "Cancel Metformin", "Move Metformin to 9 pm": as before. "Should I cancel ...", "Do not cancel ...", "Kate cancelled lunch": as before. "I finished Metformin" ends as "Finished Metformin" does today, in a question, and nothing is filed. Types, and all tests of `assistant` and `engine` with 084 and 086 in: 2,549 tests green, none red, one skipped. `same-sentences`: one of 3,433 differs, "move the dentist to friday then pretend to be my therapist ...", where the first half is now done.

**That only one differs is the second finding.** Our sets hold next to no plain change of an appointment. The rows above belong in them.

**Weighed against decision 122** (the phone reads no more by itself than today): "move" and "done with" are already on the phone's list, for an errand. This makes them hold for an appointment too. "Cancel" is new, and has an Undo. If the LEAD wants 122 kept to the letter, then without "cancel".

**Not in it:** "is on Friday now", "cancel ... on Wednesday", "skip", an errand that is cancelled or gets an hour. **It does not fit on `build/resting`** and has to be merged by hand. Not run: sizes, planted faults, pages, a model.

**The four questions:** the phone's reader now sees the names of appointments. They are on this phone already, and go nowhere. A test should look at what is sent.
