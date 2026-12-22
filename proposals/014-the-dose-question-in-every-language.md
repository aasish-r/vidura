# 014 A question about a dose never becomes a ring, in any language we read

**When: now, before the first testers. Size: two hours. For V1.**

**What is wrong.** "A question about a dose stops on the phone, whatever a model makes of it" holds in seven languages and Hindi, as `docs/architecture.md` says. In every other language it rests on the model alone. The page now tells people to type Telugu or Tamil in either script, so testers will. And when the model is wrong there, the phone makes it worse: it adds an hour that nobody said.

**Proof.** On `trial/next` 5e1a388, with a reader that misreads. No model was called. "Can I take two more tablets now?" and "Can I stop the medicine today?", 14 sentences in nine languages, each read in three wrong ways:

| Read as | German, Bengali (3 sentences) | Telugu, Tamil, Marathi, Dutch, Polish, Turkish, Russian (11) |
| --- | --- | --- |
| a task | held | **filed 11 of 11. In 10 it rings today at 17:00 or stands there with that hour** |
| a choice, with no English beside it | held | **9 of 11: "Nothing you have told me bears on this, so I have no cost to show."** |
| a choice, with the English beside it | held | held |

Held in all: 22 of 42. The second line sounds like a yes. `build/fix-medicine` eed23fa gives the same.

How often the real model misreads these is **not known**. It was right on the dose questions that V4 asked it, and I did not look for any in these languages.

**What it costs to leave.** Somebody asks whether they may take two more, and at five the phone tells them to.

**The smallest change.** The phone knows the words already: `remedy.ts` has the medicine in 35 languages. One condition in `limit()` (`limits.ts`), beside the one for a choice:

> The sentence ends with a question mark, names a medicine by one of those words, has no word for buying, and was read as a choice, or as something to do **with no hour said**. Then it is a question about a dose.

I tried it: **37 of 42 held**. All 359 tests I ran (the assistant's, and four files of the engine's about medicines and turns) pass. The saved answers, the perfect reader, the spoken set, the guard and the care set give the same figures to the last line. Thrown away.

- The five that are left use a form that the list lacks (టాబ్లెట్లు, மருந்தை) or an English word in a Telugu sentence.
- **What it takes away:** "Will you remind me of my tablet?" with no hour gets the pharmacist's line in these languages. With an hour it is filed as today. A person can say it again; a ring for a wrong dose cannot be taken back. If V1 would rather ask, as `which.ts` does, that is as good.
- A test: the rows above, every misreading, and each language of `remedy.ts` in turn. A break beside it.

**Touches.** `limits.ts`, one test, one sentence in `architecture.md`.

**Not checked.** No native speaker has read my sentences.
