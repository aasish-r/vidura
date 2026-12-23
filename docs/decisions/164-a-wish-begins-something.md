# 164: A wish begins something

**H1, 23 December 2026.** Issue 81. "I want to use you to track my health" is the most natural thing a new person can say, and it began nothing.

## The choice

**A wish is answered with one question, and each answer to it ends with something on record.** The same with a model and without one.

| Step | What happens |
| --- | --- |
| The wish | "What shall we begin with?" and what works today: a medicine, something I feel, my weight, my sleep, moving more |
| The choice | The question that belongs to it, with an example: "Which one, and at what time?" |
| The answer | It is read as a whole sentence on the usual road, so a medicine meets its gate and a heavy word the care page |
| Once it stands | "Anything else for your health?", once. What is only counted also says that nobody will ask for it |
| A weight or a night | "Shall I ask you for it once a week?": *Ask me on Sundays*, their own day in words, or *I will say it myself*. Never by itself, and never after a wish about losing weight or drinking |
| "Not now" | Nothing is written and nothing comes back to it |

Money, days and a trip go the same way. All of it is one table in `packages/assistant/src/wish.ts`: a new way to begin is one row and its words.

**Four readings, because a mistake costs differently.**

1. *Before anything else reads the sentence:* one part of it must be a wish of which **every word is known**. "I want to pay the health insurance" is none, because "pay" and "insurance" are no words of a wish.
2. *Where the answer would be "I did not understand", or a model has only the list of examples:* it is enough that something is wanted, that it says what about, and that nothing makes it something else: a no, a sum, a purchase, a day, a doctor, somebody else.

3. *With a model:* its answer `help` says in one word what it is about ("sleep", "debts"), from a list of fifteen. So a wish is found that nobody put on a list. Any other word opens nothing. The shape of the answer is as before, so an older app shows its examples, as it does today.
4. *Without a model, and nobody knows what about:* somebody who speaks of using Vidura, of keeping track or of a start gets the first question, and never "kept". One question too many costs a tap.

**Danger comes before every table.** Nobody's life is a wish of ours: only "organise my life" and its like, with nothing else in the sentence, get the plain question, with a way to a person under it. The whole sentence is looked at for danger, and so is what is left without the words of the wish. **A model that says care wins over everything the phone has read,** and one place decides that (`understand` in `turn.ts`). So a wish waits for the model where one may be asked, and is answered the same way whatever else that says. No first answer is glad about anything.

**Nothing is ever counted under "Health", "Money" or "Life",** whoever read the sentence.

**"Help me" is a heavy word, and the most natural one here.** The care page steps back only when every word of the sentence is known to the table, and nothing heavy is left once "help me" is taken out. "Help me save him" stays with the page. "Help me" alone opens the page as well, with one line under it for whoever only wants to know what Vidura can do. "Can you help me?" alone gets the first question, with a way to a person under it.

**Why a sentence was not read** is now four sentences: no connection, the server not reached, turned away by it, and too busy.

## How well it reads

Three times 80 wishes and 80 sentences that only sound like one, in English, Hindi in both of its letters and Telugu in both, by somebody who had not seen the rules (`packages/assistant/test/wishes.json`). **At first sight**, before the rules were mended with them (C4's with both rules):

| | Wishes found, of 80 | Taken for one, of 80 |
| --- | --- | --- |
| Set 1, the first rule only | 18 | 1 |
| Set 2, the first rule, after set 1 | 19 | 0 |
| Set 3, everyday sentences: the first rule | 48 | 0 |
| Set 3, with the second rule | 64 | 5 |

The five were mended ("Trip ke liye ticket book karni hai"). | C4's set, which we have not read: the phone alone | 65 | 8 |
| The same after its eight mistakes were mended | 66 | 0 |
| Sets 2 and 3 with a model, both rules mended | 155 of 160 | 1 of 160 |

The last line is a rehearsal and no measurement: a Sonnet agent read the sentences by the reader's own instructions, not our relay. The sentences were new to it, and our rules after its answer were mended with them. Sixty ordinary entries stood among them, and none was taken for a wish.

**So, on the phone alone, of ten everyday wishes about eight begin something, and the others are answered as before.** No native speaker has read the sentences or the new lines.

## Weighed

- *Leave it to the model.* It is good at such sentences, and somebody without an invite or with a no would have another Vidura. Not taken.
- *A set-up in five steps.* A new mode with screens of its own. Not taken: it is a question under a sentence, like any other.
- *Words for every wish there can be.* Set 2 shows that this has no end. Hence the second rule.

## Left out, on purpose

- **A lab report and blood sugar are not offered yet.** Only what works today is offered. Both come with the reports.
- **Losing weight** begins with the days and not with a number, in the words of C2: moving, meals, sleep. No target, and weighing is not among the buttons. "5 kilos by March" stays in the words that are kept.

Held by: `packages/engine/test/wish.test.ts` "each beginning is walked to its end"
Held by: `packages/engine/test/wish.test.ts` "wishes nobody had seen, "
Held by: `packages/engine/test/wish.test.ts` "danger comes first"
Held by: `packages/engine/test/wish.test.ts` "wins over every table"

## What would change our mind

People who tap "Not now" more often than anything else, or a sentence that says something plain and gets this question.
