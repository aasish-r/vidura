# 212: A shelf is a second vault: how people share

Holds in part: what one person is asked for goes to the group that both share ([289](289-who-amma-is.md)). Since 2 January 2027 an invite waits for a day and not for ten minutes ([279](279-an-invite-waits-for-a-day.md)), and one tap lets somebody in, with the six digits as a check for whoever wants it ([284](284-one-tap-lets-in.md)).

**S1, 27 December 2026, for [#169](https://github.com/aasish-r/vidura/issues/169).** Accepted by the lead on the same day, for up to eight people in a group and for several groups at once. **Built, with its pages, and switched on on 27 December 2026 by the owner's word** (`packages/engine/src/shelves-on.ts`), before two real phones have tried it. For a small circle of people who know and trust each other, on Android, with Chrome beside it (the owner, 27 December). The simplest way in which the server cannot read what is shared.

Held by: `packages/sync/test/account.test.ts` "a second vault beside one"; `packages/engine/test/shelf.test.ts` "three people share a list", "whoever is taken out gets nothing new", "a second device of the same person", "nothing but the seven fields", "also a made-up one"; `packages/engine/test/shelf-whole.test.ts` "one goes, and those who stay", "at the very same moment", "names whoever came in through them"; `packages/engine/test/shelf-say.test.ts` "everything else is asked", "no group learns of another", "says which group it is from", "makes eight groups by themselves", "only behind the lock", "groups are on"; `packages/assistant/test/shelf-said.test.ts` "done as it stands, and without a group"

## The choice

**What people share lies in a vault of its own, beside each one's own vault. We call it a shelf here; on screen it is a group.** Each group is a shelf of its own, also one for two people. It is made, locked, copied and forgotten by the code that does this for a person's vault today. The devices of all who share are in it, as a person's phone and laptop are in theirs.

I played this with today's sync code, real keys and the server in memory that our tests use, without changing a line. It stays as a test:

| Played | Came out |
| --- | --- |
| Meera and Arjun each have a vault, and a shelf beside it on the same phone | Arjun sees the shelf and nothing of her vault |
| Both change the same words while apart | Both versions stand on both phones |
| Arjun's tablet, later | Comes in by itself, with the shelf's key from his own vault |
| Kiran comes in, and is taken out | He gets nothing new. The key he knew opens nothing. The others get the new one by themselves |
| Meera forgets a line | It is gone from all of them |
| Every request to the server, searched for the words and for the paper keys | None carries one |

So the part that is hardest to get right is there and tested, and the server needed one small thing (below).

## Who holds which key

- **Each device has keys of its own for the shelf,** as for the vault. The shelf's key is locked to each of them.
- **The shelf also has a key on paper, which nobody has to write down.** It stands on the shelf and in each person's own vault, and lets their next device in. When somebody is taken out it is replaced.
- **Devices and that one key on paper hold the key of a group, and nothing else does** (2 January 2027). The server and every device go by it. Before somebody is taken out, the page names whoever came in through them and stays.
- Nothing on a shelf leads to anybody's own vault.

## How somebody comes in

As a second device does today, at [the page for linking](../../packages/crypto/src/link.ts):

1. Meera says "Share a list with Arjun". The app asks for her finger, makes the shelf, and shows a code and a link. She shows it or sends it herself.
2. Arjun opens it and reads who asks, what he will see (**everything that is on the shelf already**), and that what stands there may go to the model with stand-ins when one of them asks about it. Nothing happens before his yes.
3. Both see six digits. They compare them, and Meera lets him in.

Both have the app open for this, within ten minutes: in one room, or on the phone. There is no directory, and nobody can be looked up. Saying no does nothing.

The sentence under the digits: "This makes sure that Arjun gets in, and not somebody else who got the link by mistake."

**Whoever is in makes groups by themselves.** Their own vault gives an invite for one more, good for a day: eight in all, and with each month that goes by one more. A stranger needed the owner's invite before anything, until 31 December 2026 ([244](244-the-door-is-open.md)); whoever is new without one makes two groups in the first week. A vault that was made this way is marked from its first moment as shared: it makes none itself, or eight would make eight more each; it asks no model, or each group would be another day's allowance; it holds 10 MB and not 100; it is counted as nobody.

## What the server sees more than today

One more vault, and that several people share it: how many devices are in it, when each came and went, how many boxes of what size from which device. Beside a person's own vault: how many groups they have made lately, and not which. It cannot read a word, a name, or who is in it. **It could work out who shares with whom, and that somebody is in two groups,** because the same phone asks for all of them at the same moment. We write no such thing down. The privacy page says so.

## Several groups

- **Groups know nothing of each other.** In each a person has another id, other keys and the name they chose there. Whatever goes to one is locked with that one's key alone.
- **The wrong group is the worst mistake, because what was read cannot be taken back.** So the phone decides, by this order, and a model never does:
  1. A group that is named is taken: by its name, by one word of it ("the flat" for "Flat 402"), or by what this person calls it.
  2. A thing that stands in exactly one group is taken there: "I'll take the gas bill".
  3. With one group in all, "our" is that one.
  4. Everything else is asked, with the groups as buttons in the order of their list, and "Only mine". Not the most likely one, and not the last one. Until the answer nothing is shared.
- **A person is no group.** "Tell Arjun" is taken only for the group of just the two, and only where he is in no other. Elsewhere others would read it too.
- **An answer says which group it is from,** and names each when two know something.
- **What I call a group is mine:** "By home I mean Parents" stays in my own vault.
- **One thing lives in one group.** In a second it is a copy, and Vidura says so.
- **Leaving one touches no other.**
- **Asked from a plan** (2 January 2027, `ask-along.ts`): while days away are looked at, somebody in a group can be asked for what stands at home on them. Nothing goes before the plan is kept. Then the name of the thing goes, with its day and hour, and neither the plan nor the reason. The Undo of the plan takes it back; what somebody has taken by then stays with them, and that is said. Several people or groups: the person chooses. None: no button.

## How a shared thing is stored

- **In a store of its own for each shelf.** The pages show both together. In one common store a change from Arjun could write over a record of Meera's own. I tried that, and it does.
- **An older version** never opens the shelf. In a person's own vault it finds one record more, `shelf:…`, of the kind that already stands there for devices and browsers that ring. No page shows those, and what it does not know in them it keeps. (The first draft marked it with a higher `format`. That would have made every phone build its search anew, for nothing.)
- **Sharing something that is mine already makes a copy** with these fields and no other: `role`, `name`, `text`, `state`, `due`, `minutes`, `holder`. Never the sentence, where it came from, earlier wordings, or what goal it serves. `Store.wire()`, written for this long ago, handed over all of that, so it was not used, and left on 1 January 2027.
- **Where I file it,** Work or Personal, will stand in my own vault, on that record. It comes with the pages.
- **A field of one's own record of a group is named after a device or a person, and is written under a name that other devices take** (`wellNamed` in `shelf.ts`, 31 December 2026). Until then a group made in a browser never came to its maker's other devices: the id of a browser begins with `~`, no field may be named so, and with the change that nobody took went the key of the group. A group from before gets a new key once. `packages/engine/test/shelf-browser.test.ts` holds it, with whole engines on both sides.
- **From whom a line comes** is known from the device it came from. Each person says on the shelf which devices are theirs, and the name they want, with a key of their own: [238](238-each-person-has-a-key-in-a-group.md).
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

## The first piece: up to eight people, several groups, a list and notes in each

"Add milk to our list." "I'll take the milk." "Tell Arjun the bins go out on Monday." "Who has the car papers?" The answer says who wrote it, and when.

- Add, change, tick, take, give back, take back, leave, take out, a lost phone.
- Drawn already: People, TasksShared. Shared stands beside Work and Personal, and each shared thing shows with whom. News stands in the bell and buzzes nobody.
- **News comes when the app is open.** The one exception came afterwards: whoever is asked by name is told also while it is closed ([218](218-a-closed-phone-looks-at-its-groups.md)).
- **Not in a group yet:** medicines and health, sums of money and accounts, sealed facts, files, places, reminders. A sentence that would put them there is told so. "The gas bill is due on Friday" is a thing to do and goes.
- ~~Read by the phone alone, in English and Hindi, without a model.~~ Since only the AI reads what people say, it says that a sentence is for others, and the phone finds for whom: [228](228-the-ai-hears-of-no-group.md).

Built in this order, behind a switch that is off:
1. The engine keeps several shelves beside the vault: keys, store, coming in, leaving. **Done.**
2. The sentences and the list of fields. **Done.**
3. The pages, by the drawings on `pictures/groups-2026-12-27` (a folder on the branch `kept/for-later`). They wait.

Then tasks with a day and comments (Shared, GroupTask).

## The one line about security

What can be read by somebody new is what is on the shelf, by those who are on it. A stranger with the link has other digits; somebody with the open phone needs the finger; the server has no key. If the digits are not compared, whoever opened the link first is in, and everybody sees them in the list.

## Tests

There, and named at the top: the table, whole engines with sentences, a made-up change, the seven fields, several groups. **Before the switch:** the version online and the new one share one life; two real phones, coming in, writing apart, a lost one, leaving.

## What it costs

One laptop core, the engine alone, own time, five groups of 300 things each, beside 5,000 records of one's own (26 and 27 December's machines swing by a fifth):

