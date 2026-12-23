# 160: A paper that was not read, and the sentence beside it

**H1, 23 December 2026.** From an invented tester's case: a report is handed over together with "I was tired, so I had some tests done", and the answer is only that the file was kept.

## The choice

1. **Nobody is told only that a file was kept.** When it was not read, that is said, and so is what can be read: "I have kept report.pdf. I could not read what is in it. What I can read is …". A scan is called a picture.
2. **A file and a sentence of one breath belong together.** One breath is three minutes. Whichever comes first, they are joined only when the sentence speaks of a paper, a test or "this", also while the file is still being read. "Lunch 400" leaves it alone: a report is no witness of a lunch. (The keeper's finding: at first any sentence after a file took it.)
3. **The link is a witness on the file** (`from`, `as: 'said'`), as on everything else that a sentence brought. The answer's words about the file are drawn from the records each time, so a sentence that a model reads later still speaks of both.

Held by: `packages/engine/test/beside.test.ts` "a file handed over before a sentence belongs to it"

## Weighed

- *Send the file's name with the sentence from the page.* Exact, but each way in (the bar, a drop, another app) would have to know of it, and the engine's contract grows. Not taken.
- *Write the words about the file into the stored answer.* It would be lost when the sentence is read again. Not taken.

## The four questions

1. **What new can be read, by whom?** Nothing. The file's name is not added to anything that goes to a model.
2. **Who could misuse it?** Somebody who makes a file with a misleading name. It is shown as a name, as before.
3. **What stops them?** The name is never read as a sentence.
4. **When that fails?** The link may join a file to the wrong sentence. The file stays, with an Undo of its own, and nothing is filed because of the link.

A page about danger is shown alone: no file is tied to it or spoken of there.

## What would change our mind

People who find a file under a sentence that had nothing to do with it. Then the file is tied only when the sentence names it, whichever comes first.
