# 085 · One gate for who can open the records

22 December 2026 · team K1 · changes [081](081-sign-in-with-the-ring.md), and point 3 of [083](083-a-token-reads-a-key-writes.md) · the code is in `packages/sync/src/account.ts` (`#gate`), `packages/crypto/src/rules.ts` and `packages/engine/src/told.ts`

**Choice.**
1. A paper key, a passkey, a second device, a copy that becomes a device of its own, and everything that is taken out pass one gate in the engine. It asks for the lock each time: a phone's own (finger, face or code), or a passkey that is touched, or the paper key that is typed. A no changes nothing and opens no other way.
2. A browser's change also carries that lock's signature. The rules of the ring ask for it, so the server and every other device check it, and a changed page gains nothing.
3. Without a lock at hand, a paper key is asked for now and made on the same device after three days by the server's clock. Every device says so at each opening, and any of them stops it with one tap.
4. A new paper key lets a device in, and nothing else, until it is confirmed on a device that was in before it. A device that came in with it is held to that too: its own finger is no lock here. The old one works until then. One that nobody confirms ends after a day. Without a lock, a browser or a device that came in as a guest confirms only a key on paper that it made itself, takes nobody and no key out, and brings no new key, neither to the records nor to what is sealed. So the old key on paper goes with the signature of the new one, or when the lock is opened next. That holds where it is the only key too: whoever has lost the one device and never confirmed the key reads at once, and shuts the old device out when nobody has used it for a month and seven days more have gone by.
   Which device is hers is said by six digits that stand on its screen and come from its own keys, because a name is a record, and whoever is in may write it. Two devices with the same digits are both refused.
   Did somebody come in with a new key before it is confirmed, then that is asked first: is that device hers? Until there is an answer the key is not confirmed, by the rules of the ring and not only on the page. If it is not hers, it goes and the key with it.
   A guest waits seven days for a key without a lock, and only while no other device has been in use for thirty. Is one in use, the person says there, with its lock, that the guest is theirs. A lock behind what the guest does says the same. The server knows who has been here by the sign-ins it keeps anyway, and every device signs in anew after five days. A device that was in use itself does not believe a server that let a guest wait.
   Each device looks at every new key to the records: does it open here, and does it lead back to the one before it? If not, it keeps the old one, sends nothing, and says from which device the change came. A passkey or a key on paper cannot look for itself. So each time one is used at an open device, it is tried whether it still finds the records, and if not, that is said.
5. Who came and who went is read from the ring's signed changes. It stands in the bell for two weeks and in the list, on every device.
6. The two ways out ask for the same lock where there is one: everything in a file, and forgetting everything. Where nothing locks the records both stay possible. That a file was saved is told on every device: when, and on which one. The line is written before the file is made, and half a megabyte is kept free on the device for it. Without the line there is no file. Forgetting is asked twice, and a device that came in with a key nobody confirmed empties only itself. A browser takes the copy on the server away only in a session of the lock itself, as with a change to the ring. One touch is taken out in the moment it is looked at, so it is good for one thing, also when two are asked for at once.

**Options weighed.**
- *A gate in the page.* The page draws, and somebody at the keyboard can go round it.
- *A phone that says "I have no lock" goes on at once.* Asked for in the brief. An open phone without any lock is what the wait is for, so there it waits too. A phone whose key to sealed facts has gone needs no exception: its own lock is asked instead.
- *The new key ends after a day in every case.* Not while it is the only thing besides one device: whoever wrote it down and forgot to say so would lose everything with that device.
- *The list of who came as ordinary records.* A device could change them.

**What it costs.** The server keeps the quarter hour of each change to a ring. It kept none before. Somebody who has neither passkey nor paper waits three days. The very first way in, in a browser, needs no lock, because there is none yet.

**A wrong clock** on a device is put right by the server's first answer. A change with another hour is refused with the right one, and made again.

**What would change our mind.** People who wait the three days often. Or a browser that can ask for its device's own lock without a passkey.

**Fixed from the first version that goes online with it.** These rules are checked again from the first change on by every device that comes in, so for what is written down they can only become looser. A stricter one needs a mark in the change itself that says from when it holds. The vaults made before were trials with invented things and were begun anew, so no old rule stays in the code. `packages/sync/test/chains.test.ts` holds each later version to it.
