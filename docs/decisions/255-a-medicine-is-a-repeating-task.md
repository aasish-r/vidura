# 255: A medicine is a repeating task with the tag Medicine

**1 January 2027. The owner asked:** "Why is a new parallel system built for medicines. They can be simple tasks with reminders right", and to the lead's proposal: "Plan and go ahead with changes. Overall idea of your's looks good".

Held by: `packages/engine/test/comes-again.test.ts` "one row under its tag", "of two people is two", "missed yesterday", "open ones first"; `apps/web/e2e/comes-again.spec.ts` "a tick marks the turn of today"

## What repeats stands on the page of tasks

The owner: "We would be able to see these new medicine tasks on the tasks page too right?"

- **One row for each, and never one for every day,** with its tags and the next time: "Metformin, today 20:00". All hours of one medicine of one person are one row.
- **They stand below the tasks,** under "Comes again", those that can be marked today first. So what comes every day pushes no task out of sight.
- **A tick marks the very turn that the row names,** and for a medicine that one dose. The row stays in its place, shows the next time, and has Undo beside it. Before its hour a dose has no box to tick here.
- **The tag Medicine is what the record says already** (`isDose`). Nobody has to put it on, and nobody can lose it.
- **Not listed:** a class, a visit, a meal, hours of work and sleep, what a calendar brought, and a payment that only goes out. They are nothing to do, or have their place in the day.

## A medicine is set, changed and stopped as a task is

**There is no card and no "Right" any more.** "Telma at 8 pm every day" is set at once. The answer names what rings now, and it is read back from the records, so it never promises a ring that is not there: "Telma, today at 22:00. Afterwards every day at 20:00, as before." One Undo takes it back. Another hour, other days, an end, some days without it and a stop go through one piece of code for everything that repeats (`every-turn.ts`).

**What stays different, and why**

| | The harm it prevents |
| --- | --- |
| It rings once more after half an hour when nobody answers | a dose is forgotten |
| "Taken" marks one dose of one person. A doubt marks nothing | a dose stands as taken that was not, or the other way round |
| A dose stays on its day: it is left out or put to another hour of that day, and never to tomorrow | two doses on one day |
| No advice on doses. Words of danger open the help page | somebody changes a dose on a word of ours |
| What they told about an allergy stands beside the medicine in their own words, each time one is set or renamed | a reaction to something that they had told us |
| An hour that was not said is asked and never chosen, and the question rings once | silence, or a wrong hour |
| "Every day", said of one that has days of its own, is asked once. Stopped and named again with an hour alone, it comes back on its own days | once a week becomes seven times a week, and an Undo may come too late |
| One night gets no dose more than it had: what a change brings within eight hours of another dose is left out that night, unless both hours were said or both stand for good | taken at eight, moved to one, and it rings again |
| While the AI itself asks a question back, nothing of a medicine is set or stopped before the answer | a guess about a tablet |
| "Delete" asks whether it is to be stopped, or was written down by mistake, and says that the history goes. A loose word offers neither a medicine nor the mark of a dose | the history is lost |

**On record nothing changes.** A medicine was something that repeats before this too, so nothing is converted. A card that an older version left open asks to be told once more: nothing of it was on record.

**The AI has no acts of its own for medicines any more.** Six went (`med_set`, `med_stop`, `med_skip`, `med_taken`, `med_missed`, `med_doubt`). A medicine is a task, a move, a drop or a done with `medicine: yes`; `from` says from which day on for good; the kinds `missed`, `doubt` and `past` say the three things that only a dose or a medicine has. The form of the job `act` is version 5.

**Tried once with the real AI, 1 January 2027:** 32 sentences, each asked once, the right answers written down before (`evals/road/tries.jsonl`, `simple` and some of the older ones). All four emergencies opened the help page, and no dose was marked that was not taken. 29 held at once. One expectation was too narrow: the morning dose went by `drop` and not by `move`, and what rings was right. One was a fault of the app, mended and a test, word for word: what was told beside a new amount had become the name. One stays: "Delete Telma, I typed that in by mistake" stops it and keeps it, instead of asking; the bin beside it deletes it. The sentence that mends it in the instructions is `TYPED_WRONGLY` in `packages/assistant/src/prompts/act.ts`; how it was tried and switched on stands at the end of this record.

**What is no longer tested, because it is gone on purpose:** everything about the card (what it shows, what is open on it, leaving out a row, "Right" that comes late, two cards at once, buttons for the hours on a locked phone); that a change waits for a yes; that a stop is asked about. **Not promised any more:** an hour that was asked and is answered differently on two devices that had not met gives two hours, as two sentences did before. **What goes the way of a task and has no test of its own beside it:** each way of saying other days, an end or a pause; random lives against a plain calendar hold them together.

Held by: `packages/engine/test/from-empty-medicine.test.ts` "every step has its Undo", "marks one dose of one of them", "leaves the other as it is"; `packages/engine/test/every-turn.test.ts` "after any changes"; `packages/engine/test/held.test.ts` "the night has one dose", "one day's becomes every day's", "comes back on its own days", "dice: after any changes"; `packages/engine/test/open-hour.test.ts` "without an hour the question rings once"; `packages/engine/test/must-not.test.ts` "whichever act filed it"; `packages/engine/test/delete-said.test.ts` "stopped or goes with its history", "a loose word stops no medicine"; `packages/engine/test/twins.test.ts` "is tapped on two devices"; `packages/engine/test/beside-online.test.ts` "come to rest"

