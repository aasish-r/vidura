# 218: A closed phone looks at its groups, and rings for whoever is asked by name

**V4, 27 December 2026, for [#169](https://github.com/aasish-r/vidura/issues/169).** It goes on from [212](212-sharing-between-people.md). It goes with the switch of groups (`packages/engine/src/shelves-on.ts`), on since 27 December 2026. While that says no, the list that the phone gets is empty and nothing looks.

Held by: `packages/engine/test/news.test.ts` "hears that it was asked by name", "nothing older and nothing newer", "writes nothing, names nobody", "say nothing and stop nothing", "ends the looking"; `packages/engine/test/shelf-say.test.ts` "one person is asked by name"

That the privacy page says it before groups are switched on: `apps/web/test/privacy.test.ts` "groups are not switched on before the page says". Who is asked is understood as [228](228-the-ai-hears-of-no-group.md) says.

The Kotlin half is held by `LookTest.kt`, and on a real Android by `OnTheEmulatorTest.kt` (`aClosedPhoneSaysThatOneWasAskedByName_alsoWhenItIsLocked`), with seven planted faults in `apps/android/breaks.mjs`.

## What the person gets

- **"Ask Neha to take the gas bill."** All in the group see it. It stays "no one yet" until she takes it. Her answer, or anybody taking it, ends the asking.
- **Her phone says "Something new in Flat 402"** within an hour or two, also when the app is closed. An unlocked phone adds "You were asked to take something". Neither says who, nor what. A tap opens the group.
- **Nothing else rings.** Something added to a list is there when she looks.
- **The switch is Android's own:** a kind of notice called "When somebody in a group asks you". No setting of ours.

## How

Every 30 minutes at best, with a connection and a battery that is not low, Android starts a small piece of Kotlin. It asks our server for each group whether there is a row after the last one the app saw. Mostly there is none, and it ends there. If there is one, our own code opens the boxes in Android's small JavaScript engine, which has no network and no files, and answers with yes or no. A look that fails changes nothing.

**What a look costs** is on [#169](https://github.com/aasish-r/vidura/issues/169). **How often Android lets a phone look that lies still, off its charger,** for five hours (an emulated phone, Android 17, asked for every 15 minutes, 27 December):

| How often the app is used, in Android's classes | A look came |
| --- | --- |
| active, or used most days | every 27 to 33 minutes, ten in five hours |
| used now and then | the same for four hours, and then none until the end |
| used rarely | about once an hour |
| the same with an alarm in place of the ordinary way | once in five hours |

So 30 minutes is what one gets, asking more often brings nothing, and the notice comes within the hour or two that is promised above. A real phone and its battery are not measured.

## What lies on the phone for it

For each group: the token of this device's session, which only reads; the key of today for this group's boxes; the number of the last row; the person's id there; the ready line. It lies in one file under a key of the phone's hardware.

**That key also works while the phone is locked.** Otherwise nothing could be said on a locked screen, where it is needed. The person's own records stay behind the key that wants an unlocked phone.

## The four questions

- **What new can be read, by whom.** By somebody who takes a locked phone apart and gets past its hardware: what is written in these groups until the key changes, and nothing of the person's own records. The server learns that this phone asks, also at night, and for which groups at the same moment.
- **Who could misuse it.** Somebody in a group can make a phone ring by asking again and again. One group has one notice at a time, and at most one ring for each look.
- **What stops the rest.** A token alone writes and deletes nothing. The key opens boxes of today's key alone: when somebody is taken out the key changes, and the phone waits for the app. It goes to our own address and follows no detour. What others wrote never reaches Kotlin, only whether it asks.
- **What happens when it fails.** Nothing rings, and it stands in the group when the app is opened.

**No new package, no new permission, no change at the server.**

## Weighed

| | For | Against |
| --- | --- | --- |
| **The phone looks by itself** *(chosen, as the lead ordered)* | The server learns nothing but that it asked | It comes late, and Android decides how late |
| The server sends a push through Google | At once | Google learns when somebody in a group writes, and the server has to know whom to wake |
| Only "something is new", without the group's key | Less lies on the phone | It would ring for every pint of milk, or never |
| Alarms that Android lets through in its sleep | More even at night | They wake the phone each time, also for nothing |

**The name of the field** is `meant`. The design said `asked`, which is a number in the records of places already.

## What it does not do

- It rings nobody on an iPhone, and nobody in a browser that has no page of ours open. **An open page** that nobody is looking at says "Something new in Flat 402" since 28 December (`asking` in `packages/phone/src/web.ts`): it hears of it anyway, so nobody learns more. Held by: `packages/phone/test/phone.test.ts` "asked by name in a group, an open page".
- **To wake a closed browser** the one who asks would have to hand our server a locked notice for it, in the group's vault, as [187](187-a-browser-that-is-closed-rings.md) does in one's own. The calls for that are there. But that browser's address at its maker would then lie in the group's vault and in the person's own, so our server could join the two for good, and it would learn who in a group asks whom, and when. Google would learn when that person is asked. So it is not built, and it is the owner's to decide.
- When another device folds a group's log in exactly these minutes, or somebody was taken out, the asking is not heard until the app is opened.
- A phone on which the app has not been opened for weeks gets no network for this from Android at all.

**What would change our mind:** if people miss what they were asked, or the measuring on a real phone shows a cost that somebody would notice.
