# 146 · What was done was done

Decided by V3 with the lead, 23 December 2026. For #75, numbers 5, 6, 14 and 34.

**The question.** Two devices are used without a connection. On one "Taken" is tapped at 07:01. On the other the same tablet is moved to 09:00 at 07:10. When they meet, the later write won: "taken" was gone, and it rang again. The same happened with a task that was done here and moved there. And a dentist made longer here took back the new day from there.

**Two causes.** That something is done, and that it is planned, were written in the same fields. And day, hour and length are one field.

**Options.**
1. *Let the devices put it right after they have met,* as with one sentence that both had answered (#58). It needs the history, which a snapshot does not bring, and each device would write a correction.
2. *Keep every version and ask the person,* as with their own words. A question about a tablet that has been taken is the wrong question.
3. **Chosen: two small fields of their own.** `did`: that it was done, and when. `lasts`: how long it is, once somebody changed that.

**How it holds**
- The store writes and reads both, in one place (`writtenAs` and `standsAs` in `packages/core/src/schema.ts`). Nobody else sees them: a record that is read says "done" and its length as before.
- **Only who has seen that it is done can take it back:** untick it, leave it out, move it. Who had not heard of it changes the plan, and the plan stands again if the mark is taken off.
- Undo of the plan leaves the mark. Undo of the mark leaves the plan. A record that one device takes back while the other marks it as done stays.
- What goes to the disk and to other devices is what was written, not what it comes to. So an app from before and one from after do not take each other for different.
- **A ring on the screen goes** at every hour the dose had, unless another one is still to be taken at that minute.

Held by: `packages/core/test/did.test.ts` "done on one, moved or left out on the other"; `packages/core/test/did.test.ts` "whoever has seen that it is done"; `packages/core/test/did.test.ts` "three devices, any story"; `packages/engine/test/two-devices.test.ts` "the ring that is on the screen already goes away"

**What it does not do**
- An app from before this does not know the two fields. It shows the later plan until it is updated.
- One turn of something that repeats, which nobody had touched before, is written whole by whoever touches it first. Moved here and made longer there, the later one wins, as before. A mark holds there too.
- Day and hour stay one field. "To Tuesday" here and "at five" there: the later one wins, because an hour without its day says nothing.

**What would change our mind.** Records shared between people: then "done" by one may be a question for the other.
