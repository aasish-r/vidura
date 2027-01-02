# 279: An invite into a group waits for a day

Holds in part: the two need not compare the six digits any more. One tap of whoever invited lets the other one in, and the digits are a check for whoever wants it ([283](283-one-tap-lets-in.md), 2 January 2027). Two notes carry more than is said here: the first answer has the name beside the fingerprint, and the link says which group it leads to.

**The Day link team, 2 January 2027.** The owner was asked "Should group invite links work for one day instead of ten minutes, with the six-digit check unchanged?" and said "Yes". It changes one step of [212](212-sharing-between-people.md), "How somebody comes in". **Built and switched off** (`DAY_LINK` in `packages/sync/src/day-link.ts`) until the release before it is out.

## The choice

**The link waits for 24 hours, for one person, and nobody has to have Vidura open for it.** The invited person says yes when they read the message. The phone of whoever invited answers the next time it is open, and then the other phone shows the six digits. Both compare them and both say yes, as before. Until then nobody is in the group and nothing of it can be read.

- **24 hours from the moment the link is made, with every step in it.** A link of nine in the morning is over at nine the next morning, also when somebody has answered it.
- **One link for a group at a time.** The page shows the one that waits, until when, "Take it back" and "Make a new link and end this one". Closing the page changes nothing.
- **The first who answers has it.** Anybody after that reads that it was used.
- **The inviter hears in the bell and on the page of the group that somebody answered.** The page says to compare by voice or face to face and never in the chat.
- **Linking one's own next device stays at ten minutes,** and the server refuses it a day.

## Does a longer wait weaken the exchange?

The five notes, the six digits and what these are made of are the same ([link.ts](../../packages/crypto/src/link.ts)). The exchange as built does not need both to be there at once. It needs that nobody shows their part before the other is bound, and that nobody changes theirs afterwards. With everything in one page's memory that came by itself. Over a day it has to be kept:

1. **The newcomer's answer is a fingerprint of their keys.** The keys themselves follow only when the inviter's number is there, and that number is kept on the disk first.
2. **The inviter's number comes only after the newcomer's fingerprint is on the disk.** One link takes one answer, for good.
3. **Any device of the inviter can answer,** because the link lies in their own locked vault with a key that is not in the link. The number is made from that key and the very fingerprint it answers (`answerTo`). So two devices at once give the same number, a restart gives the same one, and another fingerprint would need another number.
4. **What is kept outlasts a power cut** before the next note leaves (`firmly` in `packages/engine/src/sql.ts`). Elsewhere such a cut may undo the last step, and costs nothing there.
5. **Whatever does not fit ends the link,** on all devices of the inviter. Whoever was invited answers a link once on a device, and never again after a no or after coming in.
6. **The end of the day is told by the server's hour and by the device's own clock,** whichever is first. And whether the link still waits is asked once more directly before somebody is let in.

| Asked | Answer |
| --- | --- |
| What lies on the server for a day? | Up to five notes, locked with the secret of the link: which group, a fingerprint, a number, and public keys. Not the key behind the number, and no key of the group |
| Somebody has the link and later the server's data? | They can read those notes, and the digits. Neither opens the group: its key is locked to the newcomer's own keys, which never left their device |
| Can digits be guessed offline? | No. The keys are fixed by a fingerprint before the number is known, so there is nothing left to try |
| Do the secrets survive a restart? | Only in the locked file of the device, where its keys for a group lay already, and in the inviter's own vault |
| Replays? | Each note belongs to one link and one place in it, and the digits are made of all four |

**What is not quite as before, said plainly.** Somebody who holds the link *and* runs our server has one try in a million for each link. If several devices of the inviter are open in that day and the server keeps them from hearing of each other, each of them gives one such try: two in a million for two devices, three for three. A second device on which the newcomer answers adds to it in the same way. That follows from "another device may answer", with any design. As soon as the devices hear of each other, the link ends. Before, such a server could have the person make a new link by breaking the old one off, and had one more try with each.

**The cost that the owner said yes to:** the link lies in a chat for a day, so somebody else who reads that chat has longer to answer first. Then only comparing the digits keeps them out.

## The four questions

- **What new can be read, and by whom.** By our server nothing of a new kind: that there is a mailbox, when its notes came and how large they are, for a day and not for ten minutes, and now and then that a device looks into it. It does not write down which group a mailbox belongs to. The privacy page names no ten minutes and stays as it is.
- **Who could misuse it.** Somebody who reads the chat. Somebody holding an open phone. Somebody who wants to fill the server.
- **What stops them.** The digits. The lock, which is asked for before the link is shown, and again before somebody is let in when more than ten minutes have gone by. Ten such links a day for one group, and some 7 KB for the notes of each.
- **When that fails.** Without a connection nothing is lost and nothing is let in. Taken back without one, the link is over on that device at once, and elsewhere when it is heard. After a day every device refuses it, also if the server keeps it or tells another hour. Whoever takes it back reads whether somebody had been let in by it before, or that this cannot be said without a connection.

**Where the link lies meanwhile.** Somebody who is not signed in goes to Google first, and for that the link waits in the locked drawer of the page for ten minutes as before ([244](244-the-door-is-open.md)). Whoever needs longer opens it from the message again.

## Weighed

| | Why not |
| --- | --- |
| Only the device that made the link may answer | One try and not two. But a link made on the laptop would wait for the laptop, and the owner asked that any device may do it |
| A promise of the inviter's number in the link, shown afterwards | Two devices that do not know of each other would show the same number for two answers, and the second could be made to fit. Much worse |
| The day begins anew when somebody answers | Kinder to two people who are seldom there, and it is two days. The owner said one |
| The server keeps which group a mailbox belongs to, and ends the old one itself | One more thing that it knows. The device does it |
| Longer digits, or a word | The owner kept the six |

## What would change our mind

People whose links end between the answer and the digits: then the day should begin anew with the answer, which the owner decides. Groups of people who do not know each other.

Held by: `packages/engine/test/shelf-day.test.ts` "made in the morning", "another device of the inviter", "both devices of the inviter answer at once", "the first who answers has the link", "taken back", "after a day it is over", "shows another answer after the first", "the number that answers is not in the link", "whoever was invited keeps to", "an entry of somebody else", "on the other side ends it too", "without a connection", "stopped after any request", "nobody comes in without a tap", "a power cut does not undo it", "says the same hour for ever", "while a yes is on its way", "one device answers a link once", "a yes and then a no", "taking it back says what is so"; `packages/engine/test/shelf-day-pages.test.ts` "the lock is asked for again", "were shown two answers"; `workers/vault/test/day.workerd.test.ts` "leaves no row behind"; `apps/web/e2e/world/groups-day.spec.ts` "made in the morning", "after a day the link opens nothing"

## Not checked

Two real phones and the real Google in between. Safari. A real power cut: that the file is asked to be firm is tested, and not what a phone's storage makes of it. A device whose own clock is moved by hours in that day ends the link too early or up to that much too late.
