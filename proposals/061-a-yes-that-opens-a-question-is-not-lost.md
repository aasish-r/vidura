# 061 A Yes that opens another question is not lost

**When: now. Size: an hour with its tests.** For whoever holds `turns.ts` in the engine. It is so on `build/issue-108` db58ad33 and online (b28c0db2). It has nothing to do with whose words are whose.

**What is wrong.** A sentence can leave two questions open. When the answer to the first one opens a question of its own, the engine keeps that only if it is about the hour. Any other is written down as a plain line, **without its buttons**, and the next question takes its place. What the person said Yes to is not filed, and they are not told.

**Proof.** Alendronate is on record, every day at 07:00. The real engine, a model that reads everything rightly:

> "Take Alendronate every Sunday at 9 am and Metformin every day at 8"
>
> "Alendronate, every Sunday, at 09:00. Is that right?" **Yes**
>
> "Alendronate rings at 07:00 already. Shall it ring at 09:00 instead, or as well?" *(no buttons)* "At what time, for Metformin?" **08:00**
>
> "Metformin, every day at 08:00."

Alendronate rings every day at 07:00, as before. The person has said that it is once a week, and has tapped Yes.

**What it costs to leave it.** A daily tablet stays daily after a Yes to "every Sunday": a dose too many, six days a week. It needs a medicine that is on record already, a change of its days, and one more thing left open in the same breath. That is somebody who comes from the doctor.

**The smallest change,** one line, tried and thrown away. In `turns.ts`, where the answer is written:

> `if (a.state === 'asking' && a.question?.pending?.need === 'time')`

becomes

> `if (a.state === 'asking' && (a.question?.pending?.need === 'time' || (a.question && !a.change)))`

and what waited goes behind the questions that the answer brought itself. In words: **a question behind which nothing is filed yet keeps its place.** The line without buttons was made for an answer that *has* filed and only adds "Only today". That stays.

My first version kept every question with a button. `open-hour.test.ts` noticed: after "18:00" for one tablet, the line that says so was gone.

**With it,** the example asks three questions, and Alendronate rings on Sundays at 09:00. In the 20 cases of 060 where both are on record and one is for every day but Sunday, the first Yes was lost in all 20 without it, and in none with it. With 059, 060 and 061 in, on db58ad33, all 418 tests of `assistant` and all 1,307 of `engine` are green, and none had noticed the fault.

**An order:** not before 059. As long as Vidura asks the wrong thing ("Vitamin B12, every Sunday"), a Yes that is lost does less harm than one that is kept.

**To bring along:** the example as a test, with a check that no question is ever shown as a line without its buttons, and a planted fault.

**Not tried:** the page itself (only what the engine gives it), two devices, a question that waits overnight.

**The four questions:** nothing new is read, kept or sent.