| | Without groups | With five |
| --- | --- | --- |
| Until the day is drawn | 43 ms | 30 to 36 |
| Everything that opens after it | 21 ms | 77 |
| The first sentence | 55 ms | 80 |
| Each after it | 50 ms | 52 |
| A sentence about a group | | 42 |
| Files that every opening fetches | 1,633 KB | 1,636 KB |

So the first page waits for nothing. Behind it each group is some 11 ms more, most of it reading its keys, one group after the other with room between them. **That is more than a tenth of the work of an opening.** A slow phone may need six times as long, which nobody has measured.

## News while the app is closed

**Built since, as [218](218-a-closed-phone-looks-at-its-groups.md) says; the field is `meant` there and not `asked`.** What stood here before: it is the next piece after this one (the owner, 27 December): the phone looks at its groups now and then, **rings only when somebody asks me by name**, and a locked screen says "Something new in Flat 402" and never what. **What the first piece leaves room for:** the phone needs two steps, and each asks for a little more. *To say that something is new* it needs, for each group, the token that only reads, the number of the newest box it has seen, and the group's name, all put into the phone's own keystore by the open app. No key of the group is among them. The vault answers that question today (`pull` with nothing to fetch). *To ring for one name* it has to know what a line says, and the server must not. So it needs the group's present key as well, for reading alone, and it gets a new one only when the app is open, because the key changes when somebody is taken out. Until then it knows that something is new and rings for nobody. A line that is meant for one person gets a field of its own, `asked`, with that person's id in this group (`who:…`). It is not `holder`: being asked is no yes, and the thing stays "no one yet" until they take it. An app of today keeps a field it does not know when it ticks or changes the line, and shows the line without it.

