# 082 · A browser does not keep the key to sealed facts

Holds in part: only for records from before Google; with the key from Google a browser asks nothing before something sealed is shown, see [211](211-google-is-the-way-in.md).

22 December 2026 · team C3 · the code is in `packages/sync/src/account.ts` ("a bare device") and `packages/engine/src/vault.ts`

**Choice.** A phone keeps its key to the sealed ring behind the fingerprint, in hardware. A browser has no such place. So a browser is in the ring for the records and out of the ring for sealed facts. To seal, to show one, or to open a locked statement, the person uses a passkey or types the paper key. That opens the lock for one step, a minute at most.

**Options weighed.**

- *Keep the key in the browser's storage, like the other one.* Then "sealed" would mean no more than "kept", for anyone who can use the browser.
- *Keep it as a key that a script cannot read out.* A script could still use it, without asking anyone. The person would see a lock that is none.
- *Ask once a day.* Easier, and for the rest of the day the same as having no lock.

**What it costs.** With neither a passkey nor a paper key, a browser cannot seal anything. The page says so and offers both. To let a second device in, a browser asks for the lock first.

**A value is kept as a locked piece on the record** (`locked`), so it travels and is undone like any other. Beside it stands what kind it is, and of a card its last four digits. A full card number is never kept. "Give me everything", which is out of the app since 25 December, left the locked piece out, because nobody could open it.

**What would change our mind.** A way in browsers to keep a key that answers only after a touch, without a sheet each time.
