# 143 · "Remind me an hour before" is a number on the thing itself

23 December 2026 · team I1, with #65 · the lead's decision on the architect's proposal 023, way 2

**The rule.** Nothing promises a ring but what is on the agenda. The offer, the answer and the phone ask one function (`ringsAt` in `packages/engine/src/agenda.ts`). An appointment does not ring by itself. **Asked for in so many words, it rings.** Whether every appointment should ring is decided after the eight testers.

**How it is kept.** `ahead` on a happening, or on what repeats: so many minutes before it. No fourth kind of record, and no reminder beside the thing. So it moves when the dentist moves, and one Undo takes both.

| Weighed | For | Against |
| --- | --- | --- |
| **A number on the thing** *(chosen)* | Moves and goes with it. An older app leaves it as it is and does not ring | One reminder for each thing |
| A task of its own, "the dentist, in an hour" | Rings with what is there today | Stays behind when the dentist is moved, and stands on the list as if there were something to do |
| Let a model say how long | Nothing to build here | Does not work without one, and an hour that is misread is heard by nobody |

**How it is read.** On the device, whoever reads the rest (`ahead.ts` in `packages/assistant`), in the languages we answer in. The words are taken out, and only the rest goes on to be read. Said alone, it is about what was said last. Left alone are "Remind me to call Asha an hour before the dentist", which is something to do by itself, and medicines, which have their own rule.

- No hour was said: the hour of the thing is asked for, and the reminder is counted from the answer.
- Whole days before, and no hour: it rings at 10:00 that day, as anything else that has none, and the answer says so.
- Too late for it: the answer says so, and nothing rings late.

**Security.** Nothing new can be read, and a little less goes to the model. A locked phone shows "A reminder, 16:00" and never what it is. Whoever could write such a record could write the thing itself. If it fails, a reminder does not come: that is why the answer says the hour.

Held by: `packages/engine/test/ringing.test.ts` "what the offer names is on the agenda, at that very hour"; `packages/engine/test/ringing.test.ts` "the reminder goes with the thing"; `packages/assistant/test/ahead.test.ts` "how long before is read from the words"

**What would change our mind.** Testers who ask for two reminders for one thing, or who expect a ring for each appointment.

**Not checked.** A real phone, and native speakers for the lines and the words outside English.
