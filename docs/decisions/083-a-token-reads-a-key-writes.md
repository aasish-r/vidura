# 083 · A token reads, a key writes

Holds in part: point 3 is changed: a paper key counts once it is confirmed on a device that was in before, see [085](085-one-gate-for-who-can-open.md); the key from Google is the way in now, see [211](211-google-is-the-way-in.md).

22 December 2026 · team V3 · changes point 2 of [081](081-sign-in-with-the-ring.md) · the code is in `packages/crypto/src/session.ts`, `packages/sync/src/server.ts` and `workers/vault/src/vault.ts`

**Choice.**
1. A session's token alone fetches locked boxes and nothing else. Every other signed-in request carries a signature by the holder's own key, the one the ring lists, over the call, the session and the bytes sent. The server checks it.
2. The vault's ring names the one ring that locks sealed values. The server takes no other in its place, and lets in only holders of the vault. What changes both rings is one request.
3. A paper key counts as a way in from the moment the person says it is written down. A signed change to the ring says so, and only then does the one before it end.
4. A refused token counts against the address it comes from, never against the vault. A device's minute belongs to its session.

**Options weighed.**
- *A fresh sign-in before what cannot be undone.* That was the rule. It left pushing and folding to anyone with a token, and folding deletes.
- *A signature on every request, reading too.* Reading is by far the most frequent, and what it gives is locked. It would cost each device a signature for each look, and protect only sizes and counts.
- *Short tokens, renewed often.* A stolen one would still work for a while, and each renewal writes a row.

**What it costs.** One signature to make and one to check, for a request that writes. The server cannot check what is inside a box: a device that holds a key and has gone wrong can still send one that nobody opens. [084](084-going-on-without-a-box.md) is for that.

**Security.** *New to read:* our server learns whether a paper key has been written down, and nothing else. *Who could misuse a session:* somebody who copied a token, a holder who was taken out, our own server. *What stops them:* the first can read what is locked; the second is signed out in the same step; the server has no key, and a device refuses what does not follow from the ring it knows. *When that fails:* taking the holder out changes the key for all that is written from then on.

**What would change our mind.** A second kind of holder that may write and has no key of its own in the ring.