- **New then:** a small client in Kotlin, the place in the keystore, a notice with its switch, and an end to all of it when somebody leaves or is taken out.
- **What it shows the server:** that this phone asks, also at night, and for which vaults together.
- **To decide then:** whether a group's key may lie outside the web view.

## Weighed

| | For | Against |
| --- | --- | --- |
| **A second vault** *(chosen)* | Built and tested. The server stays as it is | Whoever is in has the same rights as all others. Every device is in the list, not every person |
| Keys for each person, every line signed (`packages/crypto/src/shared.ts`) | Holds also among people who do not trust each other | A new kind of store on the server, a new way in, and five gaps to close first. **It was never used and left on 1 January 2027; its entries of a ring live on in the tests (`packages/crypto/test/makers.ts`), because the rules for them stand on the server.** Its signed list is the one a vault has too, so that part we use |
| One person lets the other into their own vault | Nothing to build | Everything would be open |

## For later, written down and not solved

- **Somebody on the shelf who means harm.** They can write in another's name with a changed app and the server's help, take others out, or delete all. Then lines need signatures, and roles.
- **A newcomer reads what was written before them.** For a circle that changes, a set of people would have to stay as it began.
- ~~**The two are not at their phones together.**~~ An invite that waits for a day: [279](279-an-invite-waits-for-a-day.md).
- ~~**Somebody without Vidura** still needs the owner's invite before they can join.~~ Since [244](244-the-door-is-open.md) the link to a group leads them through signing in and then into the group.
- **Words of others and the model:** a yes of each person for their own words.
- **Hiding from the server who shares with whom.**
- **A record kept for somebody, a goal together, and asking the other first** (LogFor, Approve, Kept, SharedAsk).
- Reminders for each other. Files. iPhone. A share of the day's room and of new devices (24 a day in one group) that is fair between people.

## What would change our mind

Strangers coming in, or a circle in which somebody has to be kept from doing something: then the first two points come before anything else. Pages that open noticeably slower with several groups.

## Not checked

A real phone, slow or not. Two phones that meet over a real connection. The app in a browser with the switch on: what is tested is the engine, with real keys and the server's own code. Whether a family finds the six digits easy. The Hindi has not been read by a native speaker.
