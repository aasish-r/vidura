---
name: done-means-used
description: Check that a finished feature can really be used, from the tap of a person to its effect, before calling it done, closing its issue or telling the owner. Use when closing a task, joining work of several teams, putting a version online, connecting a new address or service, or when somebody says "it does nothing". Also holds what the owner's corrections taught about working together.
---

# Done means used

Each part here was built, tested and green, and did nothing for the person it was made for:

| What was built | What was missing | What would have shown it |
| --- | --- | --- |
| Encrypted files in a bucket, with a full set of tests | The app never called it. Files stayed on one device | Hand over a file, then look into the real bucket: it was empty |
| A box to reply on a ticket | The reply was saved, and nobody was told | Write a reply as the owner, and wait for the answer |
| A second web address | The AI service accepted sign-ins only from the first | Make a new account at the new address and ask one question |
| "Track my health" | It listed examples and began nothing | Say the sentence a new person says, and look at Track |

## Before you say done

1. **Name the person's first tap or sentence, and the last thing that must be true.** Not a function: "she opens the report on her other phone".
2. **Look for the caller.** Search for each new entry point outside its own tests. (In Vidura `npm run lines` does it, by names: `tools/safe/called.ts`.) No caller in the app means not done, or switched off on purpose: then say so in the issue.
3. **Walk it in the running app** with invented records, as a new account and at every address it is offered. Look at the far end itself (the bucket, the other device, the notice on the phone), not at the message on the screen.
4. **Go on after the first effect.** The walk does not end at "saved" or at Undo. For everything that can be kept: the next day tick it off, drop it, move it, ask about it, find it again.
5. **Leave it without an answer.** Where it asks or shows something first, put the phone away and move the clock past the day that was said. What stands there, what rings, and does anything say that it still waits?
6. **Walk it once on an empty app.** The example life has everything. Ask of each record the feature reads: who writes it for a real person? Give the feature one test that begins with nothing.
7. **Look for the silence.** Where nothing can be done, the person is told what was not done and what works instead. "Kept" alone is not an answer.
8. **Say what is not checked**, in the issue and to the owner. Then close the issue.

## What the owner's corrections taught

- **A sentence that went wrong becomes a test, word for word**, with a few neighbours of it: other order, other language, short form.
- **One question at a time, and none whose answer was just given.**
- **Finished work goes to `main` at once.** 325 branches had grown because every join waited for a reader. While nobody uses the product, a mistake in a join costs less than work that lies about.
- **The owner reads the board, not the code.** Plain words: what is new, what it means, what comes next. A question to the owner stands alone, with your recommendation.
- **A reply gets an answer** in the place where it was written, by the team that does the work.
- **What only the owner can do comes as one list with exact steps**, once, when all of it is known.
- **Privacy must not make it hard to use.** If the safe way takes more steps, look for another safe way first.
- **Heavy work runs on cloud machines.** If they lack something, mend their setup first.

## When many join at once

- Runs on `main` must not be cut off by the next push (`cancel-in-progress` names the branch).
- A limit that is nearly used up stops everybody at the same line. Lend some room with a date to give it back, measured on a real phone, instead of letting ten teams cut in ten places.
- A test that fails while it tidies up after itself says nothing about the app. Let the tidying fail quietly.
