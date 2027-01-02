# 196 · The plan before and after a new yes

Holds in part: the sentence is read by the AI and not by the phone alone, see [226](226-one-road.md); how long something takes is asked and never taken from earlier work, see [234](234-nobodys-time-is-guessed.md).

V4, 25 December 2026, for #143. The rules are the lead's.

Held by: `packages/core/test/look-ahead.test.ts` "14 hours, due the 20th", "44 hours", "two promises break", "a promise moves and is still kept", "nobody said how long it takes", "kept, the plan is the picture", "by dice: nothing stands on something else", "by dice: with hours of its own", "not late only because work moves whole"; `packages/engine/test/look.test.ts` "nothing is saved by looking", "one Undo brings all of it back", "the field at the bottom", "danger, a secret and a medicine", "Can I take Friday off", "work in pieces"; `packages/engine/test/look-new.test.ts` "a plain task is filed at once", "waits in the bell", "never more than eight hours a day", "can be said in plain words", "hours of work ring nowhere"

**Choice.** Before somebody answers, the device works out what a new yes does to the rest of their plan (`look-ahead.ts` in core). Nothing is saved until they keep it, and a yes is one change with one Undo.

- **An older promise goes before the new one.** Work with a last day is late itself before it makes anybody else wait. Only something with hours of its own can break an older promise, and then that promise stands first, with its new day. The person may still say that the older one can wait.
- **Work stays in work hours.** Evenings and weekends are free unless they offer them. A thing for home is done in one go where a day has room, and never in work hours.
- **The new work takes the earliest free hours,** in pieces of an hour or more. If that is enough, nothing moves. If not, what nobody waits for moves whole to the next free place, and only where the new thing is ready earlier for it.
- **A promise is not late only because work moves whole** (the lead, 25 December). Where it fits before its day in two parts of an hour or more, it goes in two parts, and the page says so. In 271 plans by dice, three promises were left late.
- **In time** is done by the end of that day. Late is counted in days of the calendar.
- **How long it takes** comes from their own finished work of the same kind, and is marked. If there is none, nothing is worked out, and it is asked. A model never makes up a number.
- **A tick on one piece** is that piece. Its minutes count as time spent on the thing (#144). The last piece ends the work. A tick on the work itself, or "The website is done", ends all of it, and the hours that were still to come are free again; so does dropping it.

It writes no new kind of record: one thing, and a happening for each piece.

**Weighed**

1. **The search we have** (`plan.ts`), with the new work cut into small parts. It looks for the cheapest whole and may move three things to save an hour. Nobody could say why, and the twenty cases by hand could not be checked by hand.
2. **The nearest last day first, whoever waits.** It fits the most in, and makes Ravi late for a website that nobody has said yes to.
3. **These rules, one after the other.** Each move has one reason that can be said in a sentence.

**Not covered.** What somebody else shares with them. A journey's way there and back. Something that comes again and is pushed off its day is left out that time. A thing without a length is named and not counted, but for work on a day off.

**How it is reached.** By a sentence, and nothing else is added to the app. It opens for a choice with a last day that is taken on or names hours, for a task with a last day that is taken on, for a choice with an hour and a length inside the hours of work, and for a choice of several whole days. "Submit the form by Friday" is filed at once, and so is "Write the report, 3 hours, by Friday", with its hours and with a button, "See how it fits" (#148): what was said must not hang on an answer that never comes. Something with a price, danger, or anything that touches a medicine goes the old way.

**A day off** ("Can I take Friday off?") takes the hours of work of that day. It is written as one fixed thing on the day and in no list of things to do, so nothing else is put there afterwards. A day without hours of work, and half a day, do not open it.

**Said and not asked** ("I'm taking Friday off", the owner, 2 January 2027). It leads to the same page, which then says what moves and answers no question. What is fixed there is named and stays, and the day off can be kept beside it; one tap leaves it out. Where nothing has to move and nothing is fixed the day is written down at once, without a page, and its hours of work go with it. The AI says that it is a day off (`free` in `act.ts`), also of the question: no pattern reads the sentence any more. Leaving out the hours of work on a day ("No work on Thursday") is the same thing. Work that has only a day and no hour moves as well, to the next day of work, or to one before it where that keeps a promise. Beside something else in the sentence, and on a bad day, it is written down as before. Held by: `packages/engine/test/look.test.ts` "taking Friday off", "nothing stands is written down at once", "a day and no hour moves as well".

**Nobody answered** (#148, the architect's 077). A look that was left open waits in the bell, "not in your plan yet", and leads back to its page. What was taken on rings once on its last day. A question waits and does not ring. It goes when it is kept, with "Not now", or a day after its last day, and Undo brings it back (`look-open.ts`).

**When somebody works** (#148, the architect's 078). It is one record, a stretch of the week that holds. It is told in plain words ("I work Monday to Friday, 10 to 6"), which the phone reads alone, or on the page of the first look with a tap. It rings nowhere and is nothing to tick off. Until it is told the look takes eight hours, Monday to Friday, 9 to 5, says so right under the headline, and writes none of that down. Weighed: nine to nine on every day, as it was at first, which laid twelve hours of work into a day and called it fitting; and a question at the start of the app, which breaks "nothing to set up".

**What stands where.** What was asked and how it was changed stands on the sentence (`look` in `reply.ts`). The picture is worked out from the records each time it is drawn (`ahead.ts`, a file that is fetched when one is opened). Only what was kept is stored as it was seen, and it goes when a record that it names is forgotten. A plan that has moved on since the drawing is drawn again, and nothing is written.

**It asks no model and gives no advice,** so it is there without a connection and with the switch for choices off. Alone, the phone reads the plain English form of the sentence only.

**The bar at the bottom** changes the picture when the words are plainly about it: what stays, what can wait, the hours, another last day, a day that is offered. Words of change that fit nothing are answered so, and the picture stays. Every other sentence goes its usual way.

**The way in which nothing moves** (the owner, 27 December). "Nothing moves if you work 2 more hours a day until Fri 15 January" stands under what moves, with the same weight, and without a word about whether that would be good. It is the smallest number of half hours on each day of work with which nothing has to move and nothing is late, and it ends on the day on which it is no longer needed. The hours lie right after the usual ones, around what stands in the evening. The usual hours stay what they were told: longer days are only the hours at which the work then stands, so there is no record of them, and Undo needs nothing of its own. A tap shows them, and "Keep this plan" keeps them, like every other way on the page. Said ("I can do 2 more hours a day this week"), they hold for the days that were named, and then older work may move as before. It is not offered where two things stand at one hour, for work at home, or while nobody knows how long the work takes.

**How long a day may become is theirs to say.** Everybody starts with 12 hours a day and 4 on top. "I never work more than 10 hours a day" and "at most 2 extra hours" are two lines of what is known (`most-day`, `most-extra`), so they can be read, forgotten and taken back like any other, and leave the device no more than those do. They stand on the page of the hours of work. Where a limit keeps the way from being offered it is named, with what would be needed, and can be changed right there. Only what cannot be is refused: more than 24 hours, or a longest day that is shorter than a usual one, and then it is asked which is meant. Weighed: a setting of its own (one more place to look), and a limit in the records of the hours of work (it would be lost when somebody tells new hours).

Held by: `packages/engine/test/longer.test.ts` "from an empty app", `packages/core/test/look-ahead.test.ts` "by dice: with the longer days".

**What would change our mind.** People who say yes, keep the plan, and then move the pieces by hand most of the time.
