# 064 A record that cannot be worked out

**Decision.** One bad record never takes a page with it. It is left out of every page and every sum, the bell says so and names it, a search finds it, and it can be forgotten there. It stays in the records and is synced like any other, because a newer version may be able to read it.

**How.**

- The store checks the shape of each record as it comes in (`sound` in `schema.ts`). One of another shape is set aside. A field or a kind that this version does not know says nothing against a record.
- When a page fails all the same, `calm.ts` looks for the record it fails on, by showing the page half of the records at a time, and sets that one aside too. If the page fails without any record, the mistake is ours, and it is thrown as before.
- A record that is written anew is looked at anew.
- When a record that is set aside names an account, that account has no balance that counts as read: whether money is there is unknown, and not a figure without it. Held by: `packages/engine/test/balances.test.ts` "a payment that cannot be read and names the account"

**Written by a newer Vidura.** A web page is new after one load, and a phone waits for its owner. So a record may carry a `format`, and a number above our own says: you would misread this. (Absent is 1.) It is set aside like the others, with three differences, because the device that wrote it can read it:

- The bell says "A newer Vidura wrote it. Update this one, and it is shown." There is no "Forget it", and the engine refuses one.
- Nothing here writes over it. Somebody says a balance on a phone that cannot see the account, or a paper is read again: `commit` leaves the marked record out and writes the rest, and `undo` leaves it alone.
- One line stands for all of them, because one update shows them all.

A version sets the mark only where an older one would do harm. The rule for that stands at the top of `schema.ts`. A kind of witness that this version does not know is trusted least, and corrects no amount.

*Weighed against it:* a version for all the records at once would shut an older phone out of everything for the sake of one record. No mark, and guessing from the shape, does not notice a new field, and that is the case that can hurt: a second dose nobody rings for.

**What it leaves.** A record that is broken and carries no mark can still be forgotten from the bell, on every device. The mark protects only what later versions remember to mark. After some years of records the search for the one that fails takes about sixteen drawings of the page, once after each start. A sentence that meets such a record before any page was drawn may be kept unread and read again later.
