# 025 "Nothing was changed" is true, also when the disk is gone

**When: before the first testers. Size: half a day, most of it the test in a browser. For whoever has the worker and the store (U2), with a word to V4 for `build/quick4`.**

**What is wrong.** When something cannot be written down, `change()` in `packages/engine/src/host.ts` promises that memory goes back to what the disk holds. It does that by reading the whole disk again (`reload`). If that reading fails too, the half-made change stays in memory. The engine goes on with it as if it were true, and nobody is told.

**Proof.** The example life at `trial/next` 9e1ea0b8, and the same on `build/meet` 93cfb688. After a good opening, the disk refuses both to read and to write. Then it works again.

| | The answer | On the page | On the disk |
| --- | --- | --- | --- |
| Tick a task | "I could not write that down. Nothing was changed." | **done** | open |
| Forget a note | the same | **gone** | there |
| *The disk is back.* "Buy milk" | filed, as always | task done, note gone | **task open, note there** |

So the page and the disk stay apart until the next start, also when everything works again. Then the tick is undone and the note is back. `Status.trouble` stays empty all the time. If only the *writing* fails, everything is right, and `host.test.ts` holds that. Nobody tests both.

By reading, and not tried: "Taken" on a tablet goes the same way. The page would say taken, and the next start would not know of it.

**How likely.** Not known. I found no report that says when a browser takes such files away from a page that is open. I would not wait for one: it is the moment in which somebody relies on that sentence.

**`build/quick4` adds a second way there, a very narrow one.** It reads the old half of the history later, so a reading after the opening can fail where none could before. With one damaged line in the old history (made by hand, 6,000 records) the app opens, and the failure in `ready` is swallowed. After that "undo" never works, and a forgotten note is gone from the page after "Nothing was changed"; two sentences later it is gone from the disk too. Before `quick4` such a life did not open and said so. A damaged *page* of the file is met at the opening on both. The rest of `quick4` I found good.

**The smallest change.** The worker already knows how to let go of the file and open it again, with the right words meanwhile. It only has to be told. I tried it on `trial/next`, eight lines, and threw it away:

1. `host.ts`: when `reload` fails, the engine marks itself as adrift. It draws nothing more, writes nothing more, and calls `lost()`.
2. `worker.ts`: `lost` is `letGo`. The round ends and the next one opens the file again.
3. For `quick4`: if the old half fails three times in `ready`, `lost()` as well. And a forget fetches the old half before it changes anything.

With 1 and 2 the note stayed and nothing was written from the wrong memory. Types and 899 tests of the engine, the core and syncing were green.

**A test:** the disk refuses everything after the opening; what is drawn never differs from what is on it. **A break:** `reload` fails and nobody is told.

**Not checked.** The worker's half, in a browser. Whether the file can be closed when it does not answer. Point 3. What becomes of a sentence that is said just then: it ends in an error, and I did not look whether its words go back into the bar.
