# 219. Time in the apps of the phone

27 December 2026, V1, for #185. The owner said yes to the pages the same day: the apps first, then the week with its gaps.

## The choice

- **An app is a "service" on record.** Which of the three words it has, "Takes my time", "Useful" or "Do not count", is what it stands under (`parent`), and `guessed` says that the word is ours. No fourth kind of record.
- **A day is at most three readings:** after lights out, during work, and the free time. Each holds the minutes by app. The word is not in them, so a word that is changed holds for the past too.
- **A minute is in one part.** After lights out goes before work. Lights out is the night that the phone measured, else the hours of sleep that were said. Work is the hours of work on record. Where they are not known there is no such reading, and the page has no such row. A reading that is there and empty is a zero that was seen.
- **One new field, `spells`,** on such a reading: which app was open from when and for how long, to five minutes. The owner's drawing shows the week by its hours, and sums alone cannot be drawn there. Two stretches that nearly touch are one, and what is shorter than about three minutes stands in the sum alone. An older version does not know the field and draws nothing.
- **The week has four kinds of hours:** seen, told, usual and not known. A minute is in one of them, seen before told, told before usual. The usual hours of work are striped, and the sentence never counts them as known. This took the place of the one bar of 168 hours.
- **Whether hours were work, the model says once** when it reads the sentence (#192), and it stands on the record as `job`. No word list looks for it. A record without it was told and is no more than that. Until the one road is on, one short list of words does it for today's road, and it goes with that road.
- **One question a day at most** about a gap of two hours or more in the last two days, on the page and never as a notice. Three times left, it is not asked again until they ask for it. How often it was left stands in one record, `gaps`.
- **The first word is a guess** from the kind that Android gives. An app without one is looked up in a short list, and does not count if it is not there.
- **"Screen time" as one total is made no more.** A line that somebody made of it goes on, and what one had before stays.

## Security

- **What can be read that could not be before:** the names of the apps on the phone, with their minutes by part of the day, by whoever has the records open. They lie in the person's own locked records, so they also lie at our server like every other record: locked, and we hold no key.
- **They do not go to the AI.** A reading has no words, and services stand in none of the lists from which a request is made. "Instagram is work for me" is read on the device alone. A sentence that a person writes with the name of an app in it, and that is something else, goes the way of every sentence.
- **It begins with a tap,** on Android's own page "Usage access". Switched off, nothing is written.

## Weighed

- **Every spell to the minute.** It would be a record of every time somebody took up the phone, and no page needs it.
- **Sums alone,** as this was built first. The week could not show when the apps were open.
- **A line of its own for each app.** Lines stand on Track, are found by name and are given to the reader of a sentence. That is what must not happen here.

## What would change our mind

The owner wants another part of the day for the weeks before, or people correct the first word of most apps.

Held by: `packages/engine/test/apps.test.ts` "no request to a model holds the name of an app"
Held by: `packages/engine/test/apps.test.ts` "each minute in one of them"
Held by: `packages/engine/test/apps.test.ts` "are to five minutes"
Held by: `packages/engine/test/week-time.test.ts` "never counts the usual as known"
Held by: `packages/engine/test/week-time.test.ts` "left three times in a row"
Held by: `packages/engine/test/one-road.test.ts` "because the model says so"
