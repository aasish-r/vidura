# 086 · A change to a ring has a known size

22 December 2026 · team K2 · adds to [081](081-sign-in-with-the-ring.md) and [083](083-a-token-reads-a-key-writes.md) · the code is in `packages/crypto/src/rules.ts`, `packages/sync/src/server.ts` and `workers/vault/src/vault.ts`

**Choice.**
1. Every field of every kind of change has one shape and one size, in one table in `rules.ts`. A field that is not in the table is refused, and so is anything between the fields. The Worker, the vault in memory and every device run the same table.
2. A public key is taken only if the others can lock to it.
3. The limit for one change comes from the largest there can be. In a ring of 32, a removal has at most 50,375 bytes and any other change at most 53,849. The limit is 56,500. A test makes both.
4. Changes to the rings count towards the size of a vault, and have a limit of their own, 8 MB: they are never folded, and a new device fetches them in one answer. That is some 2,000 newcomers.
5. Taking a holder out, and saying that a paper key is written down, waits for neither room nor tomorrow. This is judged for each change, so nothing else goes along uncounted in the same request. It has an end: each can happen once for a holder, and letting that holder in was counted. At the limit of 8 MB that is at most about 1.6 MB more.

**Options weighed.**
- *A larger limit for a request, and no shapes.* No limit is large enough for a field that has none.
- *A shape for ids only.* The same question comes back with every other field.
- *Folding the rings.* A new device checks the chain from its first change on. A short form would have to be believed.
- *Counting removals too, with some room kept back for them.* Whoever is inside could use that up first.

**What it costs.** A new field needs a line in the table, and an older app takes a change that has it for a false one. So after the first release a new field comes with a new version of a change (`v`), for which an app asks to be updated. A ring that has had 8 MB of changes lets nobody new in; the records stay, and holders can still be taken out.

**What would change our mind.** Rings of more than 32, or a ring of an honest person that comes near 8 MB.
