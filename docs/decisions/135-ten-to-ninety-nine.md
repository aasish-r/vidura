# 135: Ten to ninety-nine in the languages of India

22 December 2026, E1, asked for by the lead.

**The choice.** The table of number words in `packages/assistant/src/numbers.ts` holds 10 to 99 for Hindi, Marathi, Bengali, Gujarati, Punjabi, Urdu, Odia, Nepali, Kannada, Malayalam, Telugu and Tamil. A program makes the list, `packages/assistant/tools/tens.mjs`, from two sources that do not know of each other. A word goes in only when both give it the same worth.

**Why.** Most of these languages have a word of its own for nearly every number up to 99. Without them a code said as "twenty-one, twenty-five, seventy" in Marathi or Bengali was not seen as a code, and "twenty-five thousand" was asked for though it had been said.

**The sources.** Unicode's rules for spelling numbers (the package `cldr-rbnf`, 49.0.0) and the lists of AI4Bharat (`indic_numtowords`, 1.1.0). Both are read as text by the program, nothing of them is run, and neither is a package of ours.

| | Both agree, of 90 |
| --- | --- |
| Telugu | 89 |
| Marathi | 81 |
| Tamil | 79 |
| Bengali, Nepali | 78 |
| Urdu | 77 |
| Kannada, Hindi | 74 |
| Gujarati | 73 |
| Punjabi | 59 |
| Odia | 55 |
| Malayalam | 47 |

Hindi keeps the whole list it had before, in `digits.ts`. Telugu and Tamil had most of theirs by hand. Assamese is in one source only, so nothing was added. What they do not agree on is nearly always the spelling and not the worth. It stays out and is asked for.

**Latin letters.** Nobody lists how people type these words, so there is no second source for it. They are compared by sound, with the short "a" left out: "panchvis" and "panchavees" are one. That holds only from five letters on, because of the shorter ones "stays", "star" and "aadhaar" would have been numbers. Against word lists of English, French and Spanish some thirty more were found and are left out by name. So a short number in Latin letters, "bavis", is missed in Marathi.

**What was dangerous.** Half a sum that looks like a whole one. When "এক হাজার" could be read, "এক হাজার দুশো", 1,200, became a certain 1,000, and "dos mil trecientos", with one letter missing, 2,000. So a sum in words that an unknown word touches is no sum. It is asked for, whatever the reader says. In the languages of India any unknown word does that, apart from a short list of what is done with money. In English, Spanish, Portuguese, French and Hindi in Latin letters only one that looks like a slip of a number does: two letters off in a long word, one in a short one, or a word that begins with a number. When the reader's sum is what the words say with that slip mended, it is offered, one tap away. In 4,192 sentences of the sets this cuts one, a blood pressure, where it changes nothing.

**What it costs.** 17 KB, all of it in the part that comes after the first day; what is loaded before it is as large as before. With what others added since, the part that comes later is now 8 KB below its limit. The first sentence takes some 10 ms more on this machine, and each one after it about 0.03 ms. On a slow phone this was not measured.

**Weighed and not taken.**
- **One source.** Shorter work, and a wrong worth would be filed without anybody noticing.
- **Every spelling of both sources.** More would be read. But where they differ, some are plain slips (one source gives 82 for 83 in Kannada), and no program can tell which.
- **Rules instead of lists.** They work for Telugu and Tamil. In the north every number is a word of its own.

**What would change our mind.** A native reader for one of these languages, or real sentences with numbers that are asked for too often.
