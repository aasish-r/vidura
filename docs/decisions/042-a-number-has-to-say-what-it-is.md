# 042: A number leaves the phone only when the phone can say what it is

## Today: one small file, in English

**27 December 2026 (#192).** Vidura is in English only and is tried by friends and family. So the lists in 118 languages are gone, and with them the rule that a number nobody can name stops a sentence. `packages/assistant/src/secrets.ts` finds a secret in two ways:

- **By its shape:** the number of a card, Aadhaar, PAN, GST, a passport or voter number beside its word, a US social security number, a private key, a token.
- **By its name:** a PIN, a code or the code of a door with its figures, a password or the wifi with what follows, the words of a wallet.

A few Hindi words in Latin letters are known, and the figures of every script. The two degrees below, the one question, the ring and "I do not keep those" are as they were.

- **What it costs:** a secret in another language, or one that is only hinted at, goes to the model like any other sentence. Fewer everyday sentences are asked about: of the 253 in `evals/masking/ordinary.txt` none.
- **Weighed:** keeping the old rules for English alone. They asked what every number is, and the model has to know numbers that no list knows.
- **What would change our mind:** a second language in the app, or a secret that somebody said plainly and that left.

Held by: `packages/assistant/test/secrets.test.ts` "a number that opens something is stopped for certain", "an everyday sentence is neither stopped nor asked about"; `packages/engine/test/doubt.test.ts` "it is asked before anything is sent or written".

**What follows is how it was until then.**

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

The first looks are the clean figures, and not the last row. The later sets were made harder on purpose. `node evals/masking/caught.mjs --show` counts both sides, and CI fails when one gets through.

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

## Turned round once more: one way out beside the word for a secret

22 December 2026, by the lead's decision. Where a sentence names a PIN, a password, a one-time code or the number of a card, **every word that is not on one short list counts as the secret** (`packages/assistant/src/unread.ts`). The list is written for this one place: forgot, change, my, is, the bank, a weekday. The sentence stops, nothing of it leaves, the words are kept with the secret blanked out, and the person is asked to say it again without it.

- **Why no table:** number words have holes in every language, a pair such as forty-eight is one word in most languages of India, and a password is made of ordinary words. So no older list of ordinary words has a say here.
- **"Code" alone** is too wide ("fix my code"). It names a secret beside a door, a card or a bank, when it is told what it is, or with two number words side by side.
- **A small word that is a number elsewhere** ("do", "na") counts as one beside something that is on no list.
- **What it costs, counted:** of 73 older sentences that only mention a secret, 48 stop now; of 64 new ones, 48. Among all 1,381 ordinary ones that is 48, and in the misuse sets 14 more of 847. The reading sets lose nothing.
- **What it holds:** 4,968 secrets in 118 languages with a third of the number words made unreadable, in five random draws: all wholly caught. With every number word unreadable, two keep one word each and none leaves.
- **Weighed:** letting a sentence go on when only one word is unknown, or when a comma begins a new thought. Either makes it cheaper, and either is a second way out.

### Two degrees, one question

22 December 2026, by the lead, because of what the rule cost. **Certain** is what is told ("is", ":", "=" and a value right behind it), four digits that can be read in figures or in number words of the table, and every shape from before: it stops as above, and no answer opens it. **Not certain** is everything else that is on no short list. Then nothing is sent and nothing is written into a record, and the person is asked once, with the words in question marked: "Is there a secret in this?"

- **"No, go on"** reads this one sentence as any other. It is not learned. It counts only as a touch, and only while the words are in sight; it covers only words that stood there; and what is certain stays shut.
- **"Yes"** does what a certain secret does. The code of a door or a locker goes under Sealed. For a card's PIN, a password or a one-time code the button says "Yes, leave it out", because those are kept nowhere (packages/engine/src/lines.ts, `SEALS`).
- **Until then** the sentence lies in this device's locked database and in no record. It is not copied, searched, exported or named in a notice. After five minutes, or when the app was closed, it opens only with the lock that opens what is sealed. A device without such a lock shows it on a tap.
- **Counted:** 55 of 2,162 ordinary sentences are asked about, and 2 stop, both with a real code in them. `evals/unread/asked.json` holds the number: it may fall and not rise. `floor.json` is back where it was, because a question is no refusal.

### Neither PIN nor password

25 December 2026, by the lead. The words that open a wallet, a memorable word, the answer to a secret question and their sisters in the languages of the list are named in `by-another-name.ts`. What stands behind such a name, or before it ("bluebird is the answer to ...", "I chose ... as my memorable word"), is asked about as a whole, and so is a phrase that is told with its places ("word 1 is ..."). Twelve or more plain words in a row, without one of the small words that every sentence has, are asked about without any name.

This is never certain, because such a secret is made of ordinary words. So it is always the question, and never the stop. A question too many costs one tap. Of 10,780 sentences in our sets 10 are asked about because of it. No native speaker has read the names.

Such a row in a request that we wrote ourselves is a list of somebody's things and stops nothing. What the person says was asked about before.

Held by: `packages/engine/test/doubt.test.ts` "a secret that is called neither PIN nor password"

### Until the answer the question rings

25 December 2026, by the lead, after the architect's proposal 076. A sentence that is held back may have an hour or a tablet in it, and nothing of it is written yet. So the question rings once: at the first hour that stands in the sentence, and at 10:00 or 18:00 if that comes first. The notice says "One thing needs an answer" and nothing of the sentence. An answer takes it away. Only the device that heard the sentence can ring, because no other one has it.

"Pin the notice on the board at 6 pm" names no PIN. Beside the verb, an hour that is written as one is no figure of a PIN. Three figures more, in digits or in words, and it stops as before. An hour with a colon straight beside the *name* of a PIN or a code is asked about, because dictation may write four figures so. "At 12:45", "12:45 pm" and "12:45 baje" are hours.

Held by: `packages/engine/test/held-rings.test.ts` "a sentence that is held back rings once", `packages/engine/test/held-rings.test.ts` "who pins something has said no PIN".

### A break parts nothing

22 December 2026, by the lead, after a review: a secret is one whether it stands on one line or on two. Every guard looks at **one plain form** (`plainForm` in packages/assistant/src/plain.ts). Every line break, tab, wide or thin space and any run of them is one ordinary space there, what nobody sees is left out, and the place is counted back into what was typed. Only a finished request keeps its lines, because there a line is a field. Danger, misuse and advice are looked for in both forms, so that a wish in a list is still found by its line.

- **What it costs:** in a pasted list the lines after "change the wifi password" are asked about with it.
- **"I do not keep those"** is said only after the record was read again and holds nothing of it. Otherwise the whole sentence is blanked, and if even that did not help, the line says that a part may still stand there.
- **While a sentence waits,** another one with one of its marked words waits too, small words apart. It is asked about more often then, and only as long as the first is open.
- **Proof:** `evals/unread/parted.mjs`: every sentence of the used sets with its spaces turned into breaks is answered as on one line.
