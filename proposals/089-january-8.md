# 089 "Dinner January 8 at 7 pm" is put on today

**When: right after the version, before the first invite. Size: one expression in one gate, one test; the patch is there.** For I1, who has the plain sentences (#157), or whoever is free.

**What is wrong.** Without a model, a date with the month first is not read when an hour stands behind it. That is how a date is said in the United States, and #138 asks for "month before day".

**Proof:** [`089/tap.mts`](089/tap.mts), on the version's commit 4da250d1, from an empty app in New York, on Monday 28 December at 9 am. The version online (883b9ade) does the same.

| Said | Answer | After a tap on "Make it a task" |
| --- | --- | --- |
| "Dinner January 8 at 7 pm" | "I did not understand it" | **today at 19:00**, called "Dinner January 8" |
| "Appointment with Dr. Lee January 12 at 9:15 am" | the same | **today at 09:15**, called "Appointment with Dr. Lee January 12" |
| "Flight to Denver on January 8 at 6:40 am" | the same | the right day |
| "Flight to Denver on 8 January at 6:40 am" | read | |

The first two are the bad ones. The answer does say "today at 19:00", but the 12th stays empty, and whoever does not read closely misses the doctor.

**The cause.** The phone can read it already: `MONTH_FIRST` in `when-timed.ts`. That file is fetched only when `saysWhen` (`says-when.ts`) finds a word of time, and a month beside a figure is not among them. So the reader that knows the answer is never asked.

**The change,** tried: [`089/month.patch`](089/month.patch). The gate knows a month with a figure behind it. No second reader is made; I had one at first and threw it away.

**With it** all seven such sentences in my list of 38 are read at once and stand on their day, without a tap.

**Test:** [`089/month-first.test.ts`](089/month-first.test.ts) begins on an empty app and only speaks. Red on 4da250d1, green with the patch. One fault to plant: take the months out of the gate again.

**Checked and not checked:** see the end of [090](090-an-appointment-as-people-tell-it.md); both patches were tested together, and each one's own test alone.

**The four questions:** nothing new is read, kept or sent.
