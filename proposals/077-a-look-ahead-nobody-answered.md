# 077 A look ahead that nobody answered is nowhere

**When: before the next version goes online. Size: two hours; one patch is there.** For V4, after the second step.

**What is wrong.** "Write the report, 3 hours, by Friday" opens the look ahead, and nothing is saved until "Keep this plan". The page says so. But whoever says it while walking and puts the phone away has nothing: not on the list, not in the bell, and nothing rings on Friday. The bell even says "Nothing needs you today." Online the same sentence is filed at once. It is the third time that something which comes first holds back what was said (075, 076).

It is not only the big yes ("Take on the Meridian website"), for which the owner ordered it. By [decision 196](https://github.com/aasish-r/vidura/blob/main/docs/decisions/196-the-plan-before-and-after-a-new-yes.md) every task of two hours or more with a last day goes this way.

**Proof:** [`077/unanswered.mts`](077/unanswered.mts), with readings that I gave by hand in place of a model. Said on Monday, and then nobody touches the app.

| Said | Online, 883b9ade | `main` 6937b8d0 |
| --- | --- | --- |
| "Write the report, 3 hours, by Friday" | in the bell, rings on Friday at 10 | bell empty, no ring |
| "I have to finish the tax return by Thursday, it takes 4 hours" | the same, on Thursday | bell empty, no ring |
| "Prepare the slides for Divya, 2 hours, due tomorrow" | the same, on Tuesday | bell empty, no ring |
| "Take on the Meridian website, 14 hours, due the 8th" | filed, rings on the 8th | bell empty, no ring |
| "Write the report, 3 hours, by Friday, **and buy milk**" | both filed | both filed: the milk saves the report |

**The smallest change,** tried: [`077/open-look.patch`](077/open-look.patch), on e96ce8e8. An open look stands in the bell, "Meridian website · not in your plan yet, by Fri 8 Jan", and a tap opens its page. On its last day it rings once, as the task would. It goes when the plan is kept, with "Not now", or a day after its last day, and comes back with Undo. Asked twice, it stands there once. The bell is what the philosophy has for this: "only things that need an answer". No new record, page or field.

Checked on e96ce8e8: types, lint, the sizes, and the 1,801 tests of `engine`, none red, 19 skipped. It fits on `main` 6937b8d0 too, and the table comes out the same there. **Not tried:** a page in a browser, a phone, two devices.

**Left to whoever builds it:** a test and a planted fault, the words in the other languages, and "Should I ...?". With the patch a question that was left open rings too. I would let it stand in the bell and not ring.

**One question for the LEAD, not needed for the patch.** Should a plain task open the look at all? "Write the report, 3 hours, by Friday" is no yes to somebody. "Act, say what was done, offer Undo" would file it at once with its three hours, and offer the look as a button. My recommendation is yes, and to keep the look first for what is taken on.

**What it costs to leave it.** A tax return that Vidura heard, understood and answered, and never mentions again.

**The four questions:** nothing new is read, kept or sent. On a locked screen stands "One thing needs an answer", as for other questions.
