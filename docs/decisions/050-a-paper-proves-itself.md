# 050 · A paper proves itself, or it is not read

**Choice.** A statement is filed only when its own numbers add up: each line moves the running balance to the next one printed, a card's lines lead from the old total to the new one, an app's lines reach its printed totals. If they do not, Vidura says she could not read it. She never files "most of it". Reading is done on the device with pdf.js, which gives words and places; our code finds the columns.

**Weighed**
- *A template for each bank.* Exact, until the bank moves a column. Many banks, no samples, and nobody to keep them up to date.
- *A model reads the page.* Handles any shape, but the whole statement would leave the device, and a wrong digit looks like a right one.
- *Header words, then arithmetic (chosen).* New banks work unseen, and a misread column fails the sum instead of becoming an entry.

**What comes with it**
- pdf.js (`pdfjs-dist`, Apache-2.0) is a large dependency, about 515 KB compressed. It is loaded when a file is opened and never before. It runs on a thread that can be ended, because a small file can unpack into a huge one.
- Everything after that is done on the same thread and under the same clock: joining the words into rows, reading the lines, proving the sums and looking for damage. The engine waits and can end it. It is written down before a shared paper is read that it was begun. One that was begun and not ended is not read by itself again: it stays a file, and the bell says so.
- **Its question costs nothing to show.** The bell asks for it at every change and every minute, so it is kept until the answers or the records change, and it is worked out without laying one line beside one payment. A tick with any paper waiting stays under 100 ms. A paper is counted before it asks: one that holds more than a change can carry asks nothing, because an endless question is worse than a refusal.
- Sums prove amounts and not days. So the days are checked on their own: none after today, all inside the printed period, in one direction, thirteen months at most. Whether 03/04 is April or March is settled by the whole paper, or asked. The packed parts of a PDF carry a checksum. If it is wrong, the paper is read but nothing is filed without asking, because some programs write a wrong one on a good file.
- A paper printed without an opening balance cannot prove its first line. That line is counted as unread and said so. Held by: `packages/engine/test/papers.test.ts` "a line of a paper that could not be proved"
- A payment app's paper without totals proves nothing, so it may only explain payments that share a reference with the bank.
- **"Take out" removes what statements brought, all of them together** ([issue 186](https://github.com/aasish-r/vidura/issues/186)). A paper is written as one change with its own record in it, so the stamps say which field a paper wrote. What only a paper knew goes; what somebody said or changed, or a mail told, stays, with the values from before the paper where the history still has them. One Undo brings it back, and a statement can be handed over again. It stands under "What Vidura reads" and on no other page ([256](256-take-out-stands-only-in-the-settings.md)). Held by: `packages/engine/test/statement-out.test.ts` "What Vidura reads says from which statement and from when to when, and "Take out" leaves the records as they were before"
- Pictures of statements are refused. There is no text in them to check.

**What would change our mind.** Real statements from the first people: if more than one in five from common banks comes back "unread", we add hints for that bank to the country pack, as data.
