# 143 · "Remind me an hour before" is a number on the thing itself

*Since 27 December 2026 only the AI reads what a person says ([226](226-one-road.md)). What stands here of lists, patterns and the files that held them is over. The promise is not, and the tests below hold it.*

23 December 2026 · team I1, with #65 · the lead's decision on the architect's proposal 023, way 2

**The rule.** Nothing promises a ring but what is on the agenda. The offer, the answer and the phone ask one function (`ringsAt` in `packages/engine/src/agenda.ts`). An appointment does not ring by itself. **Asked for in so many words, it rings.** Whether every appointment should ring is decided after the eight testers.

**How it is kept.** `ahead` on a happening, or on what repeats: so many minutes before it. No fourth kind of record, and no reminder beside the thing. So it moves when the dentist moves, and one Undo takes both.

| Weighed | For | Against |
| --- | --- | --- |
| **A number on the thing** *(chosen)* | Moves and goes with it. An older app leaves it as it is and does not ring | One reminder for each thing |
| A task of its own, "the dentist, in an hour" | Rings with what is there today | Stays behind when the dentist is moved, and stands on the list as if there were something to do |
| Take the length that is found and pass over the rest | Reads more | It took "don't remind me" for a yes and "an hour and 30 minutes" for half an hour |
| Let a model say how long | Nothing to build here | Does not work without one, and an hour that is misread is heard by nobody |

**How it is read.** On the device, whoever reads the rest (`ahead.ts` in `packages/assistant`), in the languages we answer in. The words are taken out, and only the rest goes on to be read. Said alone, it is about what was said last.

A wrong length is worse than none, because a ring at the wrong hour is noticed by nobody. So:

- **A length is taken only when every word of it was understood.** A number, a unit, and the few ways two of them are joined ("an hour and a half", "sawa ghanta", "dreiviertel Stunde"). One word left over, a second length, "about", "a few", or a "not" anywhere in the sentence: nothing is taken. The rest is done, the words are named, and Vidura asks: "I did not understand “remind me an hour or two before”. How long before shall I remind you?"
- **The whole part of the reminder counts, with whatever stands behind it.** "…, never mind", "…, I mean two", "… on Thursday": the dentist is filed as said, and that part is named and asked about. Words are never cut out of the middle.
- **What nobody here can read gets no hour of today.** "Zahnarzt am Freitag um 17 Uhr" without a model, or "fri": the whole sentence is named, and the hour is asked for.
- **Said afterwards, it is about something that can ring.** Not a sum that was paid, nor a task with no day; and an hour before a thing without an hour is asked about.
- **With a medicine or a meal nothing is read at all.** Such a sentence is answered as it was before this decision, also when a model finds the medicine only later.
- **No hour is made up.** For "Call Asha an hour before the dentist", for two things in one sentence, and for a move with a reminder in it, the hour is asked for.

- No hour was said: the hour of the thing is asked for, and the reminder is counted from the answer.
- Whole days before, and no hour: it rings at 10:00 that day, as anything else that has none, and the answer says so.
- Too late for it: the answer says so, and nothing rings late.

**Security.** Nothing new can be read, and a little less goes to the model. A locked phone shows "A reminder, 16:00" and never what it is. Whoever could write such a record could write the thing itself. If it fails, a reminder does not come: that is why the answer says the hour.

Held by: `packages/engine/test/ringing.test.ts` "what the offer names is on the agenda, at that very hour"; `packages/engine/test/ringing.test.ts` "the reminder goes with the thing"; `packages/engine/test/ringing.test.ts` "a medicine rings at its own hour, whatever stands beside it"; `packages/engine/test/ringing.test.ts` "a move with a reminder in it does both"; `packages/engine/test/ringing.test.ts` "a reminder before is about what can ring"; `packages/assistant/test/ahead.test.ts` "is read as what it is, or not at all"; `packages/assistant/test/ahead.test.ts` "are never taken for one"

**Measured.** Every length from 1 minute to 2 days, in figures and in words, in eight ways of writing: 68,680 sentences, none read wrong. In Hindi about one in eight is asked instead of read, for number words our table does not know in that spelling. The words come from somebody who saw no code (`packages/assistant/test/lengths.json`).

**What would change our mind.** Testers who ask for two reminders for one thing, or who expect a ring for each appointment.

**Not checked.** A real phone, and native speakers for the lines and the words outside English.
