# 143: "Nothing was changed" is true, also when the disk is gone

**O1, 23 December 2026.** The architect's proposal 025, points 1 to 3, ordered by the lead.

**The choice.** When a change cannot be written, memory goes back to what the disk holds. When the disk cannot be read either, nobody knows what memory holds, so the engine is over: it draws nothing, writes nothing and tells its worker. The worker closes the file and opens it again. Meanwhile the pages stand as they were drawn, and what is asked waits. After a second and a half the page says "I could not open your records just now. They are safe where they are."

Two things belong to it:

- **The old half of the history** is fetched after the first day. If that fails three times, the engine lets go as well. The next opening then reads everything at once. Either that works, or the page says that the records are here and cannot be opened, as it did before the history came in two halves. Without this a single damaged line would open and close the app for ever.
- **To forget something** fetches the old half first, before anything is changed.

**Weighed.** *Undo the change in memory without the disk:* every kind of change would need its way back, and one that is wrong is found by nobody. *Take a copy of memory before each change:* seconds with fifty thousand records. *Show an error and go on:* that is what was wrong.

**What it costs.** Whoever has one damaged line in their old history sees their day, and a few seconds later that the records cannot be opened.

**What would change our mind.** A real report of a damaged line. Then it is worth a way to open the records without it.

Held by: `packages/engine/test/adrift.test.ts` "the disk is gone at any moment"; `packages/engine/test/adrift.test.ts` "when only the writing fails"; `packages/engine/e2e/forget.mjs` "the files are taken away from an open page"; `packages/engine/test/counting.test.ts` "a yes that cannot be written is no yes"

In `forget.mjs` it is the case "the files are taken away from an open page", in Chromium and WebKit. `counting.test.ts` holds it for a yes and for a line to the makers, where the same words were untrue. Eleven breaks.
