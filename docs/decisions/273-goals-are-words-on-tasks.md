# 273: Goals are words on the page of tasks, and the page is one list

**1 January 2027. The owner, about the pictures of Tasks:** "I asked for goals to be shown as tags on the tasks page like work and medicine are shown right. So why are all the goal tasks being stacked one below the other". This changes the last part of [233](233-tags-in-place-of-sides.md) and the sentence about Tasks in the philosophy.

Held by: `packages/engine/test/goal-words.test.ts` "a goal is said, two tasks", "the last task of a goal", "a goal and a tag of its name are one word", "two goals of one name", "a person whom a task names", "the rest soonest first"; `apps/web/e2e/goal-words.spec.ts` "a goal is said, two tasks", "many goals on a phone", "nothing stands below the field"; `packages/engine/test/clear-words.test.ts` "nothing stands twice"

## Why

The row of words on top held only plain tags. A goal was left out of it on purpose and stood as a heading with its tasks. So with four goals the page was four lists, each in an order of its own, and what comes next could stand at the bottom.

## The choice

- **Every goal and project with open tasks is a word in the row,** with its count, and looks like Work. The order is All, Work, then all others, the most used first, then Shared. So is a person or a note that a task names: the row already showed their tag, and no word led to it.
- **The address holds the goal by its id.** A new name breaks nothing. A goal and a plain tag of its name are one word, also for an older address, and a goal called Work is the word Work. Two goals of one name are told apart by what was said about them, or else by a number.
- **The page is one list under every word:** Today, what is late first; then "Later", soonest first, by the day that the row names; then what comes again. A task stands once.
- **Each row carries its goal as its first tag,** and not under the word of that goal.
- **The page of the goal is one tap from its word:** "Open the goal" stands under the line on top. A tag on a row is no link of its own: it stands inside the row, and a finger would meet the wrong one.
- **What is said under the word of a goal belongs to it,** as under a tag. A payment that is said there does not count for the goal: that is only so on the goal's own page.
- **A laptop has the same row and the same list.** The columns for each goal are gone.
- **On a phone an arrow at the edge says that the row goes on,** and a tap pushes it. A name that needs the room has its tag and its day under it.

## Four questions

What new can be read, and by whom: nothing. Who could misuse it: nobody new. What stops them, and what happens when it fails: as before. An address on the device now holds an id where it held a word.

## Weighed

- **Goals in a second row, or before the tags.** It says what a goal is, and costs a line on every phone. The owner asked for them to be like Work and Medicine.
- **The goal as a heading only when it is chosen.** The line on top says it already.
- **The tag on a row as a link.** Two targets in one row of 44.

## What would change our mind

People with so many goals that the row is pushed aside all the time and nobody finds a word in it.
