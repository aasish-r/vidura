# 208: A shelf is a second vault: how people share

**DRAFT, S1, 27 December 2026, for [#169](https://github.com/aasish-r/vidura/issues/169).** A design, nothing is built. For a small circle of people who know and trust each other, on Android, with Chrome beside it (the owner, 27 December). The simplest way in which the server cannot read what is shared.

Held by: `packages/sync/test/account.test.ts` "a second vault beside one". It holds the ground this stands on. "Tests" below names what comes with the pieces.

## The choice

**What people share lies in a vault of its own, beside each one's own vault. We call it a shelf.** It is made, locked, copied and forgotten by the code that does this for a person's vault today. The devices of all who share are in it, as a person's phone and laptop are in theirs.

I played this with today's sync code, real keys and the server in memory that our tests use, without changing a line. It stays as a test:

| Played | Came out |
| --- | --- |
| Meera and Arjun each have a vault, and a shelf beside it on the same phone | Arjun sees the shelf and nothing of her vault |
| Both change the same words while apart | Both versions stand on both phones |
| Arjun's tablet, later | Comes in by itself, with the shelf's key from his own vault |
| Kiran comes in, and is taken out | He gets nothing new. The key he knew opens nothing. The others get the new one by themselves |
| Meera forgets a line | It is gone from all of them |
| Every request to the server, searched for the words and for the paper keys | None carries one |

So **the server needs no change**, and the part that is hardest to get right is there and tested.

## Who holds which key

- **Each device has keys of its own for the shelf,** as for the vault. The shelf's key is locked to each of them.
- **The shelf also has a key on paper, which nobody has to write down.** It stands on the shelf and in each person's own vault, and lets their next device in. When somebody is taken out it is replaced.
- Nothing on a shelf leads to anybody's own vault.

## How somebody comes in

As a second device does today, at [the page for linking](../../packages/crypto/src/link.ts):

1. Meera says "Share a list with Arjun". The app asks for her finger, makes the shelf, and shows a code and a link. She shows it or sends it herself.
2. Arjun opens it and reads who asks, what he will see (**everything that is on the shelf already**), and that what stands there may go to the model with stand-ins when one of them asks about it. Nothing happens before his yes.
3. Both see six digits. They compare them, and Meera lets him in.

Both have the app open for this, within ten minutes: in one room, or on the phone. There is no directory, and nobody can be looked up. Saying no does nothing.

To make a shelf the server wants an invite, as for any vault. **For now the owner gives one for each shelf,** and one to each person who has no Vidura yet.

## What the server sees more than today

One more vault: how many devices are in it, when each came and went, how many boxes of what size from which device. It cannot read a word, a name, or that it is a shelf. **It could work out who shares with whom,** because the same phone asks for both vaults at the same moment. We write no such thing down. This has to be said in [server.md](../server.md) and on the privacy page. In the count of people a shelf would count as one more, unless its invite says that it is none.

## How a shared thing is stored

- **In a store of its own for each shelf.** The pages show both together. In one common store a change from Arjun could write over a record of Meera's own. I tried that, and it does.
- **An older version** never opens the shelf. In a person's own vault it finds one record more, a `group` with the shelf's name and key, marked `format: 2`. It leaves that alone and says that a newer Vidura wrote it ([064](064-a-record-nobody-can-read.md)). Search, export, logs and models never get the key, as with `locked`.
- **Sharing something that is mine already makes a copy** with these fields and no other: `role`, `name`, `text`, `state`, `due`, `minutes`, `holder`. Never the sentence, where it came from, earlier wordings, or what goal it serves. `Store.wire()`, written for this long ago, hands over all of that, so it is not used.
- **Where I file it,** Work or Personal, stands in my own vault, on the `group` record.
- **From whom a line comes** is known from the device it came from. Each person writes once on the shelf which devices are theirs, and the name they want.
- **Text from others is data:** never an order, a rule or something Vidura knows about me.

## A question to a model

It takes along what the asking person can see, by the same lists and with the same stand-ins as today, and nothing from a shelf they are not on.

## When something ends

| What | What happens | What Vidura says |
| --- | --- | --- |
| **A thing is taken back** | It goes from the shelf, and from the others at their next look | What they have read, they have read |
| **Somebody is taken out** | All their devices and the shelf's paper key go in one step, and the key changes. Anybody on the shelf can do it | To the others who did it. To the one who goes: nothing new comes, and what was there stays with you to read |
| **Somebody leaves** | Their devices say so, stop, and drop the keys. The next device of somebody else takes them out | The same |
| **A phone is lost** | Taken out of the person's own vault, as today, and of each shelf with it, with a new paper key there | On which shelf it is not done yet |
| **All devices are lost** | The person's passkey or paper key opens their vault, and in it lies the key of each shelf | |
| **"Forget everything"** | They leave each shelf. The last one there deletes it | What the others have stays with them |

## The first piece: two people, one list, and notes

"Add milk to our list." "I'll take the milk." "Tell Arjun the bins go out on Monday." "Who has the car papers?" The answer says who wrote it, and when.

- Add, change, tick, take, give back, take back, leave, take out, a lost phone.
- Drawn already: People, TasksShared. Shared stands beside Work and Personal, and each shared thing shows with whom. News stands in the bell and buzzes nobody.
- **News comes when the app is open.** The phone's look in the background has no network, so the app must not promise more.
- **Not on a shelf yet:** medicines and health, money, sealed facts, files, places, reminders. A sentence that would put them there is told so.

Built in this order, behind a switch that is off:
1. The engine keeps a second vault: its keys, its store, coming in, leaving.
2. The sentences and the list of fields.
3. The pages. This is the largest part, because each has to read more than one store.

More than two people need nothing new underneath, only the words and pages for it. Then tasks with a day and comments (Shared, GroupTask).

## The one line about security

What can be read by somebody new is what is on the shelf, by those who are on it. A stranger with the link has other digits; somebody with the open phone needs the finger; the server has no key. If the digits are not compared, whoever opened the link first is in, and everybody sees them in the list.

## Tests

1. The table at the top. It is there.
2. Any change from a shelf, also a made-up one, leaves every record outside it as it was.
3. A record with every field there is: only the seven leave the vault.
4. The version online and the new one share one vault: the older one rings as before and spoils nothing.
5. No key and no word of a shelf in a log, an error, a search, or another's model request.
6. Two real phones: coming in, writing apart, a lost phone, leaving.

## Weighed

| | For | Against |
| --- | --- | --- |
| **A second vault** *(chosen)* | Built and tested. The server stays as it is | Whoever is in has the same rights as all others. Every device is in the list, not every person |
| Keys for each person, every line signed (`packages/crypto/src/shared.ts`) | Holds also among people who do not trust each other | A new kind of store on the server, a new way in, and five gaps to close first. **It stays where it is, unused.** Its signed list is the one a vault has too, so that part we use |
| One person lets the other into their own vault | Nothing to build | Everything would be open |

## For later, written down and not solved

- **Somebody on the shelf who means harm.** They can write in another's name with a changed app and the server's help, take others out, or delete all. Then lines need signatures, and roles.
- **A newcomer reads what was written before them.** For a circle that changes, a set of people would have to stay as it began.
- **The two are not at their phones together.** An invite that waits for days, with the digits compared later.
- **Inviting without the owner.**
- **Words of others and the model:** a yes of each person for their own words.
- **Hiding from the server who shares with whom.**
- **A record kept for somebody, a goal together, and asking the other first** (LogFor, Approve, Kept, SharedAsk).
- News while the app is closed. Reminders for each other. Files. iPhone.

## What would change our mind

Strangers coming in, or a circle in which somebody has to be kept from doing something: then the first two points come before anything else. Pages that open noticeably slower with a second store.

## Not checked

The engine with two vaults, and how much slower an opening is. Two real phones. Whether a family finds the six digits easy. Nobody but me has read this yet.
