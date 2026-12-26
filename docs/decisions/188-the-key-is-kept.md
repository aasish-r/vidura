# The key of the records is kept beside the ring, and the file for locking to a holder comes when it is needed

25 December 2026, I1

**The choice.** The newest key of the ring is kept on the device, locked with a key made from the device's own seed. An opening takes it from there. So the file that locks a key to one holder (ML-KEM-768 with X25519, 39 KB) is fetched only when somebody comes in or the key changes.

| Weighed | For | Against |
| --- | --- | --- |
| **Keep the key, fetch the file when needed** *(chosen)* | 38 KB less at every opening, and one slow step less at every start | One more thing on the disk to get right |
| Take the program of the ways in apart | Nothing new on the disk | Much more to move, in the code that decides who may open, for fewer bytes |
| Raise the limit | Nothing to do | Every opening is slower, for everybody, for something that is needed a few times a year |

**What new thing can be read?** None. Whoever has the seed could always open the wrap in the ring, and comes to the same key.
**Who could misuse it?** Somebody who can write to the disk could put another key there. **What stops them:** it opens only with this device's seed, for this ring and this key of it, and it has to be the very key that the ring names. **If that fails,** the wrap is opened, as before.

**A file that does not come is no connection.** It is never taken for "that key does not open here", or this device would tell its person that somebody had changed the key, and name a device for it.

Held by: `packages/crypto/test/crypto.test.ts` "keeps beside its ring"; `packages/sync/test/account.test.ts` "a start needs no file for locking".

**What would change our mind.** A ring that somebody opens on many devices without a seed of their own.

**Not checked.** How much faster a start is on a phone.
