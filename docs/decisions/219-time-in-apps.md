# 219. Time in the apps of the phone

27 December 2026, V1, for #185. The pages wait for the owner's yes to the drawing; this is what stands under them.

## The choice

- **An app is a "service" on record.** Which of the three words it has, "Takes my time", "Useful" or "Do not count", is what it stands under (`parent`), and `guessed` says that the word is ours. No new field and no fourth kind of record.
- **A day is at most three readings:** after lights out, during work, and the free time. Each holds the minutes by app. The word is not in them, so a word that is changed holds for the past too.
- **A minute is in one part.** After lights out goes before work. Lights out is the night that the phone measured, else the hours of sleep that were said. Work is the hours of work on record. Where they are not known there is no such reading, and the page has no such row. A reading that is there and empty is a zero that was seen.
- **The first word is a guess** from the kind that Android gives. An app without one is looked up in a short list, and does not count if it is not there.
- **"Screen time" as one total is made no more.** A line that somebody made of it goes on, and what one had before stays.

## Security

- **What can be read that could not be before:** the names of the apps on the phone, with their minutes by part of the day, by whoever has the records open. They lie in the person's own locked records, so they also lie at our server like every other record: locked, and we hold no key. The hours in which an app was open are used for the sum on the device and are not kept.
- **They do not go to the AI.** A reading has no words, and services stand in none of the lists from which a request is made. "Instagram is work for me" is read on the device alone. A sentence that a person writes with the name of an app in it, and that is something else, goes the way of every sentence.
- **It begins with a tap,** on Android's own page "Usage access". Switched off, nothing is written.

## Weighed

- **Every spell with its hour.** Then lights out could be moved for months back. It would also be a record of every time somebody took up the phone. The phone knows the last seven days and is read again each day, so hours that come late still count for those.
- **A line of its own for each app.** Lines stand on Track, are found by name and are given to the reader of a sentence. That is what must not happen here.

## What would change our mind

The owner wants another part of the day for the weeks before, or people correct the first word of most apps.

Held by: `packages/engine/test/apps.test.ts` "no request to a model holds the name of an app"
Held by: `packages/engine/test/apps.test.ts` "each minute in one of them"
