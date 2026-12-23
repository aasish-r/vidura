# 028 One list of the fields that name another record

**When: later, but before anything new is written that points at a record (#52, Kept and Pin, is the next). Size: half a day. For V4.**

**What is missing.** "Which fields of a record name another one?" is answered by hand in several places, and the answers differ.

- `NAMES` in `packages/core/src/store.ts`: what follows when something was forgotten and said again (063).
- `named` and `INDEXED` in the same file: what a person, a place or a goal is held up by (`build/leans`, new tonight).
- `names` in `leans.test.ts` repeats the second list. So the dice cannot find a field that both have left out.
- `namesOf` in `went.ts` and `wrong` in `schema.ts` have shorter lists of their own, for other questions.

**Proof.** `trial/next` f4b7ece9 with `done-today`. For each field in `schema.ts` that holds an id I made a person, let a second record name them by that field only, and did two things: took the first back, and forgot it and said it again.

| Field | Stays while it is named | A new record means the new one |
| --- | --- | --- |
| `parent`, `about`, `with`, `holder`, `serves`, `does`, `thing`, `effects` | yes | yes |
| `members` of a group | yes | **no** |
| `ask.thing` of a pinned card, `question.of`, a deposit in a question's ways | **no** | yes |
| `into` in a question's ways, `question.yesOf`, `needs.place`, `needs.after`, `told.to`, `onBehalfOf` | **no** | **no** |
| `replaces`, `instead` | no | yes |

For the last row "no" does no harm: they name facts and happenings, which this rule leaves out on purpose.

**Does it hurt anybody today? I found no way.** No page pins a card yet, and the app itself makes no groups, questions or places: only the example life has them. That is why this is "later".

**What it costs to leave.** The first column is worked out afresh each time, so it can be mended whenever we like. The second cannot: a wrong id is written into the record, and later nobody can tell which one was meant. And both go wrong in silence. The pinned card would be the first: the sentence that made its line is taken back, and the card counts something that is gone.

**The smallest change.** One table in `schema.ts`, beside the fields: the path of each field that names a record, and whether it holds up what it names. `renamed`, `named` and `INDEXED` read it, and so does the test. The two shorter lists stay, with a line that says why they are shorter.

**A test:** walk through the example life; every text that is the id of a record stands in a field of the table, or in a short list of exceptions (`by`, `from`, and words that only look like an id). A new field then cannot be forgotten. My walk took thirty lines and found `question.ways[].add[].into` and `drop[]` by itself. **A break:** one row of the table goes.

**What must stay as it is:** `renamed` never touches words, and what was written before a forget keeps what it named (063).

**Not checked.** What the table costs at the opening with 50,000 records.
