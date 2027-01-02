# 278: Somebody who is not in the group yet

Holds in part: once it is switched on, a link waits for a day ([279](279-an-invite-waits-for-a-day.md)), and whoever comes in by it is let in with one tap and not after six digits ([280](280-one-tap-lets-in.md)). Who is asked for the milk goes by the very device that was let in, as before.

**1 January 2027, after the owner's sentence "Add milk to family group for my sister",** which ended in "I am not sure which one you mean". It goes with [212](212-sharing-between-people.md), [228](228-the-ai-hears-of-no-group.md) and [238](238-each-person-has-a-key-in-a-group.md).

## The choice

**What is certain is done, and what is missing is said, with the way on beside it.** The milk goes to the group. Then, in this order:

1. Somebody in the group is called so: they are asked for it.
2. Others are in the group: who it is is asked, once, with "She is not in it yet" beside their names.
3. Nobody else is there: "She is not in Family yet.", with "Invite her". That opens the page of the group that makes the link. Vidura writes to nobody.

Whoever then comes in by **that** link, after the six digits, is asked for the milk and is called "sister" on this person's devices alone. What is kept for it stands on the device that made the link, and hangs on the very device that was let in, so nobody else who comes in is asked.

- A named group that is none of theirs is asked about. In no group at all, it is a task of their own, with "Make a group".
- "She" and "he" only where the person's own word says so ("my sister"). A bare name stays a name.
- What the AI takes for a change to something on record, and names nothing there, is about the group when it says so itself. Before, the phone looked among the person's own things, found nothing and gave up. This is what we think happened to the owner; the turn itself was not at hand.

## The four questions

- **What new can be read, by whom.** Whoever comes in by the link sees that they are asked. Nothing of the name or the thing stands in the link. Nothing more goes to the AI: that somebody is missing in a group, or that there is no group, stays out of the next request. Every answer about a group is marked as one, and that mark decides, not its words.
- **Who could misuse it.** Somebody else who answers the link. The six digits and the lock before the page stand as they were.
- **What stops the rest.** A medicine, a sum of money or a secret still goes to no group, also when it is for one person.
- **When it fails.** The thing stands in the group, asked of nobody, and everybody there sees it.

## Weighed

- **Change the AI's instructions,** so that it gives the group and the person each time. Not needed for this, and it would want a paid test first.
- **Hold the milk back until she is in.** Then a question nobody answers would lose it.
- **Ask anybody who comes in next whether they are the sister.** One question more, and mostly for the wrong person.

## What it does not solve

The link is good for ten minutes and only while its page is open. Somebody who opens it in the evening does not get in, and is told why. A link that waits longer is the owner's to decide.

**What would change our mind:** people who say "for Amma" and do not mean that Amma is to be asked. Today "A gift for Amma" asks nobody, because the thing names her itself; "Milk" for Amma does ask her, with Undo.

Held by: `packages/engine/test/shelf-not-in.test.ts` "understood as", "from the sentence to the sister who has the milk", "somebody who comes in by another link", "with others in the group", "without a group it is a task", "neither the name of a group"; `packages/assistant/test/shelf-said.test.ts` "a thing for one person", "nobody is"; `apps/web/e2e/world/groups-not-in.spec.ts` "comes in by it", "lets nobody in".

## Not checked

What the real AI answers to the sentence (`s19` in `evals/road/more.jsonl`). Real phones, and the real Google in between.
