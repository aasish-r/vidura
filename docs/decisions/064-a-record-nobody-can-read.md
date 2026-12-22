# 064 A record that cannot be worked out

**Decision.** One bad record never takes a page with it. It is left out of every page and every sum, the bell says so and names it, a search finds it, and it can be forgotten there. It stays in the records and is synced like any other, because a newer version may be able to read it.

**How.**

- The store checks the shape of each record as it comes in (`sound` in `schema.ts`). One of another shape is set aside. A field or a kind that this version does not know says nothing against a record.
- When a page fails all the same, `calm.ts` looks for the record it fails on, by showing the page half of the records at a time, and sets that one aside too. If the page fails without any record, the mistake is ours, and it is thrown as before.
- A record that is written anew is looked at anew.
- When a record that is set aside names an account, that account has no balance that counts as read: what is free is unknown, and not a figure without it.

**What it leaves.** After some years of records the search for the one that fails takes about sixteen drawings of the page, once after each start. A sentence that meets such a record before any page was drawn may be kept unread and read again later.
