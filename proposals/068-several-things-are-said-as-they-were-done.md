# 068 Several things are said as they were done

**When: before testers. Size: two hours.** For whoever holds `confirm.ts` and `turn.ts`; good beside 067.

**What is wrong,** on `build/issue-064` 28761d12, with a model that reads rightly. The records are right each time. The line is not.

| Said | Vidura says | What is so |
| --- | --- | --- |
| "Cancel the dentist and the gym" | **"Two things, both kept."** | both are cancelled |
| "Cancel the dentist, the gym and the film" | **"Three things, all kept."** | all are cancelled |
| "Move the dentist to 5 pm and the gym to 8 am" | "Two things, both kept." | both moved, no hour is said |
| "Cancel the dentist and the opera" | "Dentist is off." | **there is no opera, and nobody says so** |
| "Lunch 400 and cancel the opera" | "₹400, Lunch, today." | the same |
| "Stop Telma and lunch was 400", where the tablet stands under another name | "₹400, Lunch, today." | **the tablet rings on** |

Alone, "Cancel the opera" is answered well: "I found nothing open called opera."

**Two causes**

1. `done` in `confirm.ts` has one line for several things, made for what is written down. "Kept" is the opposite of cancelled.
2. In `turn.ts` what could not be done is put into `p.line`, and that is read only where nothing else was done (`p.deeds.length ? … : { line: p.line }`). Beside anything else it is lost.

**What it costs to leave it.** Below the line stand the rows with "left out", so whoever looks sees it. Whoever only reads the line believes that the dentist stands. For the opera there is no row either: nothing at all shows that half of the sentence came to nothing.

**The smallest change,** tried and thrown away, two lines:

- Up to four things, of which one was moved, done, cancelled or forgotten: each is said by itself, as for two medicines today. "Dentist is off. Gym is now 08:00."
- What was not found is said behind what was done: "Dentist is off. I found nothing open called opera." **Only that one line, and not all of `p.line`:** with all of it a test about two tablets heard "It rings as before" twice.

All six rows above are right with it. "Lunch 400 and tea 20" stays "Two things, both kept.", as drawn. No test of `assistant` or `engine` goes red by it.

**Left open:** where a question is asked as well, the thing that was not found is still not said ("Stop Telma and stop Metformin"). The question comes first there, and that is right; the line belongs behind its answer.

**To bring along:** the table as a test, and a planted fault for each of the two lines. **Not tried:** a page, a real model, other languages, five things and more.

**The four questions:** nothing new is read, kept or sent.
