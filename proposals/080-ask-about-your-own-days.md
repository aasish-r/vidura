# 080 Vidura cannot say what is on Friday

**When: before the first invite; part 2 with the next version, because there Vidura says something that is not so. Size: a day; a patch for the core of it is there.** For whoever is free after the list before going online. It touches `look-up.ts`, `speak.ts` and one line in `reader.ts`.

**What is wrong.** Vidura keeps to one thing now: your plan, and how it changes. The plainest question about it has no good answer.

**1. Without a model it is a note.** Told: the dentist on Friday at 5 pm, a report by Friday, a call tomorrow, hours of work. Then 32 questions, [`080/asked.mts`](080/asked.mts), on `main` b66d6499: **28 end in "I wrote that down under Notes. I did not understand it".** Among them "What do I have today?", "What's on tomorrow?", "Show my week", "Am I free on Friday?", "When is the dentist?". Answered are only "What now?", "What should I do now?" and the two that begin with "Plan". This is everybody before the yes to AI, and everybody without a connection.

**2. When it is understood, the phone's own line leaves things out.** The reading given by hand, the model's wording late or refused, [`080/read.mts`](080/read.mts):

| Asked | Answer | True |
| --- | --- | --- |
| "What do I have on Friday?" | "Friday: 10:00, Work" | and the dentist at 17:00, and the report's last day |
| "Am I free on Friday?" | "16h. Free on Friday, outside sleep, work and what is planned." | no sleep is on record, so the night is counted as free |

The line picks one row, and since #148 hours of work are a row, the first of the day. Meetings from a calendar are listed whole (U2 mended that), but only when nothing else stands on the day, and after six the rest is left out without a word.

**Why nobody saw it.** In our tests and sets "What is Kiran allergic to?" stands 55 times and "What do I have on ..." three times, always with a calendar and a reading.

**The smallest change,** tried: [`080/own-days.patch`](080/own-days.patch).
- `reader.ts`: one pattern for "what do I have, what's on, am I free, show me" with a day or a week.
- `look-up.ts`: hours of work are left out, a last day is put in, and hours are called free only where a sleep is on record.
- `speak.ts`: the days that were asked about are listed, each thing with its hour.

With it "Friday: 17:00, Dentist; Write the report, last day." **18 of 32 are answered instead of 4.** All tests of `assistant` and `engine` on 798ff11a, with 079 in: 2,353 green, none red, one skipped. It fits on b66d6499.

**Left to whoever builds it.** The 14 that are still notes, "When is the dentist?" first. "Show my week" finds an older sentence. An empty day should say "Nothing is fixed", as the Day page does, and not "You have not told me that". The cap at twelve needs "and two more". The other languages. The 32 as a set, so that `same-sentences` sees them. I did not run `same-sentences`, the sizes or the planted faults.

**For V1, beside it:** the line about allergies does **not** leave with the cut. On `build/resting` c794c5f0 "What do I have on Friday?" still begins with "You told me: I am allergic to penicillin", and so does "Can I have Friday off?" ([`080/allergy.mts`](080/allergy.mts)). "Have" is taken for eating.

**What it costs to leave it.** Somebody tells Vidura their week, asks for it back, and is told that it was not understood. Nobody comes back after that.

**The four questions:** nothing new is read, kept or sent. Less is sent: these questions need no model to be understood.
