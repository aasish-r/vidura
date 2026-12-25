# 064 My own medicine, and what I must not have

**When: now, before the first testers. Size: half a day with its tests, after the room (066).** For whoever holds `turn.ts` and `must-not.ts`.

**What is wrong.** "I am allergic to penicillin." Later: "Take Penicillin every day at 8 pm." Vidura files it, says "every day at 20:00", rings each evening, and does not mention what it was told. Said about Amma, the same two sentences bring "You told me: “Amma: Allergic to penicillin”". Two causes:

1. **Oneself is left out.** In `ofOne` (`must-not.ts`) something to do that names nobody returns at once. Decision 149 speaks of "something to do for somebody" and does not say why one's own medicine is different.
2. **The warning hangs on one road.** It is added at the end of `done` in `turn.ts`. A thing that is filed after a question comes through `settle`, and there it is not. "Give Amma penicillin every day at 8 pm" asks "Is Penicillin a medicine?", and after Yes nothing is said.

**Proof.** The real engine, a stand-in that reads rightly, and once with no model. Twelve ways to tell it, six medicines, then the medicine is filed and every question is answered with its first button. Filed without a word of what was told:

| | One's own (60) | Amma's (12) |
| --- | --- | --- |
| `step9` 1bb7e48d, with a model and without | **60** | 0 |
| with the change, with a model | 12 | 0 |
| with the change, without one | 24 | 0 |

The 12 are "I am not allowed ..." and "My doctor told me not to take ...", which `warns` does not know. The other 12 are 065. The version online has no `must-not.ts` at all.

**What it costs to leave it.** The one case in which a reminder can do harm by working. The person told Vidura, and has reason to think that it would say so.

**The smallest change,** tried on `build/issue-116b` e79dc404 and thrown away, some 15 lines:

- The warning is made in `commit`, through which every road files, and handed on as a field of the answer, because `silent` words the line anew. The two places in `done` go. A new road has it by itself.
- It is looked up **before** `h.commit`.
- For a deed with `dose`: as today, for whoever is named, one by one. If that finds nothing and nobody is named, then for oneself, and only a line that names this very medicine. Looking only at doses keeps "Buy milk" from searching every record.

It says word for word what was told. It judges nothing, and files the medicine all the same (rule 9). **No needless warning in 25:** eleven medicines at two hours each and three everyday sentences, with penicillin and nuts on record for oneself and ibuprofen for Kiran.

**Tests with it in:** `engine` 1,377 of 1,378. The one wants the warning after "Nothing has been ordered", and it comes before. `assistant` 417 of 418: a test with a time limit, red with four suites at once, green alone (played alone with an earlier form of the change).

**The other way round is open too, and not tried:** aspirin rings at 20:00, and then "I am allergic to aspirin" is told. "I will remember that", and it rings on; so in 8 of 8. `ringsOn` in `lines.ts` has the shape for it: "Aspirin rings at 20:00, as before." Whether to stop is the person's to say.

**To bring along:** the table as a test, a planted fault that takes `commit`'s line out, one that takes oneself out, and an independent reader beside `step9`.

**Not tried:** a page, a phone, a real model, other languages, brand names ("Crocin" for paracetamol: Vidura does not know that they are one, and should not guess), something to buy or eat for oneself.

**The four questions:** nothing new is read, kept or sent. A person's own words are shown to that person, also in a line that somebody beside them could read, as today with Amma's.
