# 243: A task or a note is deleted at once, with Undo, and forgotten when the Undo is over

**31 December 2026. The owner asked for it:** "Also allow deleting tasks on app and web", and the same for notes.

Held by: `packages/engine/test/delete.test.ts` "from an empty app", "it does not come back", "the ring that is set on the phone", "when the days of the Undo are over", "a done task goes with the hours", "only this one, or all of them", "the goal says what is left", "are never deleted", "comes back whole", "what came from a note stays", "through the locked copy", "every page still opens", "goes at once, with Undo"; `packages/engine/test/beside-online.test.ts` "what ours deletes stays gone"; `apps/web/e2e/delete.spec.ts` "deleted where it stands", "on its own page", "from the list and from its page", "asks once which", "on the day: the same bin"

## The choice

- **One plain word, "Delete",** on the page of a task, an appointment or a note, which the day, the week and the lists lead to, and at the row itself on the lists of tasks and notes and on the day. Since 1 January 2027 a small bin stands at the end of each such row, the same on a phone and a laptop, for a finger, a mouse and a keyboard; before, a finger had to draw the row aside, and the owner looked for Delete and did not find it. The swipe has gone: two ways for one thing are one too many. Rows of the day that are over, and its frame, such as dinner, have none; they are deleted on their page. Nothing is asked before it. One line says what went, with Undo in the same place.
- **Undo brings back everything,** also what another device had written meanwhile. It holds for thirty days, as every Undo.
- **Then it is forgotten,** with its hours and files, on every device and in the locked copy, by the tidying that forgets whatever was taken back. Until then its words are kept, or there would be no Undo.
- **Deleted wins.** A record that is deleted carries `deleted` beside `gone`. A name, a tick or a move from a device that had not heard of it no longer brings it back, as it does after a mere Undo. Whoever sees it up again takes it off once more, under the same change, so an older version follows and one Undo is still enough. If both devices deleted it, one Undo is enough too.
- **The hours spent on a done task go with it, and the line says how many.** Hours that stay would stand on the day without a name, or with the name of what was deleted. **Money that was paid stays,** under the name of the task, or an account would no longer add up. The line says that too.
- **What repeats asks once: only this one, or all of them.** "Only this one" is a turn left out, as before. "All of them" takes the turns that were done along; "Stop this" stands beside it for whoever wants to keep those.
- **A task of a goal:** the line says how many tasks the goal has left. What waited for the deleted one can be planned.
- **What came from a note stays,** is named, and one button deletes that too. A sentence that is the note itself goes with it. For a task, what was said about it stays among the person's words, and no line says so each time.
- **An appointment now has a page,** the same one as a task, with its hour, "Move" and "Delete". It had none, so there was no place to delete it.
- **Not offered:** a medicine, its hours, what stands in a calendar, the hours of work, a step of the coach, what somebody else holds.
- **In a group nothing changes but the word:** anyone there may delete, for everybody, and it is asked first, because there no Undo brings it back.
- **Said, it works as before.** Where the AI hears "drop", a task is off at once, with Undo. Where it hears "forget", Vidura asks once and then it is gone for good, words and all: whoever says "forget it" is promised that, and the act does not say which of the two words was used. To tell them apart its instructions would have to change, and only a paid run shows what that does.

## Weighed

- **Forget at once, as "Forget it" did.** Then nothing brings it back, so it has to ask, and the owner did not take that for deleting.
- **Only `gone`, as an Undo writes it.** There somebody's later word brings a record back, on purpose. After a deletion that is the task that will not go away.
- **The word "Delete" in plain sight on every row.** A page of fifteen tasks would say it fifteen times. A bin is understood without the word, and is quiet.
- **A bin on each block of the timetable.** On a phone a block is as wide as the bin. There one tap opens the page, and "Delete" stands on it; on a laptop the chosen day stands beside the week with its bins.

## Four questions

What new can be read, and by whom: nothing. Deleted words lie on the person's own devices and in their locked copy for up to thirty days more, where "Forget it" on a note took them at once. Who could misuse it: somebody holding the unlocked phone can delete, as they could forget before, and now it can be undone. What stops a medicine from going: the engine refuses it, whichever way it is asked. What happens when that fails: Undo.

## What would change our mind

People who delete by mistake because the bin is so near, or who expect a deleted note to be out of the locked copy the same day.
