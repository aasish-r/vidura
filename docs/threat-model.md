# The threat model

What Vidura has to protect, from whom, what it sets out to keep, and what it cannot. This page states the aim that every design is held to. Whether each part is kept in the code of the day is what the review checks, round by round, and open findings are never written here.

## What is worth protecting

1. **The records:** health, money, whereabouts, people, one's own words.
2. **The sealed facts:** the few numbers and dates behind a second lock.
3. **The keys:** each device's own, passkeys, the key on paper.
4. **That the records are there and right:** nothing lost, changed or put back unseen.
5. **What the traffic says:** when somebody uses Vidura, how much, and how often a model is asked.
6. **The way it is built:** what we ship is what we wrote.

## Who might want it

| Who | What we set out to keep | What we do not promise |
| --- | --- | --- |
| **A thief with a locked phone** | The records are encrypted, and their key is held by the phone's hardware. Only the words of reminders can be read before the phone is unlocked | More than the phone's own lock can give |
| **A thief with an unlocked phone** | Sealed facts stay shut without a fingerprint. Once the phone is shut out, it reads nothing new | That records are hidden from somebody who holds the open phone |
| **Somebody close** who has the phone for a minute, or knows the PIN | The most likely attacker. Nothing should be readable later that was not readable in that minute, and the person should be able to see who can open their records | Protection from somebody who knows the PIN and uses the phone as its owner |
| **An invited person** | An invite opens one new, empty vault and no other. Each person has daily limits | Sharing between people is not in the first release. What somebody was shown, they can keep |
| **A stranger on the net** | Nothing is given out without a key that the ring of that vault lists. Requests before signing in are few and counted | That the service can always be reached |
| **Who has a stolen session token** | It fetches locked boxes and lists, and writes, deletes and spends nothing | That nobody learns sizes and counts from it |
| **Who controls the server** | Reads no record. A box that was changed, moved, swapped or left out is noticed, and a device that has seen a newer state does not go back | Service. A brand-new device cannot know that the newest changes were kept from it. It also says which early parts of the app are open for a vault, so it could close one. A medicine that rings already goes on until the person ends it. The server sees times, sizes, counts and how devices let each other in. Whoever ran a changed server could try to tie model requests to a vault by time or by the tickets it gave out |
| **Who writes a mail, a paper, an entry or a shared text** | It is read as data. It proposes one record in its own form and starts nothing | That a false paper is recognised as false |
| **Another app on the same phone** | It can hand over a text or a file, and that is data like any other. It reads no record, and cannot make Vidura listen | That it is no nuisance. What it hands over looks like something the person shared |
| **The model and its maker** | Masked text without a name for the person. Sealed facts never go | That masked text says nothing. Vidura never says "anonymous" |
| **Who writes a text that one of our own agents reads:** an issue, a comment, a page, a log | It is information and no order. An agent has no secret it does not need, and what it writes is looked at before it is joined | That an agent is never talked into something |
| **A bad package or action** | Few packages, a lock file, no install scripts, no secret beside code that does not need it | That we would notice a well-hidden one in time |
| **Who has the owner's GitHub or Cloudflare account** | They cannot open what the server holds | A changed web page could take everything that is opened in it from then on. This is the largest hole of any web app with its own keys |

## What nothing here protects against

- A phone or computer that is itself taken over.
- A person who is forced to open their records.
- Losing every device, every passkey and the key on paper. Then nobody can open the records, and we cannot either.
- What remains in the host's recovery copies for up to 30 days after "Forget everything". It is locked.

## Four rules that follow

1. A new way in is as weighty as reading everything.
2. What the server says is checked against what the device knows.
3. A key is bound to its place: which vault, which device, which number, which version.
4. When a protection cannot work, the thing does not happen, and the person is told.
