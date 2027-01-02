# 280: One tap lets somebody into a group

**The Let in team, 2 January 2027.** The owner asked: "Do we need the code comparison logic? Link to invite to group is not secure enough?" The lead said what the six digits add: they show that whoever opened the link is really the person meant. Asked whether one tap should take the place of comparing, with the digits kept as a check for whoever wants it, the owner said: "Yes, use the 'Let her in' tap". It changes the last step of [279](279-an-invite-waits-for-a-day.md) and [212](212-sharing-between-people.md). **Built and switched off,** with the same switch as 279 (`DAY_LINK` in `packages/sync/src/day-link.ts`). Links of ten minutes, which are all there is while it is off, keep their digits. **Not in `main` yet:** the look for safety left something for the lead to decide first. It is not described here.

## The choice

1. Asha opens the link, signs in, types the name Meera knows, and taps "Join". That is Asha's yes, and nobody asks for another one.
2. Meera reads **"Somebody opened your link as “Asha”"** and taps "Let Asha in" or "Do not let Asha in". Before the tap nobody is in the group, and nothing of it can be read.
3. The page says that the name was typed by whoever opened the link and proves nothing. Where somebody in the group has that name already, or one that looks the same, it says so.
4. "Check it is really Asha" opens the six digits, on both phones, for whoever wants them. If they differ, the link ends.
5. A no ends the link on all of Meera's devices. Asha reads that it was a no, or that the day went by, or that somebody else had used the link, and what to do. That stands in Asha's list and bell until it was read, for a week at the most.
6. Beside "Asha is in Family now" stands "Take Asha out again", on the page of the invite and for a day on the page of the group.

## The accepted risk, in plain words

**Somebody else who has the link, opens it first and types the right name can be let in by mistake.** They see everything that stands in that group until they are taken out, and what they have read they have read. Taking them out changes the group's key, so nothing that comes later can be read. The owner knows this and accepts it. A link that lies in a chat of several people is the likeliest way to it. Whoever wants to rule it out compares the digits before the tap.

## How the tap lets in exactly those keys

- **The name travels with the first answer.** That note was a fingerprint of the newcomer's keys alone. Now it is the fingerprint and the name, always of one length, locked with the secret of the link. So Meera can tap in the evening while Asha's phone is closed.
- **The tap names that note whole.** The page sends back which answer it showed, and the device lets in only the keys that fit its fingerprint. One link takes one answer, so nobody can come in by a tap that was meant for somebody else. In its first moment on the page the button does nothing, because the finger may have been on its way to something else.
- **The tap is kept** in Meera's own vault until Asha's keys are there. Then any device of Meera's carries it out, without asking again. A no on any device, a new link or the end of the day takes it away.
- **A yes and a no in the same moment:** the last place in the mailbox is written once. Whichever of Meera's devices writes there first counts, and the other one says what is so.
- **Whoever was in already does not come in by a link.** Somebody with the link and the server could put the entry of a member in the newcomer's place. Then nobody is told that “Asha” came in, and no button offers to take out somebody else.
- **A name is letters, digits and the few signs that names have,** 40 at the most, without anything that cannot be seen. One of more than two words keeps its quotation marks on the buttons too, so that it cannot go on with the sentence.
- **The link says which group it leads to,** by a fingerprint. Comparing the digits also kept Asha from being led into a group of somebody else's. Without the comparing, this does it.
- The keys, the numbers and what the digits are made of are as in 279.

## The four questions

- **What new can be read, and by whom.** Our server: nothing new. The name passes it earlier than before, locked with the secret of the link, which it does not have, and its length does not show. Whoever holds the link *and* reads the server's notes could read that name.
- **Who could misuse it.** Somebody who has the link. Somebody holding an open phone. The server, alone or with the link.
- **What stops them.** The server alone: it has no secret of the link and can only lose notes. Somebody with the link: the tap of a person, who is told that the name proves nothing; the digits, for whoever wants them. Somebody with the link and the server: the same, and no other group and no other keys can be put in the place of the right ones afterwards. Somebody holding the phone: the lock, asked for before the tap when more than ten minutes have gone by.
- **When that fails.** They are in that one group, and nowhere else, until they are taken out.

## The hours of the change

| Who | What happens |
| --- | --- |
| New app, old server | The server refuses a link for a day, and the page says that no link could be made. So the server goes online first |
| Old app, new server | As before, with links of ten minutes |
| An old app or an open page of before opens a link of the new one | Both there at once: it works, and the page says that no name was given. Otherwise the old app stops after ten minutes as it always did. Nobody is in, the inviter's page says that somebody opened the link, and a new one can be made there |
| The new app opens a link of an old one | As before, with the six digits |
| One's own second device has the old app | It shows nothing of the invite, and cannot answer it |

## Weighed

| | Why not |
| --- | --- |
| The tap only once the keys are there | Asha would have to open Vidura a second time before Meera could even read the name |
| Show the keys with the first answer | One round less. But then whoever holds the link and the server could try numbers until the digits fit, and the check would be worth nothing |
| Let the digits go altogether | They are what remains for whoever wants to be sure |
| A yes by itself when the name is the expected one | A name proves nothing |
| The newcomer confirms once more after the tap | One more time to open the app, for a yes that was given already |

## What would change our mind

Somebody let in by mistake in earnest. Groups of people who do not know each other. Then the check should stand before the tap again.

Held by: `packages/engine/test/shelf-day.test.ts` "nobody comes in without a tap", "before the tap nothing of the group", "the tap in the evening", "others in their place end the link", "an entry of somebody who is in already", "is over with a no on any device", "at the same moment, which have not heard", "a no that is done, and a yes", "the link leads into one group", "the name goes with the first answer", "taken out by the device that came", "hears of it once", "an app of the version before"; `packages/engine/test/shelf-day-pages.test.ts` "what stands on the pages", "both are there at once", "a tap for somebody else", "a name that looks like one", "leads to what has become of it", "the lock is asked for again"; `apps/web/e2e/world/groups-day.spec.ts` "made in the morning", "both there at once"

## Not checked

Two real phones, the real Google in between, Safari, and how names in scripts from right to left are drawn on real devices. An app of the version before was played by the code it uses for a link of ten minutes, and not by a released app. Letters that look alike are compared for the easy cases only.
