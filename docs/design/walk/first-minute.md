# The first minute, walked with a long speech

2 January 2027, on `main` eea125e13. Four of our [personas](../../personas/README.md) (Sneha, Dani, Padma, Grace) opened an empty Vidura at 390 × 844 and said ten to twelve things in one breath; Sneha did so on a laptop too. The AI's answers were written by hand and came after 6.5 seconds. The microphone was a stand-in that ends after the first final result, as a browser does without `continuous`. No product code was changed.

## What was met, the worst first

1. **The microphone ends at the first pause, and then it is gone.** `packages/phone/src/web.ts` sets no `continuous`, and `Speech.kt` ends with the first result. With words in the bar, `say-bar.tsx` shows Send in the microphone's place, so nobody can go on talking.
2. **After twelve things the day says "Nothing is fixed today".** The rest of the week shows only what has an hour, and it ends on Sunday.
3. **"Plan my week" placed 1 of 8 tasks for Sneha and 0 of 5 for Dani.** What has no length is left out ([234](../../decisions/234-nobodys-time-is-guessed.md)), and lengths are asked one at a time. On a Saturday the week is two days long (`planDays`).
4. **A speech in two languages can come to nothing.** One `foreign` among the acts, and only the words are kept. How often the real AI would say so is not known.
5. **Twelve hours of work went into one block** on a Sunday from nine, on the day of a church visit and a lunch that were named in the same speech without an hour.
6. **The first answer is "I do not understand it without help",** with some 130 words about the AI.
7. **Where a browser cannot hear on the device, there is no microphone of ours.**
8. **The answer is a list,** under a block with everything that was said.

## A long speech in the code

- `said` takes 1,200 characters. The four speeches had 437 to 561. What is beyond is named as not read.
- One call, `act`. Its answer may have 2,400 tokens, thinking included, within 10 seconds. An answer that is cut off files nothing. The longest sentence in `evals/road` has 80 characters, so a long speech has never been tried.

## Not verified

No real microphone, phone or AI, and not Google's own pages on the way in.
