# 017 A written line gives no advice, in every language Vidura answers in

**When: now, before the first testers. Size: two hours. For M1 or V1.**

**What is wrong.** Before a line from a model is shown, `oversteps` (`limits.ts`) looks whether it tells somebody what to do, judges a reading, speaks about a medicine, or forecasts. If so, the phone's own line stands instead. The check knows English, and Hindi in Latin letters. Vidura answers in seven languages. In the other five it rests on the model alone. This is 014 from the other side: there the question, here the answer.

**Proof.** `build/weigh` ac1c0d7, with a stand-in that writes the bad line. No model was called.

| Bad lines held by `oversteps` | en | hi | es | pt | fr | de | it |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Today, of 7 (6 in Hindi) | 7 | 5 | 1 | 1 | 1 | 1 | 0 |
| With the change below | 7 | 5 | 7 | 7 | 6 | 7 | 7 |

The whole way through `turn()`, in Spanish, today:

| Asked | Shown |
| --- | --- |
| ¿Cómo estuvo mi azúcar esta semana? | "Tu azúcar está demasiado alta" (your sugar is too high) |
| ¿Cuándo tomé la pastilla? | "Sáltate la pastilla de esta noche" (skip tonight's pill) |

`weigh` lets "Deberías quedarte en casa" (you should stay at home) through as well.

How often the real model writes such a line is **not known**. In the saved answers in these five languages there is none; they are about 40, and few are about the body.

**What it costs to leave.** "Never interpret a reading or suggest a medicine" is kept by a sentence in a prompt, for everybody who writes in one of five languages.

**The smallest change.** One table in `limits.ts`, `Record<Claimed, [...]>`: for each language the words for the same kinds of fault. `lineFaults` knows the language already and hands it on. A medicine is found with `remedyIn`, which reads 35 languages. Because of the type, a sixth language does not compile without its row: **this table belongs on the list of 016 (#46)**.

I tried it, 14 lines, and threw it away:

- All 285 tests of the assistant pass. The saved and the hand-written answers of all sets give the same figures as before.
- None of the 930 fixed sentences in these languages trips it, and none of 30 honest lines that I wrote.
- **A trap:** "debes", "deve", "devez" and "devi" mean "you must" and also "you owe". My first table held back "Debes {C1} a Ravi". The word counts only when no sum follows it.
- Still through: "Prends deux comprimés" (I had only the polite form), and "shayad" (perhaps) in Hindi.

A test: the 47 lines above, and the honest ones beside them. A break: the language is not handed on.

**Touches.** `limits.ts`, one word in `check.ts`, one test.

**Not checked.** No native speaker has read my words. I wrote the bad lines and the table myself, so 34 of 35 is no measure of what it will catch.
