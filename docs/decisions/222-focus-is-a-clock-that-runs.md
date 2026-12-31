# 222. A focus is a clock that runs, and what pulled is a reading

27 December 2026, PL1, for #191 and #144. The owner said yes to both. Drawing: `pictures/focus` on the branch `kept/for-later`.

## The choice

- **One record for both.** "Focus on the deck till 11:30" and "Started on the website" are the same happening: planned while it runs, done with its real minutes once it is over. The field `focus` says what it is. There is one clock and not two.
- **It counts nothing before it is over.** No page adds up a clock that runs. An older version shows something in the day that nobody marked, which is true, and counts nothing either. So no new `format`.
- **With an end that was said, it ends there.** Whoever opens the app at seven in the evening has not focused until seven.
- **Without an end it is asked about after three hours,** once: "Still on it, or did you stop around 12?". It counts nothing until that is answered.
- **One at a time.** The next one ends the one before, at that minute. Two devices that were apart come to the same, because it is worked out from the hours and not from who wrote last. No minute counts twice.
- **What pulled is a reading,** one for one question, with an id made of the focus and the hour. The same answer from the phone's inbox and from an open page is one record. Not answered is unknown, and no reason.
- **Their own words** stand in `pullWords`, so two devices never lose one of them. A reading has no `text`, and so it is in no list and no search, and no request to the AI is made from it.
- **No pattern reads a sentence for it** (#192). A focus begins with a button: at the hour of a task, on its page, or in Chrome. Or it is said: the one reader gives one of four acts, `focus`, `focus_end`, `focus_more` or `worked`, and `focusRecs` writes it. All acts of one sentence are one change with one Undo.
- **The model is not told that a focus runs.** The device knows it, and so nothing more leaves than with any other sentence. The price: "I am done with the deck" is read as the end of a stretch of work. Where no focus is on that thing, the device takes it for what it then is, the thing itself is done. What cannot be, an hour before it began or hours still to come, changes nothing, and the line says why.
- **An end that has come is written down** by whichever device looks first, with the minutes that were said. "Still on it" is kept with its hour, and the question comes again three hours later.

- **The phone and Chrome get one form,** with every word ready and only the apps that take their time (`Focusing` in `packages/engine/src/phone.ts`). What comes back is a fact like any other. The time away ends nothing by itself.
- **Words that nobody should be left alone with,** written at the question, are answered as anything they say: the page with the numbers stands in their day.

- **It is offered at the hour of a task,** once for one stretch, in the day and nowhere else. What repeats, what a calendar brought and what is shorter than 25 minutes is not asked about. Since 31 December only for a task that needs concentration ([238](238-focus-where-it-fits.md)).
- **Two weeks on Time are figures first.** A sentence about a pattern needs two weeks, five answers and one reason that is more than half of them. "Not answered" is no reason and is not counted as one. What is tried stands on the card of a focus for a week.

Held by: `packages/engine/test/focus-road.test.ts` "done with something that no focus is on"; `packages/engine/test/focus-road.test.ts` "one sentence can end one"; `packages/engine/test/focus-runs.test.ts` "without an end it is asked about after three hours"; `packages/engine/test/focus-weeks.test.ts` "once for one stretch"; `packages/engine/test/focus-weeks.test.ts` "nothing before the first focus"; `packages/engine/test/focus-handed.test.ts` "what was forgotten does not come back"; `packages/engine/test/focus-handed.test.ts` "words that nobody should be left alone with"; `packages/core/test/focus.test.ts` "it runs until the end that was said"; `packages/core/test/focus.test.ts` "without an end it runs three hours"; `packages/core/test/focus.test.ts` "one at a time"; `packages/core/test/focus.test.ts` "what pulled is one record for one question".

## Security

- **What can be read that could not be before:** which app or site pulled somebody during a focus, when, and why in their own words. By whoever has their records open; on the computer by whoever uses that Chrome, until it is handed over.
- **What stops others:** the lock of the records. A locked phone shows no name of what somebody is on. At our server it lies locked, like every record.
- **When that fails,** somebody reads what a person wrote about themselves. So nothing is asked outside a focus, words are never needed, and Forget takes a focus with all its answers.

## Weighed

- **A thing of its own, "session".** A fourth kind of record, and every page would have to learn it.
- **A state "running".** An older version knows three states and would misread a fourth.
- **The end written by a timer.** The phone may be off at 11:30. What is worked out from the hours is the same whenever somebody looks.
- **The answers inside the focus,** as a list. It is written whole, so the phone and the computer would take each other's answers away.

## What would change our mind

People run two things at once and mean it, or three hours turn out to be the wrong time to ask.
