# 081 · One keyring says who may open the vault, and who may sign in

Holds in part: one list and a signed challenge still; the passkey, the paper key and the six digits of a second device are ways in no more ([270](270-the-older-ways-in-go.md)), see [211](211-google-is-the-way-in.md).

22 December 2026 · team B3 · changes four things in [`docs/research/r2.md`](../research/r2.md); accepted by the lead on the board

**Choice.**
1. A device, a passkey and a paper key all sign in the same way: they sign a one-use challenge with the key the ring already lists. The server checks that one signature, and no passkey reply is ever sent to it.
2. A session is a random token in the `Authorization` header, kept in the encrypted store. No cookie. The token alone only reads. Everything that writes, deletes or costs carries a signature by the holder as well ([083](083-a-token-reads-a-key-writes.md)). At first a sign-in from the last five minutes was enough for that; it is not asked for any more.
3. When two devices are linked, the new one first sends a fingerprint of its keys, and shows the keys only after the other has answered. Then both show six digits.
4. No second device before there is a passkey, or a paper key that the person says is written down. Until then a vault is small, and lives and dies with its one device.

**Options weighed**
- *A second kind of key for signing in.* Two lists of who is in would have to agree, and a lost phone would have to be taken out of both.
- *Checking passkeys on the server.* More code in the place that must be simplest, and a passkey reply can carry the very value that opens the vault.
- *A cookie.* Safer against a script in the page, but the page already holds the open vault. It also needs protection against other sites, and does not work the same way in the Android app.
- *Six digits without the fingerprint first.* Someone who photographed the code could try a million keys until the digits matched. Now they get one guess.

**Why.** One list, one signature, one way in. Taking a holder out ends its keys, its token and its open line in the same step.

**What would change our mind.** An outside review of the ring, which it needs before it goes beyond friends.
