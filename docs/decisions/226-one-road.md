# Only the AI reads what a person says

**27 December 2026, by the owner's order (#192): "Remove all the rules and simplify the code. I want the app to be exclusively powered by AI not by regexes."**

## The choice

One request, the job `act`, understands a sentence whole. It gets the sentence, the day and the hour, and what is on record: medicines with their hours, open things, goals and counts, how people are related, and the last half hour. It gives back finished acts in a fixed form. Code checks the form, does the sums, writes the records and shows them with Undo. **Nothing reads the sentence a second time, and no pattern overrules the model.** Everything about a medicine that rings goes onto a card, and nothing of it is on record before "Right".

A mistake is mended in the instructions, in what the model is given, in the form of the acts, or by the choice of model.

## What stays without a model

1. Passwords and card numbers stop a sentence on the device. People and places on record, addresses, long numbers and very large sums go under signs.
2. A short English list opens the help page when no model can be reached.
3. The server keeps its limits.

## What the form asks for

- **Paid back** is a kind of its own (`back`) on `receive` and `spend`, and `apart` is money for something else. Without either, only the very sum that is open settles a debt. The answer says what is still open.
- **A share of a bill** says `share`, and names its bill. A `lend` or `receive` beside a `spend` that says nothing is asked about, and the bill is on record meanwhile. The bill stays one payment.
- **What is certain is written, also when one part has to be asked.**
- **No act goes without a word** (1 January 2027). What is neither done nor asked nor answered beside something else is named: "I have not done this yet: weigh “Dinner out”. Say it by itself." Beside a question of the AI it waits, because the sentence is read once more with the answer. Of two things to forget the first goes as ever and the second is asked behind it, and each question has its own answer. Hours for some days alone become the usual ones, and the answer says so. Held by: `packages/engine/test/two-in-one.test.ts` "beside each other one", "of two things to forget", "ruled out is not asked", "the usual ones now".
- **The end of a medicine:** `day` is the first day without it, `until` the last one with a dose. The device works out the day between.
- **"We" and "my friend"** (31 December 2026, asked of the real AI): "We both had ours" is their own dose, and who else had theirs is asked and never guessed. "My friend" is nobody on record, also when one person there is a friend. A question beside a dose is put; it was lost, because a medicine asks on its card and a dose has none.

- **What is said on the page of a plan** (31 December 2026, asked of the real AI): the AI hears that a plan is looked at, before the words that asked for it. A yes to it is `choice` with "this plan", `go` and `answers`. Longer days come as `plan_week` with a length or as `work_hours` with an end, and both change only the picture. The app goes by the form of the acts, and the same sentence elsewhere is what it always was. Held by: `packages/engine/test/look-told.test.ts` "keeps it like the button", `packages/engine/test/look-told.test.ts` "the usual hours are what they were".

- **Something that went wrong** (1 January 2027, asked of the real AI): `help` with the word `fault` says that Vidura did not do as it should, and the device looks up what happened. With "should I take it now?" in the same sentence the AI gives both, and the pharmacist is said first. A question beside a doubt about a dose is put, as beside a dose. Held by: `packages/engine/test/one-road.test.ts` "the pharmacist comes first", `packages/engine/test/one-road.test.ts` "which ones is asked when the AI asks it".

Held by: `packages/engine/test/one-road.test.ts` "settles the debt", "is one payment", "does not hold up", "does not ring on the 4th", "who else had theirs", "who is on no record".

## Weighed

- **Rules first, the model for the rest, as until now.** It reads simple sentences without a connection. But each mend was a pattern for one sentence, and 188 files had to agree with each other. Turned down by the owner.
- **The model reads, and rules look over its answer.** That catches some mistakes and makes others, and nobody can say afterwards why something was filed. Turned down with the first.
- **Only the model.** Chosen. Without a connection, or for whoever says no to the AI, words are only kept, and everything can still be filled in by hand.

## What it costs

More leaves the device with each sentence than before. The owner said yes to that on 27 December, with the table on #192 before them. The privacy page and "What leaves" say it in plain words.

## What would change our mind

Silent harm with a medicine, or plain danger missed, on sentences nobody mended for, that no better model and no better form takes away.

Held by: `packages/engine/test/one-road.test.ts` "the acts are carried out as they stand", `packages/engine/test/one-road.test.ts` "whatever verb points at a medicine", `packages/engine/test/one-road.test.ts` "what is under the lock never leaves", `packages/engine/test/one-road.test.ts` "danger still opens the page"
