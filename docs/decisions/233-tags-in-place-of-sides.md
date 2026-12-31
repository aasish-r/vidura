# 233: Tags in place of Work and Personal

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

By tags it is a changed screen, so it waits for the owner's look at the drawing: `apps/web/src/tags-on.ts` is off. Until then the page shows Work, and beside it everything else.
