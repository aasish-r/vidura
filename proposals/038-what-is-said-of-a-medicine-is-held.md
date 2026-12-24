# 038 What is said of a medicine is held against the records, as for everything else

**When: now, with `trial/step9-ready` or right after it. Size: half a day with its tests. For whoever holds the medicines, read by C4.**

**What is missing.** Before anything is written, `keepsTo` in `deeds.ts` asks whether the records will hold what the answer says. If not, nothing is written and that is said. **It lets every medicine through:** "a medicine has its own answers". `who-meant.ts` settles which medicine is meant *before* the act. Nothing looks at what came of it. So each wrong tablet is found by a reader and mended as a sentence: #73, #84, seven rows in #86, then four more.

**Proof.** On `trial/step9-ready` 266d38ec and on the version online (b28c0db2):

| On record, said | Answer | What rings |
| --- | --- | --- |
| Metformin 8 and 20. "Move Metformin to 8 pm today", then a tap on 08:00 (no model) | "is now today at 20:00" | **two at 20:00** (#86, 8) |
| the same. "The evening one to 10 pm and the morning one to 8 pm" | "is now 22:00. Is now 20:00." | as before (#86, 9) |
| Metformin, stopped. "Move Metformin to 8 am tomorrow" | "is now Thu 24 at 08:00" | **nothing** (new) |
| Metformin, stopped. "Metformin at 8 am instead of 8 pm" | "It is Metformin, 08:00, and I have changed it" | **nothing** (new) |
| Metformin and Thyronorm. Metformin was just moved. "No, 10 pm", and the reader writes the other name | "It is Thyronorm, 22:00" | **Metformin is renamed: Thyronorm twice, Metformin never** (new) |

All but the first need a reader's answer. I wrote those myself; no model was called.

**The smallest change.** `keepsTo` asks the same of a medicine, on the draft and before anything is written:
1. An hour that is said for good stands in a rule that has not ended. An hour said for a day is that day's.
2. No medicine has two open doses at one minute that it did not have before.
3. A correction never gives a medicine the name of another one on record.
4. Of one medicine all that was said is done, or nothing.

I tried it, some 15 lines in `deeds.ts` and half a line in `turn.ts` (a refused move of a medicine must not ask "which day?"), and threw it away.

| 1,400 made-up lives, up to three sentences each, two seeds | Two at one minute | An hour is said that does not ring |
| --- | --- | --- |
| as it is (seeds 7 and 23) | 11 and 12 | 99 and 99 |
| with the check | **0 and 0** | **0 and 0** |

`build/issue-86` 13fc09a5 has the same two numbers as today for seed 7: it mends other rows, and the change applies to it. The sentences are made to provoke this, and the share says nothing about people. Of 3,871 sentences compared one by one with today, the answer differed for some, and I found none among them that had been right. All 1,490 tests of the engine and the assistant stay green, and the types hold. It costs about 2 KB of an opening: 1,419 of 1,480.

**What it does not do**
- It refuses, and does not understand better. "Your words are kept. I could not change that." is poor for a tablet. `ringsOn` in `silent.ts` has the better line: "I changed nothing. Metformin rings at 08:00, 20:00 as before." Mending row 9 so that it is understood is still worth it.
- Not rows 10 and 11: there nothing is changed, and what is said about it is wrong. Not a wrong medicine that is moved correctly: that stays with `who-meant.ts`.
- Two records of one medicine at one hour that are there already are left alone.

**To bring along.** The five rows as tests, the made-up lives as a test by dice, a planted fault for each of the four points, and the sentence "a medicine has its own answers" goes.

**Touches:** `deeds.ts`, `turn.ts`, a test, `breaks.mjs`. No record changes its shape.
