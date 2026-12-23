# 154. The pages an opening does not need are fetched when one is opened

Held by: `packages/engine/test/further.test.ts` "the file is no part of an opening"; `packages/engine/test/further.test.ts` "a page of it is drawn when the file is there"; `packages/engine/test/further.test.ts` "when it does not come"; `apps/web/test/sqlite.test.ts` "what is left gives what the whole one gives"

**Choice.** What draws Week, Track, a line's own page and You is a file of its own in the engine, `further.ts` (53 KB). The engine fetches it when the first of these pages is opened, and draws the page as soon as it is there. The day, a sentence and its answer, a thing to do, the bell, a note, and the list of what the phone may read stay in every opening.

**Weighed**

1. **All of it at every opening, as it was.** No page waits. But every phone reads the code of every page before the first day is drawn, and the limit was reached.
2. **A file for each page.** The smallest first page. Track, a line's page and You share most of their parts, so four files would hold them four times, or bring a fifth.
3. **One file for all of them.** Taken. After the first of these pages none waits again.

**What it does.** The engine before the first day went from 631 to 581 KB, and what an opening fetches in all from 1,451 to 1,401. Whoever has left the page before the file comes gets nothing drawn. When it does not come, the page is told, as when it cannot be drawn, and the next page tries again. The service worker keeps the file with the others, for a day with no connection.

**Two more by the same measure**

- What looks things up in the records (`look-up.ts`, 10 KB) comes when a question about them is asked. When it does not come, the sentence is kept and read again later.
- SQLite hands over each of its 277 functions a second time, under a name that nobody uses. The build leaves those out, 14 KB, and stops when one of them is used after all (`apps/web/tools/sqlite.ts`).

With them the engine before the first day is 557 KB, and an opening 1,379.

**What would change our mind.** A first look at Track or Week that feels slow on a small phone. Then the file is fetched in the quiet after the first day is drawn, and only not counted before it.
