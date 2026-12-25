# 184. The calendar is somebody else's

**Choice.** An event that was read from a person's calendar is shown and planned around, and Vidura never changes it (#140).
- **It looks like it:** a line at its side and quieter words, on the day and in the week. Nobody asks whether a meeting was done.
- **A tap or a sentence that would move, tick, rename or drop it** is answered with "That stands in your calendar, and I change nothing there. Change it there, and I follow." The filing refuses as well, so that a new way of saying something cannot get round it.
- **Clearing a day** leaves its meetings.
- **The name of an event never goes to a model.** Somebody else may have written it, and it may be about health. The model hears "something in their calendar", and the device puts the name in. A last look before sending refuses a request that names an event all the same; then the device answers alone.
- **An invitation nobody has answered** (Android) stands on the day as "not answered yet" and takes no hours. A clash with it is said in the same words, and nothing is offered to be moved. A declined one stays out, and a "maybe" counts as an answer. It is told apart by its id and not by a new field, so an older version shows it as an event. For Google only what was accepted is to be read, until the security review has spoken.
- **Switched off, all that was read goes** in the same step, and Undo brings it back.
- **An evening with an event in it is not called free.**
- **An event that overlaps something of one's own today is said first:** "The review runs into “School concert” at 18:45." Under it stands "Move the review", which opens the review where it can be moved. Nothing moves by itself. What gives way anyway, such as dinner, is not named.
- **On a phone two blocks side by side carry no letters.** There is room for one, and it says nothing. A screen reader hears the names, and the day tells them.
- **In the week an event inside working hours is not drawn,** as everything of work is not. It stands on its day.

**Why.** Until now a sentence moved Vidura's own copy. The meeting stood where it was, and the person would have come late.

**Weighed.**
- *Change the copy and say so.* Then there are two calendars, and the one that counts is not the one that is looked at.
- *Write the change into the calendar.* That is a second yes and comes later, one entry at a time, for what Vidura planned itself.
- *Forget an event for good when somebody says so.* Kept as it was: forgetting is theirs to ask. The event comes back at the next reading if it still stands in the calendar.

**Not covered.** A calendar in a browser. What it needs from Google is in `docs/calendar.md`.

**What would change our mind.** People who say again and again that a meeting has moved, and whose calendar is kept by somebody else.

Held by: `packages/engine/test/calendar.test.ts` "no tap changes an event"; `packages/engine/test/calendar.test.ts` "no sentence changes an event"; `packages/engine/test/calendar.test.ts` "switched off, everything that was read is gone"; `packages/engine/test/calendar.test.ts` "is not called free"; `packages/engine/test/calendar.test.ts` "is said first, with the way to move it"; `packages/engine/test/calendar.test.ts` "a clash is weighed without the name"; `packages/engine/test/calendar.test.ts` "only the task goes by its name"; `packages/engine/test/calendar.test.ts` "an invitation nobody has answered is shown as that"
