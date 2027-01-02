# 233: Tags in place of Work and Personal

Holds in part: since 1 January 2027 ([273](273-goals-are-words-on-tasks.md)) goals stand in the row on top as well, and no task stands under a heading of its goal.

**31 December 2026. The owner decided it:** "I think using tags and simplifying the architecture would give us good gains. If needed we can build working hours on top of work tag which is default." And about older records: "Don't worry about backward compatibility yet. If it breaks it breaks. No one is using the app yet."

Held by: `packages/engine/test/tags.test.ts` "Work is there on an empty app", "a goal called Work that gets another name", "the page by tags counts each tag", "a routine takes tags too"; `packages/engine/test/tags-apart.test.ts` "two devices"

## Why

Every task stood under one of two records with a role of their own, `side`. They had to be made before anything could hang on them, be kept when the sentence that made them was taken back, be left out of what an answer names, and be found again when an earlier version had lost them. A task stood under a goal or under a side and not under both, so work for a goal was no work. Beside that stood tags, which do the same and more.

## The choice

- **The role `side` is gone.** What is one's own needs no mark. What is work has the tag "Work", in `tagWords`, like any other tag.
- **"Work" is there from the start.** It is offered on every task, note and routine, also on an empty app. Nothing is written for it before somebody uses it.
- **The hours of work rest on it.** Only what has the tag is laid into them. The hours themselves are work by what they are (`give: 'hold'`) and carry no tag. `isWork` in `packages/core/src/tags.ts` is the one place that says it.
- **A task said while a tag's list is open has that tag,** as notes had it already.
- **A routine takes tags too,** or one that was said at work could never be put right. A medicine and the hours of work take none.

**When somebody takes Work off a task,** it is no work any more: it leaves that list and is laid around the hours of work. When the last one is gone, the tag is still offered.

**When somebody renames it:** there is no page on which a tag gets another name. Only a goal takes its tags along when it is renamed. If a goal is called "Work", its tasks keep the tag Work and get the goal's new name beside it, so they stay with the goal and stay in the hours of work.

## What breaks

A record of the version before that hangs on a side is not read, not converted and not kept in its old form, as the owner decided. Such a task stands in the list without Work. This waives the rule about records of the version before for this change alone. Two devices on this version lose nothing, and neither does Undo.

**Tests that went, because what they held is gone:** "a device that has lost the place to an earlier version rings again" in `packages/engine/test/first.test.ts`.

## How much code went

The parts about sides: a role of records, `sideOf`, the making and keeping of the two records, eight places that left them out of what is said or taken back, and `tasks` in `screens.ts`. **In length the code stayed as it was:** 127 lines went and 147 came, because tags now have a list of their own on the page, reach routines, and are put together when two devices had each set one (`both-tags.ts`). What went is the special case and not the size.

## Four questions

What new can be read, and by whom: nothing. Who could misuse it: nobody new. Tags of a task are never on a shared record and do not go to the model. What stops them: `canTag` refuses what is shared or sealed. What happens when that fails: the tag is not written.

## Weighed

- **Keep both, and draw sides as tags.** Nothing breaks, and everything that made it hard stays.
- **A setting that says which tag is work.** One more thing to set, for a word that nobody has asked to change.
- **Work as a record of its own.** Then it must be made, kept and found again, which is what sides were.

## What would change our mind

Somebody with two jobs, whose hours are not the same. Then the hours of work say which tag they are for.

## The page of tasks

**The owner saw the drawing on 31 December 2026 and said: "Yes switch on".** The page by tags is the only one. The page with Work and Personal is gone, and so are the switch and the word Personal.

- **It opens on All.** Then Work, also with nothing in it, then every other tag in use, the most used first, then Shared. No tag is left out, because a tag that has no place in the row could not be found.
- **Each row carries its tags,** between the name and the day. Two are left out, because the page says them already: the one it is open on, and the goal that the row stands under. A phone has room for one and says how many more there are; a laptop shows all. Work comes first, because it decides about the hours.
- **When the last task under a tag is ticked, the page stays on that tag,** with what was done there in the last days and nothing else ([290](290-done-stays.md)). An address of a tag that is gone shows All.

**Where it is not as drawn:** a row is 44 high and not 37, or a finger would miss it, and a long name goes on in a second line and is not cut. The laptop was not drawn: there the tags wrap, and stand beside the day under the name.

Held by: `packages/engine/test/tags.test.ts` "each row carries its tags", "every tag in use has its list", "the last task under a tag is ticked"; `apps/web/e2e/takes.spec.ts` "opens on everything, a tag gets its own list", "is changed for another word", "a long tag and many tags fit", "planned into the hours of work"
