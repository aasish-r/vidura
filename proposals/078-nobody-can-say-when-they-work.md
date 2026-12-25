# 078 Nobody can tell Vidura when they work

**When: before the first invite, better with the next version, because the owner is looking at #143 now. Size: about a day.** For V4.

**What is wrong.** The look ahead stands on the hours of work: "work stays in work hours, evenings and weekends are free" (rules b and c, decision 196). They are a record with `give: 'hold'`. **Only the example life has one** (`packages/core/src/meera.ts:36`). No line in `packages/*/src` or `apps/web/src` writes it for a person. The tests and the pictures bring their own, so all of them are right, and nobody who uses the app gets what they show.

**Proof.** `grep -rn "'hold'" packages/*/src apps/web/src` finds one place that writes it and some twenty that read it. And [`078/hours.mts`](078/hours.mts), without a model, on `main` 6937b8d0:

| Said on a Monday at 9 | With hours of work, as only the example has them | As every real person has it |
| --- | --- | --- |
| "Take on the Meridian website, 44 hours, due the 8th" | 8 hours a day, ready on Monday 4 | **12 hours a day, from 9 to 21 without a break, Monday to Wednesday, ready on Thursday 31.** "It fits, and nothing you have planned has to move." |
| "Can I take Friday off?" (V4's second step) | "You would have Friday 1 off work." | "I did not understand it" |

Seven ways to say it ("I work Monday to Friday, 10 to 6", "My work hours are 10 am to 6 pm", "Office every weekday from 10 am to 6 pm" ...) all end as a note without a model. What the real reader makes of them I do not know. Given by hand as an event that repeats, it is filed as something fixed of one hour, and then the look puts the work **around** it.

**The smallest change**
1. **The phone understands the sentence,** in a few plain forms: days, from, to, and "work", "office" or "kaam". It becomes the record that is there, a rhythm with `give: 'hold'`, and is said back with Undo: "Work, Monday to Friday, 10:00 to 18:00." Whatever a reader files as work that repeats on several days, with an end, takes the same road. The words that go to a model stay as they are (#138).
2. **The look says what it does not know,** and asks where it matters: "I do not know your hours of work, so I counted 9:00 to 21:00 on every day", with one small field, like the one for the length. "It fits" is only said beside that line.
3. **A test with a person who has just begun,** and not with the plan of the twenty cases. This is the part that would have found it.

**What was weighed.** *Taking nine to six on weekdays for everybody:* one line, but it is made up, and wrong for a nurse or a shopkeeper. *A question at the start:* breaks "nothing to set up" (goal 1). Asking on the first look costs one tap, at the moment when it changes the answer.

**What it costs to leave it.** The first look ahead of every invited person proposes twelve hours of work in a row, and calls it fitting. It is the page that is meant to win them.

**The four questions:** new on the device is one record of when somebody works. It goes into the vault, locked, like every other. The model is already told of such hours where they are on record (`turns.ts`, `hoursOf`), and that would then happen for real people for the first time: the privacy page has to say so, and whoever builds it checks that it does.
