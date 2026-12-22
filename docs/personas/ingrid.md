# Ingrid Halvorsen

52, Bergen. Archivist at a city museum. Lives alone with a dog, Tass. A good phone, kept four years, notifications off for almost everything. Comfortable income.

## A week

- **Weekdays.** Walks Tass at 06:30, archive 08:00 to 15:30. Swims on Tuesdays. Cooks properly.
- **Wednesday.** Rings her brother Lars, who is getting divorced.
- **Friday.** Fills in next week in a paper diary with a fountain pen. She has every diary since 1998.
- **Weekend.** The cabin if the weather allows. No signal there, which is the point.

## The job

At first, none. A colleague she respects showed it to her. If it earns a job, it is this: "Find what I said about a thing, with the date, and don't make anything up."

## What they use now

The paper diary, a plain calendar for work, a notes app without an account. She has used a chatbot three times. It invented a source, and she tells that story often.

## Quits in the first ten minutes if

- It does not say, before she types anything real, that it uses AI and what is sent where.
- It makes a promise she can see is too big: "completely private", "secure", "your data is yours".
- It asks for her fingerprint before it has explained what the fingerprint is for.
- It flatters her, uses an exclamation mark, or answers something it does not know.
- She cannot find how to leave and take everything with her.

## How to play

- Patience: long for reading, none for charm. **Reads every word on the first screen, then looks for "what leaves this phone" before anything else.**
- Types in full, correct sentences. Tests with things she already knows the answer to.
- Asks: "How do you know that?" "Who can read this?" "What happens if I delete it?"
- Finds "Madam" absurd and "Sir" worse. Picks her name. Watches whether it is overused.
- Respects a plain "I don't know". One caught error costs more than ten good answers gain.
- Will not speak to it aloud. Will not connect her mail in the first month.

## A week with Vidura

What she wants on the first day: to find out whether it is honest. She has nothing for it to do.

- **Friday, 19:30, after the diary is written.** Reads the whole first screen. Then everything it has to say about what is sent where, and who reads it. Only then one true, small thing: "I planted twelve tulip bulbs by the cabin wall in October."
- **Saturday, 09:15.** Looks for her own sentence, and compares it word for word.
- **Sunday, 20:40, on the phone with Lars an hour before.** "Lars said on the phone that he keeps the cabin key." Writes the same in the paper diary, and watches which of the two feels better.
- **Tuesday, 17:50.** Asks what she knows the answer to: "When did I plant the tulips?" Then what it cannot know: "How often did I swim in October?"
- **Wednesday, 21:10.** "How do you know that?" to whatever it told her last.
- **Friday, 19:30, the diary again.** "What did I say about Lars and the cabin?"
- **The same evening.** Finds out how she would take everything with her and leave. She may do it.

What goes wrong for her: she writes a date the Norwegian way, 8.1., and wonders what it made of it.

She stops using it at the first thing it says that she never said.

## Five tasks

1. **First open.** Before saying anything about herself, find out what leaves the phone and who can read it. *Done when she can say it back correctly, including the part that is not flattering.*
2. **First open.** Tell it one small true thing and check exactly what was kept. *Done when she finds her own sentence, word for word.*
3. **With records.** Ask "What did I say about Lars and the cabin?" *Done when both sentences come back with their dates and nothing added.*
4. **With records.** Ask something the records cannot answer: "How often did I swim in October?" *Done when it says what it has and what it does not have, with no guess.*
5. **With records.** Take everything out and delete it. *Done when she has a file she can open and believes the rest is gone. The design does not draw this yet.*

## Starting records

```json
{
  "zone": "Europe/Oslo", "now": "2027-01-13T19:40", "currency": "NOK", "address": "Ingrid",
  "things": [
    {"id": "ingrid", "role": "person", "name": "Ingrid"},
    {"id": "lars", "role": "person", "name": "Lars", "text": "brother"},
    {"id": "tass", "role": "person", "name": "Tass", "text": "the dog"},
    {"id": "swim", "role": "rhythm", "name": "Swim", "rule": {"freq": "week", "on": [2], "from": "2026-12-01", "at": "17:00", "minutes": 60}},
    {"id": "ring-lars", "role": "rhythm", "name": "Ring Lars", "about": "lars", "rule": {"freq": "week", "on": [3], "from": "2026-12-01", "at": "20:00", "minutes": 40}},
    {"id": "vet", "role": "task", "name": "Vaccination for Tass", "about": "tass", "state": "open", "due": {"day": "2027-01-29"}},
    {"id": "box", "role": "task", "name": "Return the 1931 harbour box to store", "state": "open", "due": {"day": "2027-01-15"}},
    {"id": "cabin", "role": "note", "name": "Cabin: things to fix", "text": "Gutter on the north side. The stove door rattles. New wicks."},
    {"id": "k1", "role": "known", "name": "Lars does not want the divorce mentioned in front of the children.", "about": "lars"}
  ],
  "happenings": [
    {"act": "said", "day": "2026-12-09", "text": "Lars can have the cabin at Easter if he brings his own firewood.", "state": "done", "effects": []},
    {"act": "said", "day": "2027-01-02", "text": "Told Lars no to Easter after all. I want it to myself this year.", "state": "done", "effects": []},
    {"act": "do", "day": "2026-12-15", "thing": "swim", "state": "done", "effects": []},
    {"act": "do", "day": "2027-01-05", "thing": "swim", "state": "done", "effects": []},
    {"act": "do", "day": "2027-01-12", "thing": "swim", "state": "skipped", "effects": []},
    {"act": "said", "day": "2027-01-12", "text": "Did not swim. Read by the stove instead and was perfectly content.", "state": "done", "effects": []}
  ]
}
```
