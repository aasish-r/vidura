# 289: Who Amma is, and Notes is heard

2 January 2027 · the team For others · the owner: "It should have created a task in the family group on amma's name." And: "Vidura should have asked me who is Amma and mapped it to Divya in the family group." And: "No need to keep notes page private."

**What happened.** "Create a task to mom to prepare tea" was never called a request to somebody in the instructions, so it became a task of one's own. "Ask Amma" was understood, but in the group she is called Divya. The phone found no Amma and made a task of one's own without a word. "Ask Divya" worked.

## The choice

1. **Who somebody is, is asked once:** "Who is Amma?", with the people of the groups, "She is not in a group yet" and "Nobody here". What was asked for waits, and is then done. With several groups one button says both who and where.
2. **The answer is kept on the person's own record** (`callWords`), and the record of the group says which member that is (`on_…`). So every later sentence finds the same person, also one about money. Amma, mom, mother and my mother are one without asking again; sisters and uncles can be several and are not. It can be changed in the group and on the page of that person, and the Undo of the answer takes it back.
3. **One group shared with that person: it goes there,** and they are asked by name. This changes [212](212-sharing-between-people.md), by which a person was no group in a group of three or more. Several: it is asked which, unless the sentence or the page names it. Telling somebody something ("tell Arjun that ...") stays as it was: there the others would read what was meant for one.
4. **"Nobody here" and "not yet" hold while the same people are in.** With somebody new it is asked again.
5. **Nothing lands on somebody's own list.** It stands in the group, and is theirs once they take it.
6. **The bar on Notes goes to the AI** like every other ([288](288-what-is-on-the-screen-goes-along.md)). In doubt, in another language, without a connection or an answer, and with more than 1,000 characters it is a note as it stands. Where the AI only asks back it is a note until the answer, and what comes of the answer takes its place. What is written in the note itself stays.

## The four questions

- **What new can be read, and by whom.** The AI: what is said on Notes. Of the names nothing: what somebody is called goes under the same sign as their name, and "mom" goes as it was typed, as before. That somebody is in a group is still told to nobody.
- **Who could misuse it.** Somebody who joins a group under the name Amma. They are not taken for the Amma of whoever has said who that is.
- **What stops them.** The link is made by it alone: a name that only looks the same joins nobody, also not a friend called Divya on one's own record.
- **When it fails.** The thing stands in a group that both share, with its Undo.

**Not built.** Two people on one's own record who turn out to be one are not put together. A day said with "add milk to our list" still does not go along; with "ask Amma" it does.

**What would change our mind.** People who ask one person for something that the rest of the group should not read.

Held by: `packages/engine/test/shelf-who.test.ts` "every word for her leads there", "Undo takes back both", "several groups with her", "she is not in a group yet", "without a group", "a friend who has the same name"; `packages/assistant/test/shelf-said.test.ts` "Ask Kiran to take the milk"; `packages/engine/test/on-screen.test.ts` "on Notes", "the AI only asks"; `apps/web/e2e/notes-kept.spec.ts` "the AI only asks back", "the page is left at once"
