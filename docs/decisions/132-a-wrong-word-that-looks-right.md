# 132 · A wrong word that looks right

E1, 22 December 2026. The set is `evals/heard/`, the figures are from its run without a model.

**The danger.** "Sixty" heard as "sixteen", Kiran as Karan, Sunday as Monday, five o'clock as nine. The sentence is whole, the model reads it well, and the record is wrong. Vidura cannot know. The person can, if they see it.

**Choice.** No question back and no "did you mean". What was heard stands in the bar and is sent by the person's own hand, never by a pause. After it, three things are on the page:
1. the sentence as it was heard, at the top, as now;
2. **every figure, day, hour and name that was filed, once more in Vidura's own words or in the row under them**, days with their date;
3. Undo, and "no, sixty" as the next sentence.

**Where it holds today**, with a reader that makes no mistake: the page says the wrong word again in 78 of 92. Hours 17 of 17, names 9 of 9, sums 32 of 36, days 12 of 15, other words 8 of 15.

**Where it does not, and whose it is**

| What happens | Whose | Proposal |
| --- | --- | --- |
| **"तीन सौ", three hundred, is filed as ₹100.** So are 350, 600, 700 and 800 in Hindi letters: the word for the hundred is known, the one before it is not | V4, `amounts.ts` | A word before "sau" that is not known makes the sum unknown, and then it is asked. That holds in every language. Then the missing words |
| "Insulin fifteen units" is answered "Noted. Insulin, today." The fifteen is not said again | V4, `confirm.ts` | A measure that was said is always said back. With a dose it matters most |
| "Electricity bill 1814" becomes a task, and the sum is on no line | V4 | The sum goes into the row |
| "Paid sixteen for tea" is asked "How much was it?" | V4, `amounts.ts` | Safe, and tiresome. Numbers from thirteen to nineteen in words are missing |
| **"शाम की दवाई 8 बजे याद दिलाना" rings once, today.** In Latin letters it is every day's, as it should be. The same in Telugu letters: the words for medicine and tablet are known in Latin letters only | V1, `medicine.ts` | The words in every script that the set holds. This comes before everything else here |
| Sums in Telugu, Tamil, Spanish, Portuguese and French words are asked for | V4 | Safe. The first three by frequency, once testers show that phones write words and not digits |
| "किरण" or "కిరణ్" makes a second person beside Kiran | V4 and the engine | Compare names as search does since this branch, by how they sound, and ask when two fit |
| "रिव्यू" is not found as "Review", and Vidura asks whether to add it | nobody yet | Safe. Leave it |

**Found and mended here.** Search did not know that "కిరణ్" is "Kiran": only Hindi letters were folded. The scripts of India share one layout, so all of them are now: 53 of 69 pairs of names and things agree, before it was 8. Tamil writes one letter for t and d, and for p and b, and that is where most of the rest are.

**For later.** Android can hand over [other readings of a piece](https://developer.android.com/reference/android/speech/SpeechRecognizer) of what it heard (`RESULTS_ALTERNATIVES`), and how sure it is, though "optional and might not be provided". A dotted line under a figure it was not sure of could be tapped to see the other one. Only for our own microphone, and only if testers do miss wrong figures. The names of a person's own people may be given to the on-device recogniser as hints. The code for that is there and nobody passes them: one line in `say/speech.ts`, U1's.

**What would change our mind.** A tester who finds a wrong sum a week later. Then the figure in the line has to be made larger, before anything is asked.
