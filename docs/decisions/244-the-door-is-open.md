# 244: Anybody comes in by one link, and everybody can share it

The owner, 31 December 2026: "I need a link which I can share with people which they can join in once they click. Let everyone using the app share/invite people using link. We don't need to keep it strictly by invite only from me." And on the ticket the same evening: the door is open for everyone, each person has a share of the AI for themselves and there is no common limit, and medicines are open for everyone.

This takes the place of the owner's invites as the way in. [190](190-one-switch-in-the-vault.md), [198](198-the-first-page-and-the-invite.md), [211](211-google-is-the-way-in.md) and [212](212-sharing-between-people.md) name it.

## The choice

**One plain link for everybody: the address of the app.** No code and no name stand in it. Whoever opens it reads what Vidura is and what becomes of their records ([198](198-the-first-page-and-the-invite.md); that it is for adults and early stands in the terms since 1 January 2027), signs in with Google and is in.

| Weighed | Why not |
| --- | --- |
| A link of one's own for each person | It would need a new kind of record, and it would be a trail between people: who brought whom |
| Invites as before, made by everybody | The same trail, and one more thing to explain and to run out of |
| Asking the server for a sign from Google that somebody signed in | Then our server would learn which Google account belongs to which records. Today it cannot |

**The switch** is `JOIN` in `workers/vault/wrangler.jsonc`, read in one place (`doorIsOpen`). `open` lets anybody begin; every other word asks for an invite. It is asked once, when records begin, so closing it shuts nobody out, and needs no new version of the app: the page says what the server answered. Invites of the owner work in both positions.

**"Share Vidura" is a row under You,** beside the records and the groups. It opens the phone's own sheet with one sentence and the link, or copies the link where there is no sheet. The first idea was the page about groups, but that is where one lets somebody into one's own things, and the two must not be mixed up. Nothing is counted and nobody hears who came.

**Two devices in one second.** Without an invite nothing holds one person back from beginning twice, and the two would never meet. So a device first leaves a word in the person's own folder at Google; whose word came first begins, and the other waits for its key. The word says when it was left and carries a sign by chance, and nothing about the person or the device. It counts for six minutes, a minute longer than a page may be at it, and after that whoever comes next clears it away. Whoever still waits after half a minute is told to try again in a few minutes, because to begin beside the other would make a second set.

**Records go on in the folder in which they were begun.** When their key could not be put there, the word stays until it can, and the device finds the folder again by its sign.

**The wrong Google account** now begins empty records where it used to be told that there are none. The page after signing in says so, and what to do.

**A link to a group** leads through signing in and then into the group. For that it waits on the device, locked, for the ten minutes that such a link is good.

## What holds a flood back

Our server cannot see whether somebody signed in with Google. So these are the limits, and not Google.

| | Now | Setting |
| --- | --- | --- |
| New people in a day, from one address | 20 | `NEW_FROM_ONE` |
| New people in a day, from one provider's network of newer addresses (the first 48 bits) | 60 | `NEW_FROM_NET` |
| New people in a day, in all | 300 | `NEW_A_DAY` |
| Room of a new one in its first seven days | 20 MB, and 2 groups | `LIMITS` in `protocol.ts` |
| One in which nothing was ever written, after 30 days without a visit | goes | `TIMES.unused` |
| Each person's share of the AI in a day | see the setting | `PERSON_DOLLARS` |
| Brakes, off: less on the first day · one sum for all who are new | off | `FIRST_DOLLARS`, `NEW_DOLLARS` |

Whoever meets the first three reads that they can come tomorrow. A setting that is no number counts as nothing, so a slip closes. The relay's `DAY_DOLLARS` still stops everybody at once when it is a number.

**The share is counted at the person's own vault, and the relay does not learn whose it is.** Each ticket carries a way back to the vault that gave it out, locked with a key of the vault's Worker alone, and each looks different. Before a call the relay hands that over with the most the call can cost, and hears yes or no; afterwards it says what was not needed. So many calls at once cannot take more than there is, and at the end of a day somebody may stop short of their share by the worst price of one call. When the vault does not answer, no model is asked.

**How many tickets somebody gets no longer holds the cost,** so there are many of them, and they go out ten at a time. A page keeps them in memory alone. Fifty of 150 went with each opening before, and after three openings on one day the AI was silent.

Weighed: *counting what each ticket may cost at most when it is given out* would leave people a small part of their share, because most calls cost a fraction of the worst. *One number for each person and day in the ticket* would let the relay see which questions belong together.

## The four questions

- **What new can be read, and by whom?** By our server: how much of the share a person has used today, one number; for whoever began without an invite, the hour of it for a week, which their keys say already; and until midnight UTC a number made from the internet address of whoever begins, with our key and another one each day. By others: nothing. The link says nothing about who sent it.
- **Who could misuse it?** Somebody with a script who begins many; one person who asks without end; somebody who holds a device with a group's link on it.
- **What stops them?** The table above. Each limit is counted in one step, so asking at once does not help. The group's link needs the six digits as before.
- **When that fails?** The places of a day can be full, and then new people wait until tomorrow while all others go on. For the AI there are the two brakes, `DAY_DOLLARS` and the switch, each a setting that needs no new version of the app, and the limit at the provider behind them.

## What would change our mind

More than a few real people who read "come back tomorrow". Records that begin and are never used by the hundred. Then a proof of being a person, which the owner decides on.

The switch, the limits of a day and the smaller room are among the questions that the real server and the one in memory are both asked (`packages/sync/test/suite.ts`).

Held by: `workers/vault/test/open.workerd.test.ts` "only one word opens the door", "the door keeps no address", "goes after thirty days", "stays with one box in it", "only they wait", "leave a part of the day to those who were there before", "ten openings of the app on one day"; `workers/relay/test/share.workerd.test.ts` "whose share is used up", "when the vault does not answer"; `workers/vault/test/open.workerd.test.ts` "a whole network has a limit"; `apps/web/e2e/world/open-door.spec.ts` "from the link on an empty phone", "two devices that begin in the same second", "go on in the folder where they were begun", "the door is closed at the server", "come back tomorrow", "keeps them, without an invite", "through signing in and then into that group", "Share Vidura"
