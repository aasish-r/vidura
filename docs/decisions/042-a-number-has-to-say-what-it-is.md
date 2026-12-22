# 042: A number leaves the phone only when the phone can say what it is

**V4, 22 December 2026.** Asked for by the lead after a PIN, a password or an identity number reached the model in five of eighteen unseen sentences.

**Choice.** The question is turned round. Not "does this look like a secret?" but "do we know what this number is?" (`numbers.ts`).

1. **Known numbers go as they are:** money with its sign, its unit or its thousands mark, a date, an hour, a year, a measure, a count of one or two digits.
2. **Every other number goes out as `NUMBER1`** and comes back in the answer, so "groceries 1240" is still filed as 1,240. This holds for digits of every script and for number words in some forty languages. It holds as well for letters with figures or marks inside, "Wattle!77". No word near it is needed.
3. **The sentence stops on the phone** when such a number, or something that is not plainly a word, stands beside a word for a code, a card, a login or an identity paper. There a small count, a year and a price without its sign are not believed either. If the sentence plainly speaks of a payment, "4500 on the credit card", the number is only hidden.
4. **The last gate** asks the same of the finished request, whatever field a number stands in.

## Weighed

| | For | Against |
| --- | --- | --- |
| Longer lists of what a secret looks like | Smallest change | Four rounds of it, and each new set found new forms |
| Stop, or ask, at every unknown number | Simplest to explain | "Lunch 340" would be stopped. About one ordinary sentence in five holds such a number |
| **Hide what is not known, stop beside a telling word** | A gap in our word lists costs a stop, not the secret | The model no longer sees how large a bare number is |

## Counted

Before is c2791ea. Both unseen sets were written by a writer who had seen neither the rule nor the older sets, and run once before anything was changed because of them.

| | Secrets that got through, before | after | Ordinary sentences stopped for nothing, before | after |
| --- | --- | --- | --- | --- |
| First unseen set, 21 languages | 61 of 80 | **3 of 80** | 3 of 100 | 6 of 100 |
| Second unseen set, 27 languages, after mending the first | 67 of 90 | **1 of 90** | 3 of 150 | 7 of 150 |
| All sets now, tuned on | 132 of 195 | 0 of 195 | 7 of 941 | 1 of 941 |

The clean figures are the two in the middle, not the last row. The next unseen set will most likely find one or two again. `node evals/masking/secrets.mjs --show` counts both sides, and CI fails when one gets through.

## What it cannot catch

- **A password made of everyday words with nothing that says so**: "guests get in with purple kettle" and no word for the wifi. A password is caught by the word beside it or by a figure or mark inside it.
- Number words in a language that is not in the list, and fewer than three number words with no telling word beside them.
- A secret that looks like something known and has no telling word: "remember 19:30", "it is 2024", "₹4821".
- One or two digits alone.
- No native speaker has read the word lists.

The number is hidden from the model, not from the record: a sentence that did not stop is kept on the phone as it was said.

## What would change our mind

- Readings that go wrong because the size of a number is hidden. Then the plainest money words would make a bare number known.
- Stops for nothing above one in fifty in real use, which a person will feel. The words for things with a lock ("door", "gate") would go first: there the number is hidden anyway.
