# 084 "Remind me tonight" rings at ten in the morning, and "this evening" is no day

**When: before the first invite, better with the next version. Size: four lines, two tests, two planted faults; the patch is there.** For I1, who has `shapes.ts` with #157, or whoever is free.

**What is wrong.** Two things about the same few words.

**1. The one notice comes at the wrong end of the day.** "Remind me to call Mom tonight" is asked "When shall I remind you?", with 20:00, 21:00 and 22:00. Whoever does not answer gets the question once. Not at eight, but **at 10:00**, in the middle of work, and in the evening nothing. The next morning the call stands among the things without a day.

**2. "This evening" is not read.** "Tonight", "tomorrow evening" and "Friday evening" are. "This evening" and "this afternoon" are not, by the phone alone.

**Proof:** [`084/parts.mts`](084/parts.mts) and [`084/this.mts`](084/this.mts), on `main` 83e67c28, without a model, said on a Monday at 09:00.

| Said | Hours offered | The one notice, today | With the patch |
| --- | --- | --- | --- |
| "Remind me to call Mom **tonight**" | 20, 21, 22 | 10:00 | 20:00 |
| "... **tomorrow evening**" | 18, 19, 20 | 10:00 | 18:00 |
| "... on **Friday night**" | 20, 21, 22 | 10:00 | 20:00 |
| "Take Telma tomorrow evening", for comparison | | 18:00 | 18:00 |

| Said | Today | With the patch |
| --- | --- | --- |
| "Call Mom **this evening** at 7" | a note, nothing rings | rings at 19:00 |
| "Dinner with Kate this evening at 7" | a note | in the day at 19:00 |
| "Remind me to call Mom this evening" | a thing called "Call Mom this evening", **without a day**; tomorrow it is still called that | "Call Mom", today, 18, 19 or 20 |

`build/by-thursday` 350e7ea2 (#157) and `build/resting` do the same as `main`.

**The cause.** `architecture.md` says: "With only a part of the day it rings once at the first usual hour." `askTime` does that. For everything that is no medicine, `silent` in `turn.ts` then takes the hour away again (`withoutHour`), as if no part of the day had been said. And in `shapes.ts` the rule for "Friday evening" lists the weekdays and tomorrow, not "this".

**The change,** tried: [`084/tonight.patch`](084/tonight.patch). Where a part of the day was said, the question rings at the first hour it offers. "This evening" and "this afternoon" are today.

**Checked with it:** types; all tests of `assistant` and `engine`, together with 085 and 086: 2,549 tests green, none red, one skipped. `same-sentences` on 3,433: two rings move, both as meant ("... test the night recording" from 18:00 to 20:00, "rappelle-moi ... demain matin" from 10:00 to 07:00). The patch fits on `build/resting` and `build/by-thursday`. **All of it was green without the patch too: no test holds this.** Not run: lint as an error, sizes, planted faults, pages, a model.

**Left out on purpose.** "This morning": it is as often said of what has been. "This week" is #157's. "Remind me this afternoon", said at 17:55, offers 21:00, today and with the patch: "It is past that. Tonight?" would be better.

**One question for the LEAD:** 07:00 for "tomorrow morning" is the rule as written, and early for a question. Eight would be kinder. I left the rule alone.

**The four questions:** nothing new is read, kept or sent. The locked phone shows the same words as today, at another hour.
