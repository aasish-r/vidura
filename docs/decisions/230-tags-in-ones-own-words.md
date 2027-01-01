# 230: Tags are a person's own words, and one that is called like a goal links to it

Holds in part: since 1 January 2027 ([260](260-a-tag-opens-a-page.md)). A tag that names a person, a goal, a project or a note opens its page and holds which one is meant, and a tap on one that is on no longer takes it off.

**31 December 2026, asked for by the owner.** The code is in `packages/core/src/tags.ts`, `packages/engine/src/answers/tags.ts` and `apps/web/src/parts/tags.tsx`.

Held by: `packages/engine/test/tags.test.ts` "takes several tags in any words", "is the link to it", "is taken off by the same tap", "takes no tag"; `apps/web/e2e/owner-look.spec.ts` "a task gets tags in any words", "puts the task under that goal"

## The choice

- **A note or a task has a list of words,** `tagWords`: at most 12, each of at most 40 letters. A sign in front and double spaces go, capitals do not count.
- **A tag that is called like a goal or a project is the link to it.** Nothing else is written. So it also holds when the goal comes after the tag, and the plus offers goals first.
- **A goal that gets another name takes its tags along,** in the same change, so one Undo brings back both.
- **What hung on a goal before still hangs there.** It is shown as a tag, and the same tap takes it off.
- **What is shared or sealed takes no tag.** A tag is one person's word for a thing, and the field is not among those that go to a group.

A tag is no fourth kind of record and has no page: it is a filter in Notes and a heading on Tasks.

## The four questions

- **What new can be read, by whom.** The words stand in the locked records like the rest of a note. The server sees no more than before. No list of tags goes to the AI.
- **Who could misuse it.** Nobody from outside: only a tap of the person writes a tag. Text from a mail or a file never does.
- **What stops the rest.** `canTag` refuses a shared or a sealed thing, on the device.
- **What happens when it fails.** The tag is not written, and the page says so.

## Weighed

- **A record for each tag,** which a note points to. A new name would then be one change. But it is a noun that somebody has to look after, and two devices would each make a "Work".
- **Only goals and projects, as before.** Simple, and the owner missed exactly the other words.
- **Words, and a link by the name (chosen).** The price: two goals with one name cannot be told apart by a tag. The first by name and age counts.

## What would change our mind

People with so many tags that the row of filters in Notes no longer helps. Whether tags take the place of Work and Personal was decided the same day: [233](233-tags-in-place-of-sides.md).
