# 085 · One gate for who can open the records

22 December 2026 · team K1 · changes [081](081-sign-in-with-the-ring.md), and point 3 of [083](083-a-token-reads-a-key-writes.md) · the code is in `packages/sync/src/account.ts` (`#gate`), `packages/crypto/src/rules.ts` and `packages/engine/src/told.ts`

**Choice.**
1. A paper key, a passkey, a second device, a copy that becomes a device of its own, and everything that is taken out pass one gate in the engine. It asks for the lock each time: a phone's own (finger, face or code), or a passkey that is touched, or the paper key that is typed. A no changes nothing and opens no other way.
2. A browser's change also carries that lock's signature. The rules of the ring ask for it, so the server and every other device check it, and a changed page gains nothing.
3. Without a lock at hand, a paper key is asked for now and made on the same device after three days by the server's clock. Every device says so at each opening, and any of them stops it with one tap.
4. A new paper key lets a device in, and nothing else, until it is confirmed on a device that was in before it. A device that came in with it is held to that too: its own finger is no lock here. The old one works until then. One that nobody confirms ends after a day. Without a lock, a browser or a device that came in as a guest confirms only a key on paper that it made itself, takes nobody and no key out, and brings no new key, neither to the records nor to what is sealed. So the old key on paper goes with the signature of the new one, or when the lock is opened next.
   A guest waits seven days for a key without a lock, and only while no other device has been in use for thirty. Is one in use, the person says there, with its lock, that the guest is theirs. A lock behind what the guest does says the same. The server knows who has been here by the sign-ins it keeps anyway, and every device signs in anew after five days. A device that was in use itself does not believe a server that let a guest wait.
   Each device looks at every new key to the records: does it open here, and does it lead back to the one before it? If not, it keeps the old one, sends nothing, and says from which device the change came.
5. Who came and who went is read from the ring's signed changes. It stands in the bell for two weeks and in the list, on every device.

**Options weighed.**
- *A gate in the page.* The page draws, and somebody at the keyboard can go round it.
- *A phone that says "I have no lock" goes on at once.* Asked for in the brief. An open phone without any lock is what the wait is for, so there it waits too. A phone whose key to sealed facts has gone needs no exception: its own lock is asked instead.
- *The new key ends after a day in every case.* Not while it is the only thing besides one device: whoever wrote it down and forgot to say so would lose everything with that device.
- *The list of who came as ordinary records.* A device could change them.

**What it costs.** The server keeps the quarter hour of each change to a ring. It kept none before. Somebody who has neither passkey nor paper waits three days. The very first way in, in a browser, needs no lock, because there is none yet.

**A wrong clock** on a device is put right by the server's first answer. A change with another hour is refused with the right one, and made again.

**What would change our mind.** People who wait the three days often. Or a browser that can ask for its device's own lock without a passkey.
