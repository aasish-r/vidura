# 288: What is on the screen goes along with the sentence

2 January 2027 · the team Own words · the owner: "Basically what I want is that things on the screen also should be context to AI not just past messages."

**What happened.** A question about a payment stood under the bell. "I think this is a loan I took" was typed below it, and Vidura did not understand what "this" is. Played again: the AI was given the sentence and the lists, and nothing of the page.

## The choice

1. **One place for all pages** (`on-screen.ts`). A page is drawn from an answer of the engine, and that same answer is read for the AI. A place is called as its view is, so a new page has it by itself. Nothing is read off the glass.
2. **What goes:** which page it is, what is open on it, the open questions with their answers, and the lines from the top, each with its id. What a list names already stands there by its id alone. 1,600 characters at most, in the one call that is made anyway.
3. **Only fields that are named in that file are read.** A new field, such as the words of a mail, goes nowhere until somebody puts it there.
4. **A question is answered by its button or by an act.** `answer` with the id of a button does what a tap on it does. A payment that is there and is told to be a loan, a refund, a share, a gift or money paid back is changed (`is` on a deed): its account, sum and day stay, and nothing is written a second time. No new kind of record.
5. **The page helps and never forces.** What was said last wins. A sentence about something else is read as always, and the question stays open.

## The four questions

- **What new can be read, and by whom:** the AI gets what the person is looking at, when they say something there. The owner has said yes to it. Never: what is sealed, the calendar, the words of a mail, apps, devices, groups, what somebody else wrote, and what is not to be brought up. Names that a bank wrote go as signs unless they are everyday words or the sentence says them; the person's own name never goes.
- **Who could misuse it:** somebody whose words stand on a page. They are material, and the instructions say so. What an act does is shown, with Undo.
- **What stops them:** the signs, the form of the acts, the log of what went.
- **When it fails:** the sentence is read as it was before.

**Notes wait for the owner.** What is written on Notes goes to no AI, and the page about privacy promises it. So "delete the last one" is a note there. The way for orders is built and off (`NOTES_HEARD` in `host.ts`): with it, all that is written on Notes would go.

**Not built.** A sentence that waited for a connection is read later without its page. Payments that wait for "which account?" are no records yet, so only the buttons answer that.

**Measured** with 120 saved sentences in the example life: what goes with a sentence became a ninth longer, a fifth at most, and the fixed instructions, which are kept ready, a tenth. Not asked of the real AI.

**What would change our mind.** People who find that Vidura did something to a line that they did not mean.

Held by: `packages/engine/test/on-screen.test.ts` "I think this is a loan", "what else people say of a payment", "a sentence on each page", "nothing goes by looking", "has an end", "Notes: what is written there"
Held by: `apps/web/test/privacy.test.ts` "what somebody is looking at goes along"
