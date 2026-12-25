# 079 "Remind me every month", and nobody answers: it never rings

**When: before the next version goes online. Size: one word, a test and a planted fault.** For U3 or whoever has #149 and #151, as it belongs to row 5 of #149.

**What is wrong.** "Remind me to pay the rent every month on the 5th" is asked "This does not ring yet. When shall I remind you?" Whoever puts the phone away then is reminded of nothing, not on the 5th and not later. **Online it rings:** "One thing needs an answer". On `main` it does not. The promise that is broken stands in `architecture.md`: "An open hour is never silent."

**Proof:** [`079/unanswered.mts`](079/unanswered.mts), without a model, nobody answers.

| Said | Online, 883b9ade | `main` b66d6499 |
| --- | --- | --- |
| "Remind me to pay the rent **every month** on the 5th" | rings | **never** |
| "Remind me to water the plants **every Sunday**" | rings on Sunday | **never** |
| "Remind me to call Amma **every day**" | rings | **never** |
| "Remind me to send the invoice **every Friday**" | rings on Friday | **never** |
| "Remind me to pay the rent on the 5th", "to call Amma tomorrow" | rings | rings |
| "Take Telma 40 every day" | rings | rings |

**The cause.** `stillSilent` in `open-hour.ts` asks whether the thing is still there and has no hour yet. Since the join of #112 it looks only at a thing of the role `task` (or none). What repeats has the role `rhythm`, so the question counts as answered and is taken away. #149 lists one such sentence as a gap of its own ("on the first of every month"); it is every reminder that repeats.

**The change,** tried: [`079/rhythm.patch`](079/rhythm.patch). `rhythm` is a role that counts too. All rows ring again. All tests of `engine` on 798ff11a: 1,846 green, none red, one skipped. That they were green **before** it as well is the second finding: no test holds this.

**To bring along:** the four rows as a test, and the word taken out again as a planted fault.

**Not mended by it:** "Remind me to back up my laptop every week" is asked "Which day?" and never rings, online neither. The same rule should hold for that question.

**The four questions:** nothing new is read, kept or sent. The locked phone shows "One thing needs an answer", as online.
