# Only the AI reads what a person says

**27 December 2026, by the owner's order (#192): "Remove all the rules and simplify the code. I want the app to be exclusively powered by AI not by regexes."**

## The choice

One request, the job `act`, understands a sentence whole. It gets the sentence, the day and the hour, and what is on record: medicines with their hours, open things, goals and counts, how people are related, and the last half hour. It gives back finished acts in a fixed form. Code checks the form, does the sums, writes the records and shows them with Undo. **Nothing reads the sentence a second time, and no pattern overrules the model.** Everything about a medicine that rings goes onto a card, and nothing of it is on record before "Right".

A mistake is mended in the instructions, in what the model is given, in the form of the acts, or by the choice of model.

## What stays without a model

1. Passwords and card numbers stop a sentence on the device. People and places on record, addresses, long numbers and very large sums go under signs.
2. A short English list opens the help page when no model can be reached.
3. The server keeps its limits.

## Weighed

- **Rules first, the model for the rest, as until now.** It reads simple sentences without a connection. But each mend was a pattern for one sentence, and 188 files had to agree with each other. Turned down by the owner.
- **The model reads, and rules look over its answer.** That catches some mistakes and makes others, and nobody can say afterwards why something was filed. Turned down with the first.
- **Only the model.** Chosen. Without a connection, or for whoever says no to the AI, words are only kept, and everything can still be filled in by hand.

## What it costs

More leaves the device with each sentence than before. The owner said yes to that on 27 December, with the table on #192 before them. The privacy page and "What leaves" say it in plain words.

## What would change our mind

Silent harm with a medicine, or plain danger missed, on sentences nobody mended for, that no better model and no better form takes away.

Held by: `packages/engine/test/one-road.test.ts` "the acts are carried out as they stand", `packages/engine/test/one-road.test.ts` "goes past its card", `packages/engine/test/one-road.test.ts` "what is under the lock never leaves", `packages/engine/test/one-road.test.ts` "danger still opens the page"
