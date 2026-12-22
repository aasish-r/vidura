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
node evals/heard/run.mjs live --show ...   # the model. The lead starts it
```

`--check` fails when a figure is worse than the one written down in `run.mjs`. `npm run tested` and the workflow "Evaluation sets" run it so.

## What it said on 22 December 2026

In the evening of the work, after V4 had mended what the first run found. Before that it was 244, 83, and 78.

| | |
| --- | --- |
| **The phone alone**, 260 ways of writing | 8 filed right, 3 stopped for care, 249 kept word for word, **none filed wrong** |
| **A perfect reader, our code behind it** | 246 of 255 right (two of 257 are now known to the phone and never ask a reader) |
| **The same sentence in two scripts** | 83 of 95 give the same |
| **Heard wrongly and looking right** | the page says the wrong word again in 82 of 92: hours 17 of 17, names 9 of 9, sums 36 of 36, days 12 of 15, other words 8 of 15 |

So with no connection a spoken sentence is safe and hardly ever understood. A person who speaks needs the model, or types.

What is behind the misses, and whose they are, stands in [decision 132](../../docs/decisions/132-a-wrong-word-that-looks-right.md).
