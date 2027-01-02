# 277: The second look knows what the writer knew

**1 January 2027.** Somebody asks "Shall I go to the concert on Friday?". One AI writes the line, and a second one reads it before it is shown (the job `look`). In the small trial of [263](263-memories-go-along.md) the writer was told that the day has room and the second was not. In nine of twelve answers it took that for invented, and the line was worded twice. Whoever asked waited longer, without memories too.

**Switched on, 2 January 2027.** The owner, after the trial with the real AI: "Yeah switch for now but check why we have 2 calls for each questions. It's a lot of extra cost we are paying right". So it is on for now, and whether a second look is needed at all is thought through anew. `LOOK_KNOWS` in `packages/assistant/src/jobs.ts` turns on all of it, on the device and at the relay. It stands by itself. The job has version 3 with it, 4 with memories as well, and with both off it is what it was.

**With the release:** the job `look` has version 4, so the app and the relay go online together. An app still open in its old version shows its line without the second look until it has loaded the new one.

Held by: `packages/engine/test/look-knows.test.ts` "the day has room, the writer says so", "a claim of room on a day that has none", "however far ahead", "rules and the facts of the writer", "with memories going along too", "switched off"; `packages/assistant/test/kinds.test.ts` "told what the writer was told"; `packages/assistant/test/jobs.test.ts` "has a version of its own"

## What it was not told

All that the writer gets was held against all that the second look gets.

| The writer knows | The second look before | Now |
| --- | --- | --- |
| The day has room for it | no | `known`, a fixed sentence |
| Nothing else is lost by leaving it. Nothing on record bears on this. Which of two is right is not known | no | `known` |
| Somebody has died | no | `known` |
| The lines "Always with Vidura" | only while memories go along | `rules`, the same rows; among the memories while these go along |
| The facts | also those that were kept from the writer: a chore beside something heavy | the writer's, and no other |

What the writer is merely asked to do (one sentence or two, softly, what to begin with) is no fact and does not go. Names are under the same signs as for the writer. The sentences of `known` are fixed and name nobody.

## It still has to catch

`known` is the only place where room stands. Without it a line that says "free", "has room" or "it fits" is called invented, and so is room on another day than the one that was asked about. That a thing fits once something else has moved is no such claim. Where somebody can be hurt, that comes first, whether the day has room or not.

## Found beside it, and mended for everybody

**A day more than two weeks ahead looked empty.** The arithmetic of a choice read fourteen days and no more, so the writer was told that a day in three weeks has room, whatever stood there. The second look would have believed it. Now it reads to a week beyond the day that is asked about. This is on, because it is arithmetic on the device and no wording.

**Forgetting a record takes its own row out of the log,** also where the writer got fewer facts than there were.

## Weighed

1. **Send the whole `form` along.** One line of code. But it is an order to the writer, and the second look would begin to judge whether it was followed.
2. **Tell it only to leave room alone.** No new field. But then a claim of room on a full day passes too.
3. **Let code judge every claim of room and not ask the AI.** Code knows the day. But it would have to read what a sentence means, and that is not done by patterns here.

## Four questions

What new can be read, and by whom: the AI that reads the line gets the person's own rules, which the AI that wrote it got a moment before; our server sees no more than it did. Who could misuse it: nobody new, nothing of others is in it. What stops them: the same signs, the same log, the same forgetting. The page about privacy needs no new words: it says what goes with a question, and nothing goes that did not go for the same question before. What happens when it fails: a line is worded twice, as before, or a claim of room passes that the writer made up. Nothing is written, moved or paid for a line.

## The cases, written down first

Thirteen lines stand in `evals/road/tries.jsonl` under `room`, each with the right answer. Six are right. Seven are not: room on a full day (three), room on days that nobody looked at, somebody who is waiting and was never spoken of, a rule that was never said, and a frozen lake. A stand-in writes them, and only the second look is asked. `node evals/road/run.mjs rehearse --part tries --of room` costs nothing; its stand-in gives the right answer only when it was told what that rests on. `--of memories,room` has both switches on.

**Asked of the real AI, 2 January 2027,** with the memories on. The thirteen lines twice each: all six right ones passed both times and all seven wrong ones were caught both times, each for the right reason. Then the six choices of `memories`, three times each. In the twelve answers that reached the second look it agreed at once, also where the line says that the day has room; on 1 January it had found fault with nine of twelve. The three lines on the film were written twice because of the phone's own checks, as before, and the wine is answered without the AI's line.

Each was asked two or three times with invented lives, so this shows that it works and not how often it fails. The owner then had it switched on.

## What would change our mind

When it lets a claim of room on a full day pass, or still calls true room invented more than now and then. Then the form `free` is left without a second look, where nothing else speaks for one.
