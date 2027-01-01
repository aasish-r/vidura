# 260: The older ways in go

The owner, 1 January 2027, asked whether the ways in from before Google may go (a fingerprint, a key on paper, the older address), if none of their records depends on them: "Yes". [211](211-google-is-the-way-in.md) had switched them off and kept their code. Now the code goes too.

## What went, and what stays

| | Went | Stays, and why |
| --- | --- | --- |
| **Making one** | The lock with a fingerprint, the key on paper, the three days of waiting for one, its last eight letters, the code and the six digits between two devices of one person, and every offer of them | |
| **Coming in by one** | "I have used Vidura before" with its three ways | |
| **Using one on a device that is in** | | The one place where the lock is asked for (`gate.tsx`) still takes the passkey or the key on paper of an account that has no key at Google. Without it such a device could not show what is sealed, shut out a lost device or forget everything. All three go by that lock also where Google is the way in. Which lock it is, is read from who is in now, and a name that a device gave itself counts for nothing |
| **Seeing and closing one** | | "Your devices" lists them, also where Google is the way in. They were hidden there. With a tap and the lock they can be closed |
| **A key on paper asked for by an older version** | | Our server takes it, so every device still says so and can stop it |
| **The server** | Nothing | Groups come in by the same six digits and by a key on paper of the group ([212](212-sharing-between-people.md), [238](238-each-person-has-a-key-in-a-group.md)), and Google's key is a lock of the same kind as a passkey. The rules of the ring are what every vault is read by, so they stay whole |
| **Both addresses,** and the file that lets the one use the passkeys of the other | | Whoever has records at the older address goes on with them there |

**Whoever comes by an older way** (`#/enter`, `#/recovery`, `#/link`, the address `/link`, or the older address without records) reads a plain page: that Vidura opens with Google now, that nothing was deleted, and what to do. The code of another device that stood in such an address is dropped.

**Nothing is deleted,** not on a device and not at the server, by us or by what we built.

## Open, for the owner

1. **A browser whose records have a lock of their own cannot add Google.** That was so before. The lock would have to be opened on the way back from Google, and no page asks for it there. Now it is said in words, and the records stay. Proposed: build that one touch when somebody is found who needs it. The engine can do it already (`keys.test.ts`, "from before Google goes on").
2. **An older account on a new device.** At the older address the version online still lets somebody in there. With the next release nobody new comes in at that address ([249](249-the-deep-look.md)), and with this one there is no page for it at all. Their records stay at our server, locked, and their key still fits. A device that is in goes on. Proposed: leave it so, and put the page back for somebody who writes to us.
3. **Somebody with one browser and no second way in, at the older address.** They can go on there. A key on paper can no longer be made there, and there is no button of Google's. If that browser is cleared, nobody opens their records again. Until the next release such a key still lets a new device in there; from then on no page takes it (question 2), so a key made now would be a promise that we do not keep. The page tells them not to clear the browser. Proposed: before this goes online, ask whether anybody is there. If somebody is, build the way from that address to Google first. The same for a device that came in with a key that nobody confirmed and is now the only one left: it goes on, and can let in nobody.

## Weighed

| | Why not |
| --- | --- |
| Take the gate for an old lock out too | About 40 lines less. Such an account could then not show what it sealed or forget everything, on its own device |
| Refuse older keys at the server | Accounts that have one would end there, and groups need the same calls |
| Leave all of it, switched off | Each change to signing in had to be thought through four times, and tested so |

## The four questions

- **What new can be read, by whom?** Nothing. The list of the other ways in, which the person's own devices always held, is shown to them again.
- **Who could misuse it?** Somebody at an open browser, as before. Fewer steps are there to try: no page lets another device in or makes a key that outlives the visit.
- **What stops them?** What did before: each change of who may open the records needs the lock, and every step that could is tried at a shut one. What an older version or a changed page still sends is judged by the server and by each device, and not by our pages.
- **When that fails?** Every device names who came and who asked, for two weeks, in the bell and under "Your devices".

**What would change our mind:** somebody who has no Google account and wants in, or Google closing its road. Then a way in of our own has to be built anew, and not this one put back.

Held by: `packages/engine/test/keys.test.ts` "from before Google goes on", "every step about keys that could change who opens the records", "a device that came in with a key nobody confirmed", "only while a key of Google", "the answer about the key on paper", "one tap on any of them ends it"
Held by: `apps/web/e2e/one-way.spec.ts` "by a way in from before Google", "at another address of ours"
Held by: `apps/web/e2e/two/two.spec.ts` "an account from before Google goes on", "an older version asks for a new key on paper", "whoever comes with an older account to a new device"
Held by: `apps/web/e2e/world/google-way.spec.ts` "records from before Google stay"
