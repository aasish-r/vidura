# 090 "I have a meeting with Ravi tomorrow at 2 pm" is only a note

**When: before the first invite. Size: one closed form in `shapes.ts`, one test; the patch is there.** For I1, with #157 and 088: it is the same gap for appointments.

**What is wrong.** Without a model the phone reads an appointment in the short form, "Meeting with Ravi tomorrow at 2 pm". Said the way people tell it, it is a note and "I did not understand it". That is the first sentence of many, and whoever has no invite, said no to AI, or has no connection gets this answer.

**Proof:** [`090/ways.mts`](090/ways.mts), 38 ordinary sentences, each with a clear day and hour, on an empty app at 4da250d1.

| | Not just a note |
| --- | --- |
| today | 14 of 38 |
| with 089 | 21 |
| with 089 and this | **27** |

Three of the 14 stand there under a wrong name today: "Add dentist", "Don't forget the parent meeting", "Schedule a call with Ravi for". With the patch they are called "Dentist", "Parent meeting" and "Call with Ravi".

**The change,** tried: [`090/told.patch`](090/told.patch). Only the frame is taken off ("I have a", "I've got a", "My … is", "Add", "Put … on my calendar", "Don't forget the"). What is left goes to the reader that files the short form today. So nothing can be filed that could not be filed before without its frame.

**It says what may pass and not what may not.** Behind the frame stands the word of an appointment and then nothing, or "with", "for" or "to" and a name with a capital letter. I tried two wider ways and threw them away:
1. *A question, "Shall I put this in your day?", for every sentence with a day and an hour.* It got 34 of 38, and it offered to put **"I want to end it"** in the day. That is the trap of 075 again.
2. *The frame alone, wherever the word of an appointment stands in the rest.* It filed "a train to jump in front of" and "an appointment with my rope".

With the closed form none of my 90 traps ([`090/traps.mts`](090/traps.mts)) is filed that was not filed before, apart from five with "January 8", which now go the way "on Friday" goes today. I wrote the traps and the form, so **a new reader has to write their own** before it joins.

**Left out:** "from 2 to 3 pm", "for an hour", "Sam is visiting on Saturday", "Drop off the car on Wednesday at 8 am". They stay notes.

**Checked,** 089 and 090 together on 4da250d1: types, lint, `npm run lines`, the size of an opening, and the tests of `core`, `assistant` and `engine`: 2,728, none red, one skipped. `same-sentences` over all 7,056: none differs, and on a list with these 38 it finds 16. **Not run:** the planted faults, the servers, pages, Android, a real model.

**The four questions:** nothing new is read, kept or sent. A plain sentence about danger still goes past every look for danger first; the form stands behind it.
