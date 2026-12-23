# 021 A last day that was said is kept

**When: now, with `build/hours` or right behind it. Size: an hour. For V1.**

**Looked at again on 23 December, 02:20, `trial/next` f4b7ece9: still true, and `hours` has joined without it.** "Tuition every Tuesday at 5 pm until 31 March", read rightly, is filed without an end: 54 Tuesdays up to the end of 2027 instead of 15. "EMI of 12,000 every month until March 2028" is the same, now tried with an invented reading and no longer only read. Eye drops "till the 24th" are better: Vidura now asks, because it did not understand "till". Point 1 below, tried once more on `trial/next` with `done-today` and `true-ring`: no test of the core, the assistant or the engine goes red by it. And no row leads to a page where such a class could be stopped by hand (027).

**What is wrong.** "Antibiotic for 7 days" is filed as every day, for good. The reader gets the last day right and puts it in `until`. Then `rule()` in `deeds.ts`, which makes the repeating record, does not look at it. `build/hours` mended this for what it knows to be a medicine. Everything else that repeats still loses its end: exercises, eye drops, a course of lessons, an instalment.

**Proof.** The saved answers of the real reader, put through the whole engine (`build/hours` c301cfa). In our 770 sentences there are five where something repeats and has a last day. One of them (t16) is asked about and files nothing. The other four:

| Said | Read, rightly | Filed today | With the change |
| --- | --- | --- | --- |
| q46 "exercises 3x a day till the 20th" | until 20 January | every day, no end | until 20 January |
| q46 "remind me to ice it after" | the same | every day, no end | the same |
| j41 eye drops at 8 and 8, "vet says till the 24th" | until 24 September | twice a day, no end | until 24 September |
| k54 drops "for 2 weeks starting saturday" | until 31 December | every day, no end | until 31 December |
| k79, Greek: an antibiotic, 8 and 8, for 7 days | the 6th and 7th day | twice a day, no end | those days |

(q46 holds two things.) No line says that the end was dropped. On the first days it even says "in your day every day".

By reading and with an invented answer: "EMI of 12,000 every month until March 2028" loses its end in the same way. It would then stand ahead of "now" as money that has to go, after the loan is paid.

**Why no set noticed.** `run.mjs` counts what was *read*. All of these are right there. Nothing looks at what became of it.

**What it costs to leave.** Somebody is told every day to take or to do what a doctor said should end. And once it is on record, the record cannot tell "no end" from "an end that we lost". Only the sentence it came from still can.

**The smallest change.** I tried it on `build/hours` and threw it away.

1. `deeds.ts`: `rule()` puts `until` on whatever it makes, when that day is not before the first one. One line. The field is in the record already, so an older app reads it.
2. `confirm.ts` (`hasDays`) and `first.ts`: the answer says the last day, also when it is no medicine: "Tuition, every week, from Tue 29, until Wed 31 Mar, at 17:00."

With the first line alone, and with all of it together with 022: 1,089 tests of the engine, the core and the assistant green, and the types. With both: 484 of 500 saved answers as before, 0 missed on a limit, 184 of 184 medicines.

**A test:** the four sentences, from the saved answer to the record. Better still, and small: every saved answer with `until` and `repeat` ends in a rule with `until`, or in a question. **A break:** the line goes.

**Beside it, for V1:** k79 is not taken for a medicine at all, although it says antibiotic in Greek. It is filed as something ordinary, so it neither rings twice nor hides its name.

**Not checked.** Browsers, and the breaks. When a sentence files two things, the answer is only "Two things, both kept", so neither end is said.
