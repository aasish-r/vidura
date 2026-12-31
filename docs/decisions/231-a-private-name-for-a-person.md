# 231: What I call somebody in a group stays with me

**31 December 2026, asked for by the owner:** "assign it to sister", in a group where nobody is called so. It goes on from [212](212-sharing-between-people.md) and [228](228-the-ai-hears-of-no-group.md).

Held by: `packages/engine/test/shelf-say.test.ts` "a name that nobody in the group has", "with nobody else in the group"; `packages/assistant/test/shelf-said.test.ts` "Ask Kiran"; `apps/web/e2e/world/groups.spec.ts` "who that is is asked once"

## The choice

- **A name that nobody in the group has is asked about once:** "Nobody in Flat 402 is called “sister”. Who is it?", with the people there as buttons and "Only mine". The answer asks that person, and is remembered.
- **It is kept in the person's own vault,** as `as_<who>` in their own record of the group. It is not written into the group. The name somebody gave themselves goes on working beside it.
- **It can be changed or taken away** on the page of the group, by a tap on the person.
- **One's own name is asked only where Vidura knows none, and it may stay empty.** Then the others see "Somebody", and each can call that person what they like.

## The four questions

- **What new can be read, by whom.** One more word in one's own locked records. Neither the group nor our server can read it. The AI is sent the sentence as before, and no list of these names.
- **Who could misuse it.** Somebody in the group could call themselves "sister" to be asked in her place. What was set by oneself is looked up as well, so then two fit, and it is asked which one.
- **What stops the rest.** Only the person's own tap or their own answer writes it, and never anything that came from the group.
- **What happens when it fails.** Vidura asks again who is meant. The thing stays in the group and is with nobody.

## Weighed

- **Write the name into the group,** so that all see it. But "sister" is true for one of them only.
- **Link the person in the group to one in "What Vidura knows".** That could bring birthdays and facts together. It is also a way for something private to get into a group, and nobody has asked for it.
- **Guess from what Vidura knows about a sister.** A wrong guess asks the wrong person in front of everybody.

## Not checked

Whether the real AI marks "assign it to sister" as something for a group. The sentence that its instructions may need is proposed on the ticket of the owner's look and not written.
