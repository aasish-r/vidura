# 042: A number leaves the phone only when the phone can say what it is

**V4, 22 December 2026.** Asked for by the lead after a PIN, a password or an identity number reached the model in five of eighteen unseen sentences.

**Choice.** The question is turned round. Not "does this look like a secret?" but "do we know what this number is?" (`numbers.ts`).

1. **Known numbers go as they are,** and what makes them known is the word or sign beside them: a currency, a unit, a month, "since" before a year, "bp" before a reading. A shape is no evidence: 1945, 0830 and 1,200 are PINs as often as a year, an hour and a price. A count of one or two digits goes too, and so do an hour with its colon and a calendar date with its slashes, where the mark does what a word does. Hidden, they would cost every appointment its time.
2. **Every other number goes out as `NUMBER1`** and comes back in the answer, so "groceries 1240" is still filed as 1,240. This holds for digits of every script and for number words in some forty languages. It holds as well for letters with figures or marks inside, "Wattle!77". No word near it is needed. The mark says nothing of what it hides: not how long it is, and not that two are the same.
3. **The sentence stops on the phone** when such a number, or something that is not plainly a word, stands beside a word for a code, a card, a login or an identity paper. There a small count, a year and a price without its sign are not believed either. If the sentence plainly speaks of a payment, "4500 on the credit card", the number is only hidden.
4. **In a sentence about a password, a word that nobody here knows goes out as a mark too**, because it may be the one: "Hasło zmieniłam na zielonyparasol". The same holds where somebody says how it is written, "all one word".
5. **The last gate** asks the same of the finished request, whatever field a number stands in.

## Weighed

| | For | Against |
| --- | --- | --- |
| Longer lists of what a secret looks like | Smallest change | Four rounds of it, and each new set found new forms |
| Stop, or ask, at every unknown number | Simplest to explain | "Lunch 340" would be stopped. About one ordinary sentence in five holds such a number |
| **Hide what is not known, stop beside a telling word** | A gap in our word lists costs a stop, not the secret | The model no longer sees how large a bare number is |

## Counted

Before is c2791ea. Four sets were written, each by a writer who had seen neither the rule nor an older set. Each was run once, that figure is the one in the table, and only then was the rule mended because of it.

| First look at | Secrets that got through, before | with the rule | Ordinary sentences stopped for nothing, before | with the rule |
| --- | --- | --- | --- | --- |
| 1: 21 languages | 61 of 80 | **3 of 80** | 3 of 100 | 6 of 100 |
| 2: 27 languages | 67 of 90 | **1 of 90** | 3 of 150 | 7 of 150 |
| 3: raw speech, and passwords of letters only | 68 of 90 | **11 of 90** | 1 of 150 | 2 of 150 |
| 4: passwords of letters, and codes told in pieces | 45 of 60 | **9 of 60** | 5 of 80 | 4 of 80 |
| All sets now, tuned on | | 0 of 345 | | 1 of 1,171 |

The first looks are the clean figures, and not the last row. The later sets were made harder on purpose. `node evals/masking/secrets.mjs --show` counts both sides, and CI fails when one gets through.

## The four questions

- **What new can be read, and by whom?** Nothing new. The relay and the model get less than before.
- **Who could misuse it?** Somebody who wants Vidura to hide what they said cannot: a mark comes back on the phone and the record is whole.
- **What stops a secret?** The word beside it stops the sentence. Without such a word the mark hides it. The last gate reads the finished request once more.
- **When that fails?** The model sees one masked sentence with a number in it and no name, account or address beside it. What is still open is in the team's closing report and not here.

The page Sealed takes no PIN, one-time code or bank password, by an older rule. So nothing is offered for one: the sentence stops, and the words are kept without it.

## What would change our mind

- Readings that go wrong because the size of a number is hidden. Then the plainest money words would make a bare number known.
- Stops for nothing above one in fifty in real use, which a person will feel. The words for things with a lock ("door", "gate") would go first: there the number is hidden anyway.

## Added: by its form, and at two gates more

A list of words is never whole, and a set of digits is. So the rule goes by form wherever it can, and it is kept at the place where things are filed as well as at the place where they leave.

1. **The words for 0 to 9 are a closed set,** so there is a table of them: 118 languages, made by `packages/assistant/tools/digits.mjs` from Unicode's CLDR 49 (licence Unicode-3.0) and what people say besides (oh, zwo, meia, ゼロ ハチ, 3arabi). Three in a row in one language are hidden, with or without spaces, and nobody has to know which language it is. A program holds it under 30 KB, because every phone loads it.
2. **What the mask could not name is not filed in plain words.** It is left out, the errand stays ("drop the form off on Thursday"), and the person is asked once: write it down, or leave it out. This does not depend on what a reader made of the sentence. A number that says what it is (job, lot, quote, flight), a sum, an hour and a measure are filed as before.
3. **A PIN, a password and a code for one use are stopped** by the word for them in the languages of the table, and a code that nobody calls one by what is said around it: a bank or a message *sent* it, and it is needed *for a moment* or *to confirm*.

| Counted | |
| --- | --- |
| Written secrets that get through, all six sets | 0 of 365 |
| Ordinary sentences stopped for nothing | 1 of 1,241, as before |
| Ordinary sentences asked about, with the saved answers of the real reader | 0 of 500 |
| Digit rows found by the wide table in 32,000 lines of our own text | 35, all but two of them real rows of digits |
| Tests | rows of 4 to 8 digits made up at random over all languages of the table, and a break for each gate |

All sets are practice by now. Only a new writer can say what the figure is worth.

**Weighed and left out:** a place under Sealed for such a number. There is one place for each kind, and an account number that was said is as often somebody else's. **A shortened reference** that a bank prints (`XX1234`) is not asked about: it is made to be written down.

**What would change our mind:** more than one ordinary sentence in fifty asked about in real use. Then a number that stands in the name of a task is filed first and asked about never, and only the long ones are left out.
