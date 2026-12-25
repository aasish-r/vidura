# 067 What is told of a medicine that rings is answered with how it rings

**When: now, before the first testers. Size: half a day with its tests, after `issue-064`.** For whoever holds `turn.ts`. The other half of 064: there the allergy is told first and the medicine second, here it is the other way round.

**What is wrong.** Metformin rings at 20:00. "The doctor stopped my Metformin." Vidura says **"Noted."**, and at 20:00 it rings. Nobody was told that it would. The same for an allergy, for "I no longer take it", for another medicine in its place, and for somebody who has died.

**Proof.** The real engine, on `build/issue-064` 28761d12: three medicines, 28 ways to tell it, 84 sentences. Counted is where it rings on **and the answer does not name it**:

| Told | No model | Read as something to remember, or a note | Read as "drop" |
| --- | --- | --- | --- |
| An allergy (15) | 15 | 15 | 3 |
| A doctor stopped it (15) | 15 | 15 | 0 |
| The person stopped it (15) | 15 | 15 | 0 |
| Another one instead (9) | 9 | 9 | 0 |
| Amma's was stopped (12), Amma's allergy (6) | 18 | 18 | 3 |
| Amma has died (12) | 12 | 12 | 12 |
| **All 84** | **84** | **84** | **18** |

What a real model writes for these I do not know, and `evals/assistant` should ask it. Our instructions let it choose: "remember" is a lasting fact, "drop" is something planned that will not happen. Without a model there is no such luck.

**What it costs to leave it.** The person did the right thing and believes that it is settled. In the evening somebody takes a tablet that a doctor stopped, or a phone rings for a mother who died that morning. `voice.md` has the line for that day already: "Only your medicines will ring."

**The smallest change,** tried and thrown away, 17 lines with 068 in. `turn()` is the one place that every sentence passes, whoever read it. After the answer: does the sentence name a medicine that rings, does the answer not name it, was nothing changed on it, and is it no question? Then how it stands is said.

- **"Noted. Metformin rings at 20:00 as before."** No list of words decides this, so nothing has to be thought of beforehand. By reading only, it holds in every language in which the name is found.
- Where a word of ending stands in it (`ended`, there already), the question that we have: **"Metformin still rings. Only this once, or for good?"** Nothing stops without a tap. Each of its three buttons was pressed and does what it says.
- **After a death,** where that person's medicines ring: "Shall I end the reminder for Amma's Telma, Amma's Metformin?", End it or Leave it. This part does need words ("died", "passed away", "we lost").

**84 became 0** in each of the three columns.

**What it costs a person.** Of 23 everyday sentences, 21 of them about a medicine (played on `issue-121`), 6 get a short true line more when a model read them ("Metformin is expensive now"), and more without one. Buying, moving, taking and asking stay as they are. One wrong question in ten for the third part: "The plant Amma gave me died".

**Tests with it in:** 1,852 of 1,854 in `assistant` and `engine`. The two compare a refusal word for word, and now "Thyronorm rings at 20:00 as before" stands behind it. An opening is at 1,473 of 1,480 KB.

**For the lead:** `voice.md` wants no button after a death. I would make this one exception, because the other way is a ring. Or the line alone, "Amma's Telma still rings at 09:00."

**To bring along:** the table as a test; a planted fault that takes the line out of `turn()`; "Don't stop Metformin" gets no question. **Not tried:** a page, a phone, a real model, other languages, two devices.

**The four questions:** nothing new is read, kept or sent. The name of a medicine stands in an answer where the person has just written it. It judges nothing and advises nothing (rule 9).
