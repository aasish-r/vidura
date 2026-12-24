# 054 Of two things said in one breath, each has its own day

**When: before the first testers. Size: half a day with its tests. For whoever holds `resolve` in `turn.ts`.** It is so in the version that is online (b28c0db2) and on `build/issue-105` 11e39cf7. It continues 052 (#104), which is mended for sentences with **one** thing in them.

**What is wrong.** After a model has read a sentence, the phone looks for the day in the **whole** sentence, or, where there are two things to do, not at all.

**Proof.** The real engine, Wednesday 23 December 15:26, a stand-in for the model:

| Said | The model read | Vidura |
| --- | --- | --- |
| "Paid 900 for dinner on Monday, and remind me to call Asha at 5 pm" | both **rightly**, the call today | asks "Which day, for calling Asha?", **Monday 28** first |
| "Paid 300 for dinner on 20 December, and remind me to book the hall at 7 pm" | both rightly | asks: **20 December 2027**, or today |
| the first one | no day for the call | the call stands on **Monday 28**, nothing asked |
| "Paid 300 for lunch, and remind me to call Asha on her birthday at 5 pm" | no day, as the relay's form wants it | **today**, "Two things, both kept." |
| "Call Asha on her birthday at 5 pm and pay the rent on Monday at 6 pm" | no day for the first | **today**, the same line |

By the phone alone: "buy milk on January 9 at 5 pm, and call Asha on Monday at 8 pm" puts the milk on today, and "on January 9" stays in its name. Alone, the same half is right.

**What it costs to leave it.** A payment and a reminder in one breath is what Vidura is for. The first two rows need no slip of the model: our own rule spoils a right reading (#23). In the last two the line does not name a day, so nobody is told.

**How often a model leaves the day out: not seen yet.** Of 118 recorded answers with several things, 10 have an hour, and all 10 have a day, a rhythm or an end too.

**The smallest change,** tried and thrown away, some 15 lines in `turn.ts`: a function that gives the words belonging to one act, or nothing where that is not sure. It cuts at commas, full stops and "and", and gives each piece to the act whose name it shares most words with. `dayOfIt` and `dayLeftOut` get those words and not the whole sentence. And where the phone alone reads several things and a word of when is still in a name, it steps aside, as it does for what it does not know.

| | Before | With it |
| --- | --- | --- |
| 240 pairs, a day nobody can read, left empty: filed for today, unasked | 240 | 2 |
| 240 pairs, one or both days left empty: a wrong day, of 720 | 582 | 12 |
| 240 pairs, read rightly: spoiled | 0 | 0 |
| 104 payments with a reminder for today, read rightly: a needless question | 51 | 0 |
| 400 payments with a reminder, day left empty: a wrong day | 177 | 0 |
| the phone alone, 480 sentences: a wrong day | 9 | 0 |
| 118 recorded answers with several things | | one line differs, for the better |
| tests | | all 418 of `assistant`, and 1,167 of `engine` that say a sentence, green |

**What is left** is one more reader of days: `dated` in `told.ts` gives a day to every thing that shares **any** word with that part, "the" too. "Send **the** form on Monday and pay **the** rent tomorrow" puts the form on tomorrow. With the new function in its place that goes as well; read, not tried.

**So there are four now** that read a day a model left out: `dated`, `dayOfIt`, `timed`, `dayLeftOut`. I would not join them for this. But each should get its words from the one cut, and that cut can be `clauses` of proposal 018 (#60), once that is built.

**To bring along.** The table as a test, each row with a right reading and with none, and a planted fault that hands over the whole sentence.

**Not tried:** a real model; other languages (the trial cuts at "and", "aur", "phir", and elsewhere stays as it is today); three things; "Tomorrow call Asha at 5 pm and pay the rent at 6 pm", where the rent is today, before and after.

**The four questions:** nothing new is read, kept or sent.
