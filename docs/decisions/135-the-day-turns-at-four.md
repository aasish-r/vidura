# 135 What was done after midnight was done today, and an hour still to come is tonight

**Decision** (the lead's ruling on issue 54). A day begins at the waking recorded on it, or at four. One function says on which day something was done: `livedOn` in the core. Whatever names a day of the past asks it, and nothing takes the first ten letters of a moment any more. An hour after midnight that is still to come belongs to the night before it (`nightOf`): "tonight at 00:30", never "tomorrow". The night after it is "tomorrow night at 02:49".

**How.**

- **Records stay as they are.** A moment is kept with its calendar day and hour, because that is what a clock said. Only its name changes.
- **What is said is kept on the hour that is meant.** At 00:18 "dentist at 10:00" and "dentist today at 16:00" are both of the day that comes after the sleep, and "paid 200 at 00:10" is of eight minutes ago. "Tonight at one", said at noon, is not one in the afternoon. Before this, such a sentence was filed on an hour long over.
- **A tablet due at 00:30** and taken at 00:40 is that one, and not the one of the night before.
- **It stands on the page of today, last, and on no other** (`pageOf`). Whoever opens the day at eleven in the evening sees the call of half past midnight. It stays there when the day is over. A night's sleep keeps the day it ends on, and whoever is up before four finds that hour on the day that has begun.
- **What a sentence tells as past stays past**: "I had the dentist today at four".

**Tested** at 00:18, 03:59, 04:00 and 12:00, with a clock that the test sets, so that it never depends on when somebody runs it.

**Weighed.**

1. *One place, asked by all.* Chosen.
2. *Never say a later day than today.* Two lines of code, and wrong for whoever wakes at three: what was done before the waking was done yesterday.
3. *Write the lived day into each record.* A waking that is recorded later would make it wrong, and every old record would have to be changed.

**Not solved.** The drawing of the week is by the calendar: the call of 00:30 stands at the top of the next column.

**What would change our mind.** People who work nights, if four is the middle of their day even with their sleep recorded.
