# 052 A day that a model left out is asked, and never becomes today

**When: before the first testers. Size: a day.** It continues #79, which mended this for the phone's own reading only. The version that is online does it too.

**What is wrong.** #79 set the rule: an hour without a day means today only when no other word of when is left in the sentence. The check looks at what the phone read. When a **model** read the sentence and left the day empty, nobody looks, and the reminder is filed for today. The relay's own form tells the model to leave the day empty where none of its short forms fits (`relay.ts`: "Otherwise empty"), and "on her birthday" fits none.

**Proof.** The real engine, 23 December 15:26, a stand-in for the model that gives the thing and 17:00 and no day:

| "Remind me to call Asha ... at 5 pm" | Phone alone | With the model |
| --- | --- | --- |
| on Diwali, in a few days | asks which day | **today** |
| on her birthday, after the exam | kept as a note, and says so | **today** |
| in ten weeks | 3 March | **today** |
| on the 5th | 5 January | **today** |
| the day after tomorrow | Friday, right | **tomorrow** |

So the better reader has the weaker net. Of 2,500 made-up sentences with an empty day, 1,581 ended on a wrong day, nearly always without a word.

**How often a model does this: not seen yet.** In the recorded answers 47 tasks and appointments have an hour, and all 47 have a day too. This is a net for the day it happens, and the next model is another one (goal 6).

**Why.** Three functions put back a day that was left out: `dated` in `told.ts`, `dayOfIt` in `when-said.ts`, `timed` in `when-timed.ts`. Each knows other words, only the last can ask, and it is not called after a model. `dated` finds "tomorrow" inside "the day after tomorrow".

**The smallest change,** tried and thrown away, ten lines in `turn.ts`: where a model gives one thing with an hour and no day, the phone reads the day itself with `timed`. Finds that nothing, but a word of when is left, or `left-behind.ts` names a piece that stands in no field, "Which day?" is asked. That file does this already for what repeats. And "tomorrow" in `told.ts` not after "day after".

| | Before | With it |
| --- | --- | --- |
| 2,500 sentences, day left empty: wrong | 1,581 | 252 |
| 1,500 sentences, day read rightly: a needless question | 0 | 0 |
| the 45 recorded sentences with an hour | | not one line differs |
| tests | | 418 of `assistant` and 128 of `engine` green |

**What is left of the 252.** "After the exam" in the middle of a sentence, because `left-behind.ts` looks only in front of the first time and behind it; "a week from Wednesday"; "Sunday week"; the rows of 051; and "by 10 May", where my dice may expect the wrong thing.

**Better, if there is time:** one function that answers "which day do these words say: this one, none, or one I cannot read", and the three others gone. Then a new way to say a day is one place.

**Not tried:** a real model, sentences with two things in them, other languages, the size of the opening.

**The four questions:** nothing new is read, kept or sent.
