# 089 What was worked out and stored is made again when its rule changes

**Decision.** The words of the search index and the day a record is found under are no records. Code works them out and stores them. One number, `RULES` in `packages/engine/src/saved.ts`, says by which rules. When a device finds another number in its file, or none, it makes both again from its records.

**How.**

- **An alarm.** A test holds what `fold`, `searchable` and `dayOf` give for thirty records in thirteen scripts and spellings. Whoever changes one of the three finds it red, and it says what to do: add one to `RULES`, and add the new list under the new number.
- `FORMAT` (064) counts as well. A record that was set aside for a newer Vidura is in no index, and comes in with the version that can read it.
- **After the first page, in pieces**, the newest records first. Each piece is written by itself with how far it came. A stop loses one piece.
- **Until it is finished no search asks the index.** Each one reads the records themselves.

**Measured** with 50,000 records on a team's machine: the old index is dropped in 22 ms, no piece takes longer than 25 ms, all of it is 1.7 s of work. A search without the index takes 0.15 s. Not measured on a phone.

**Weighed.**

1. *Say "I am still looking through older things" while it is made.* This was the first plan. It is honest for the page that finds things, but the same index says which payments belong to a shop. "How much did I spend at Zepto?" would have got a sum that is too small, said as if it were whole. Reading the records costs a fraction of a second for a few seconds after an update, and is right.
2. *Make all of it at the start.* The day would wait for it.
3. *Empty the index and fill it again.* Thirty seconds: each word is wiped by itself.
4. *A step in SQL.* The rules are TypeScript.

**What would change our mind.** A phone on which a search without the index takes longer than a second.
