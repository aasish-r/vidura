# 088 Without a model, 3 of 20 ways to say yes to work open the look ahead

**When: before the first invite. Size: two patterns and one function in front of a reader that exists, 23 test sentences, one planted fault; the patch is there.** For I1, beside #157, or V4.

**What is wrong.** "It shows how your plan changes" is Vidura's line, and #143 says: "The same without a model, as far as the plan is known." The phone alone knows a few first words: "take on", "accept", "agree to", "write", "build". Whoever says "I said yes to the Meridian website, 14 hours, due the 20th" reads: "I wrote that down under Notes. I did not understand it, so I have done nothing else."

**Proof:** [`088/yes.mts`](088/yes.mts), on `main` 50cad435: 20 wordings, each with "14 hours, due the 20th" and with "due the 20th" alone, and one sentence that must not open it.

| | Today | #157's branch | With the patch |
| --- | --- | --- | --- |
| Hours and last day said, of 20 | 3 | 3 | 14 |
| Last day alone, of 20 | 3 | 3, and one is a task | 9 |

New with it: "I am taking on", "I said yes to", "I want to say yes to", "I agreed to do", "I just took on", "What if I take", "New project:". Where the hours are said too: "Asha wants me to do", "I got", "Can I fit in", "Do I have time for", "I promised to do".

**The cause.** `readAlone` in `work-said.ts` is a good closed form: it understands the whole sentence or none of it. Only its list of first words is short.

**The change,** tried: [`088/yes.patch`](088/yes.patch). `asTaken` turns such a beginning into "Take on", and everything after it is read by the same closed form as today. It says what may pass, as the handbook asks. Words that are also said of an invoice or a film count only where two hours or more are said.

**What it must not open:** [`088/traps.mts`](088/traps.mts), 24 sentences, none opens: "I got the invoice, due the 20th", "I agreed to the terms by the 20th", "I did not say yes to the website, 14 hours, due the 20th", "Asha asked me to take Telma, 14 hours, by the 20th", "Do I have time for a film by 9?". My first form opened four of the 24; they are why the words after it are looked at. **I wrote these sentences and the rule, so they are no measurement.** A reader who has not seen the rule should write 40 of each kind.

**What a mistake costs.** Little: the look ahead saves nothing before a tap.

**Checked:** with 087 and 088 together on 50cad435: types, lint, and the tests of `core`, `assistant` and `engine`, 2,742 green, none red, one skipped. `same-sentences` on 3,433: none differs, and hardly one of them is such a sentence. The patch fits `build/files-kept` too, and meets `build/by-thursday` in one line. Two faults planted by hand, one in each patch, are noticed. Not run: the lists of planted faults, pages, Android, a model.

**It needs a decision:** the file of this reader grows from under 9.0 to 9.6 KB, 0.6 over its own limit. The first opening is not touched by it.

**Left out on purpose.** "Meridian website, 14 hours, due the 20th", with no verb: there is no closed form for it. "I promised Asha the Meridian website": her name would end in the name of the work. Other languages: somebody who speaks them has to write them. "I need to" and "I have to" belong to #157.

**The four questions:** nothing new is read, kept or sent.