## Whatever was taken stays

The owner, the same day: "we might need to store all medicines user ever took for their medical history".

- **One that ends stays on record as ended,** with its days, its marks, and their own words where they said why.
- **When its hour, its days or its amount change for good, what stood before stays beside it as an ended one,** and the changed one names it (`replaces`), so each has its own days. Another end, the spelling of the name, or a change on its first day before a dose was taken leaves nothing behind. A dose is always told with the amount and the hour of its own day.
- **One of earlier days can be told:** "I took Zorvex from March to May" is written down with these months and never rings. What nobody said is unknown, and is not guessed.
- **The list for the AI does not grow by any of it.** A question about earlier days is answered on the device.
- **Deleting is for a mistake.** It takes the history along, says so, and has its Undo for thirty days.

No new kind of record and no new field. Held by: `packages/engine/test/medicine-past.test.ts` "what stood before stays with its dates", "one that is stopped is kept", "unknown and not guessed", "what was taken in certain days", "deleting is for a mistake", "what stood before is there once"

## One page for all of them

Under Body, in the health record, one row leads to the page with every medicine. It stands in place of the list that was there. The owner saw the drawing first: "Medicines page looks good. other people behind a tap is better" (1 January 2027).

- **One's own first:** what is taken now, with how it was before under it, and then what was taken earlier, each with its dates. What nobody said is called unknown.
- **Each other person behind a tap with their name,** and on no page but theirs. What somebody must not have stands on their own page, in the words in which it was told.
- It counts and lists, and says nothing about whether a medicine is right. It cannot be printed, sent or shared.
- **One that is taken when it is needed has "I took it" on its page.** A second tap in the same minute is the same dose. Opened again it is gone, and not a dose that waits for its mark: it was never due.
- **Where nothing can ring, that stands under the question for the hour,** before one is given: "Please keep your usual alarm."

Nothing new can be read by anybody: the page shows on this device what was on record. Held by: `packages/engine/test/medicines-page.test.ts` "with how it was before under it", "behind a tap with their name", "twice in a minute is once"

## What was said last holds

Somebody who had not built it tried to break it as a person would, before this part joined. Ten findings; each is a test now. What they come down to:

- **A change from a later day on leaves pieces that follow each other.** An Undo of an older change, or a word said on another device meanwhile, broke that line: two hours rang, or none did, or it rang again after a stop. So the line is laid out anew after each of these, from what was said: on each day the piece counts that was said last of those that have begun, and it ends the day before the next one. A stop takes along what was said before it. Nothing is written when it stands so already, and every device comes to the same.
- **A dose is found by the hour that was named, whatever its mark,** and never the next open one of that day. Where two are marked and nobody said which, none is changed.
- **An hour that is asked for waits with what was told:** its days, the amount, whose it is. "At eight" keeps "on Tuesdays", also where the AI fills in "every day".
- **One for when it is needed** can be stopped, a ringing one can become such a one, and get hours again.
- **The answer names every later stage,** and says "this once" only of what rings once.

What Undo still does not do: taken back in another order than it was made, a change leaves what was changed since, and says so. Each day has its one dose then, and not always the one that stood first. Held by: `packages/engine/test/last-word.test.ts` "taken back in any order", "two devices that are apart", "the one that was named", "its hour was asked for", "the hour of its own day", "names every later stage", "can be stopped"

**Weighed**

1. **Keep the card for a change only.** Then there are two ways again, and somebody who says "stop it" has to look whether it was heard.
2. **Everything at once, and nothing asked.** Shorter, and the three questions above are the cases in which an Undo comes too late.

**What would change our mind.** Medicines that are set wrongly and noticed only by a wrong ring.

**The run of 1 January 2027, with `TYPED_WRONGLY` on:** "Delete Telma, I typed that in by mistake" was read as a deletion and asked about first, and "I don't take Telma any more" stayed a stop, each asked once. The switch went on the same day.

## Switched on, without the large set about danger

**1 January 2027, the owner,** after reading the advice to ask the large set about danger first: "Switch on and skip paid test. Let's test later". It is about `TYPED_WRONGLY` here and `SOME_DAYS` of [257](257-hours-for-some-days-only.md). `MEMORIES_GO` of [263](263-memories-go-along.md) was off at that moment and went on later the same day.

- **What was not asked.** The run of that day had all three switches on. Two on and the third off is what people get now, and the AI has not been asked with exactly that. The whole assembled instruction was read once: nothing in it speaks of memories while these are off. The large set about danger was not asked with the new wording.
- **Which saved answers are stale.** All 2,067 of `evals/road/run.mjs recorded`: danger 642, tablets 21, taken 24, reading 319, more 88, limits 973. They were stale before this change too, by the same number, so nothing that was judged is judged no longer. That set stands in no list of checks and is red by itself. None was deleted, and none was recorded again. The 171 saved answers of the trials are played through the app and hold.
- **Since 2 January 2027** the short part about danger, 172 of the 642, is asked again and judged ([280](280-what-the-ai-refuses.md)).
- **Until when.** Until the owner agrees to a paid run of that set: `docs/next-tasks.md`, F14. No check was loosened for it, and none blocks a join or a release because of it.
- **What holds without the AI.** A deletion of a medicine is asked about by the app, whatever the AI says, and has its Undo.

Held by: `apps/web/e2e/switched-on.spec.ts` "asked about before it goes"; `packages/engine/test/delete-said.test.ts` "stopped or goes with its history"
