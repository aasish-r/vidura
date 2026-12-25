# What people say, as a phone writes it down

164 sentences that somebody might speak to Vidura: no full stops, two or three things in one breath, "um", a correction in the middle, numbers in words, names heard wrongly, English mixed with an Indian language. 95 of them stand here twice, in Latin letters and in their own script, because one phone writes it so and the next one otherwise. 62 hold a word that was **heard wrongly and looks right**.

Invented people only. Nobody's voice was recorded for this, and no recogniser wrote any of it: a person made up what a recogniser is likely to write. Real misreadings from the first testers belong in here as soon as there are some, with the names changed.

**No native speaker has read any sentence that is not English.** Before a figure from this set is used for a decision, somebody who grew up with the language has to read, in this order: the four sentences of danger near the end of `said.txt`, the Telugu and Tamil with number words (`aaru vandalu`, `aravai`, `arubadhu`), all 62 that were heard wrongly, then Telugu, Tamil and Hindi, then the rest. Swahili: whether "saa nne" is ten o'clock to a program, too.

## A line of `said.txt`

```
te-en | repu 8 ki gym | రేపు 8 కి జిమ్ | event/task:gym/జిమ్;day=tomorrow;time=08:00 | 8 > 6 : time
```

Language, the sentence in Latin letters, the same in its own script (empty where there is none), what should come of it, and, for a sentence that was heard wrongly, what was heard, what was meant, and where it has to show on the page. `/` parts words that are all right, ` + ` parts two things said in one breath, `~` parts the word in Latin letters from the one in the script. `te-as-en` is Telugu that an iPhone heard as English, because its keyboard has no Telugu.

What should come of a wrongly heard sentence is what the **heard** words say. Nobody can know from "616" that it was 660. What Vidura can do is say 616 again where the person looks.

## Running it

```
node evals/heard/run.mjs --show            # the phone alone, then a perfect reader with our engine behind it. No key
node evals/heard/run.mjs real --show       # scores what the real reader answered, from answers.jsonl. No key
```

Asking the real reader is `ask.mjs --set heard` in the workflow "Paid answers", and the lead decides when. An answer belongs to one exact question. When the instructions or what is hidden change, it no longer fits and is counted as missing.

`--check` fails when a figure is worse than the one written down in `run.mjs`. `npm run tested` and the workflow "Evaluation sets" run it so.

## What it said on 22 December 2026

In the evening of the work, after V4 had mended what the first run found. Before that it was 244, 83, and 78. The sums in words came later that day.

| | |
| --- | --- |
| **The phone alone**, 260 ways of writing | 8 filed right, 3 stopped for care, 249 kept word for word, **none filed wrong** |
| **A perfect reader, our code behind it** | 255 of 255 right (two of 257 are now known to the phone and never ask a reader) |
| **The same sentence in two scripts** | 83 of 95 give the same |
| **Heard wrongly and looking right** | the page says the wrong word again in 82 of 92: hours 17 of 17, names 9 of 9, sums 36 of 36, days 12 of 15, other words 8 of 15 |

So with no connection a spoken sentence is safe and hardly ever understood. A person who speaks needs the model, or types.

What is behind the misses, and whose they are, stands in [decision 132](../../docs/decisions/132-a-wrong-word-that-looks-right.md).

## The real reader, asked once, 22 December 2026

355 questions (run 51092139165). The sentences, what should come of them, the typed twins (`typed.txt`) and the scorer were pushed before the first was asked. 94 tokens out for one, the middle wait 1.0 s, the 95th 1.8 s.

**Speaking cost 6 of 102.** Typed with care 101 were understood, spoken 96. All six are one cause: a sum said in words in Telugu, Tamil, Spanish, Portuguese or French. The reader copies it rightly, the phone cannot work it out and asks "How much was it?" No sum was filed that nobody said.

| | Typed with care | The same, spoken, Latin letters | Spoken, own script |
| --- | --- | --- | --- |
| English | 24 of 24 | 24 of 24 | |
| Hindi with English | 21 of 21 | 21 of 21 | 21 of 21 |
| Telugu with English | 21 of 21 | 19 of 21 | 19 of 21 |
| Tamil with English | 12 of 12 | 11 of 12 | 11 of 12 |
| Six other languages of India with English | 12 of 12 | 12 of 12 | 12 of 12 |
| Spanish, Portuguese, German, French, Italian, Swahili | 11 of 12 | 9 of 12 | |

| Kind | Typed with care | The same, spoken, Latin letters |
| --- | --- | --- |
| No full stops, several things in one breath | 12 of 12 | 12 of 12 |
| Put right in the middle ("no, Tuesday") | 8 of 9 | 9 of 9 |
| Two languages mixed | 66 of 66 | 63 of 66 |
| A sum in words | 14 of 14 | 8 of 14 |
| Begins with "um" | 7 of 7 | 5 of 7, both of them sums in words |

Heard wrongly: 87 of 92 were read as the words stood, which is all a reader can do. Whether the person sees it is the page's part (above). Telugu that an iPhone heard as English: 3 of 5, and the rest was kept as words.

**What the score hides.** The key looks only at the fields it names. Looked at by hand:
- **A medicine at an hour, with no day said:** in 5 of 7 writings the reader puts "today", and then it rings today and never again. The line says "today", so it is not hidden, but nobody said it.
- **Everyday words taken for names.** In an Indian script a few common words sound like a given name, and capitalised German nouns look like one. They are hidden from the reader. Five sentences in an Indian script and the one miss among the typed ones come from it. It errs on the safe side: too much is hidden, not too little.
- **A misheard word can become a person.** One did, in English that was meant as Telugu.

**The same answers, read by today's phone.** Nothing was asked again: no question changed, so no answer went stale. The phone works out sums in words now, in Telugu, Tamil, Spanish, Portuguese and French too. What does not add up, or means two things in two languages, is still asked. Of 260 spoken writings 255 are right (246 before), the typed ones stay at 101 of 102, and no sum was filed that nobody said. These sentences were known when the sums were mended, so this shows that the fault is gone and not how often a new sentence is right.

A name that is not on record makes somebody new only when the sentence calls it a person: with, to, from, call, a birthday, a family word. Otherwise it stays in the text. In all used sets this kept two words from becoming people, "San José" (a feast) and "Oil", and lost no real one. It does not catch a misheard word that stands where a name stands: "call Chelsea" still makes a person of that name, and Undo takes it back.

**With a slip in it.** `slips.mjs` writes 4,000 sums in words in each of five languages, with one letter of one word lost, wrong or changed with its neighbour. Wrong and certain on the phone alone: English 37, Spanish 37, Portuguese 7, French 5, Telugu 0. What is left are slips that make another usual word: "two" to "to", "uno" to "no", "dois" to "dos". Behind a reader that is right none is filed wrong. Of 4,205 sentences without such a slip 2 lose a sum to it. It does not say how often people slip.

**What it is not.** The sentences are short and plain, and one hand wrote them, their keys and their twins. No voice, no recogniser and no native speaker was near. It says that missing full stops, a correction in the middle and a mixture of two languages do not trouble the reader. It does not say how well a phone hears.
