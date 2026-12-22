# 001 A life saved by the first release, opened by every later one

**When: now, before the first testers. Size: half a day.**

**What is missing.** Nothing in the repository was written by an earlier version. Each test writes and reads with the same code, so a change to both sides passes. Only `packages/crypto` has fixed examples (`vectors.json`).

**Proof.** On `build/first` e13bad9 I changed how five things are stored, writer and reader together, with no step in `STEPS` and `FORMAT` still 1:

| Changed | A file written before the change, read after it |
| --- | --- |
| a write in a packed change (`merge.ts`): value before name | field and value change places: field "Second" with the value "name". No error |
| the names of a record's fields on disk (`saved.ts`, `store.ts`): commas for spaces | a note's five stamps become one |
| `wrote` in the short log (`saved.ts`) | old changes lose their list of fields |
| the name of `seen` on disk (`saved.ts`) | the device no longer knows what it has taken in |
| how a box is squeezed (`format.ts`) | the box does not open |

`npm run types` is clean, **722 of 722 tests pass**, and 82 of 82 worker tests. The change was thrown away.

**What it costs to leave.** The first tester with real records finds it for us. Four of the five fail without an error.

**The smallest change.** A folder `packages/engine/test/lives/1/`, written once by a small tool from the example life and never edited: the database file, one packed change, one box, one snapshot in parts, one kept ring, and one export. They hold invented people only. One test opens each with today's code and compares with a readable list beside it: how many records, three of them in full, their stamps, an old change, one Undo, one search. A release that changes a format adds folder `2` and keeps `1`.

Make it from the commit that the first testers get. V2 and V3 are still changing the shapes, so the folder comes after they are joined and before the first invite.

**Touches.** Tests and one tool. No product code. A box and a ring need fixed keys, as `vectors.json` has.
