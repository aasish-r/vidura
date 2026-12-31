# 234: How long something takes is asked and never guessed

**31 December 2026. The owner decided it:** "Don't auto guess. Better would be asking user for estimates when they add task or when they plan. That might be better for v1."

Held by: `packages/engine/test/takes.test.ts` "a task without a length has none on record", "a skipped question never comes back", "an appointment without an end", "a plan places what has a length", "gets the length that is answered"; `packages/engine/test/took.test.ts` "how much is left is never worked out"; `packages/core/test/look-ahead.test.ts` "no guess for this one"

## What guessed until today

| Where | What it did | Now |
| --- | --- | --- |
| A task that was said | got 30 minutes, marked as a guess, and was planned with them | has no length |
| An appointment with an hour and no end | got 60 minutes, and its row said "till 16:00" | shows its hour alone |
| Something that repeats at an hour | got 60 minutes | has no length |
| "Should I take it on by Friday?" without its hours | went by an earlier task that shares a word in its name | asks for the hours, as it did where there was no earlier one |
| "About 7h left" on a goal or project | went by the last two that share a word | is gone. What has gone in stays |
| An evening out that was weighed and chosen | was written down with 60 to 180 minutes, by its word | is written down with its hour alone |
| "What now?" | named a task that fits by its 30 guessed minutes | names only what has a length, and says that others have none |
| "Plan my week" | placed everything, with guessed lengths | places what has a length, and says how many it left out |

## The choice

- **Beside the answer that made a task stands one quiet question,** "How long will it take?": 15 and 30 minutes, 1 and 2 hours, a field for any other, and Skip. It holds nothing up, and nothing waits for it.
- **Once for each task.** Answered, it is the `minutes` that exist. Skipped, it is marked (`asked`), and neither an answer nor a plan asks again. Not touched, it is gone the next day.
- **A plan asks about one at a time** of those that it left out. With an answer that one gets its place in the same days.
- **Never** for an appointment, something that repeats, a medicine, what others share, or a payment, and not on the very first answer, beside another question or on a bad day.
- **Said is as good as tapped:** "two hours" in the sentence, or "it takes 20 minutes" afterwards.

**What is laid around something without a length** still needs some room, or a plan would put two things on one hour. So an hour is kept clear for an appointment and half an hour for a thing to do (`roomOf`), and while an evening is weighed, as much as such an evening usually takes. That is written nowhere, and no page says it as a length.

**What stays, because it is no guess about a task:** the hours of work that a look ahead takes until somebody has told theirs, which the page says and offers to change; what is worked out from times that were measured, and shown as worked out; and "About how long did it take?" afterwards (#144).

## Four questions

What new can be read, and by whom: nothing, and nothing more leaves the device. Who could misuse it: nobody new. What stops a wrong answer: only whole minutes up to a hundred hours, on one's own open task that has none. What happens when that fails: the task stays as it was.

## Weighed

- **Keep the guess and show it as one.** A person who sees "30 min" takes it for their own.
- **Ask before the task is filed.** Then a question stands between somebody and the thing they wanted to be rid of.
- **Ask only when planning.** Fewer questions, and then many at once. The owner named both moments.

## What would change our mind

If nearly everybody skips it beside the answer, it goes there and stays with the plan.
