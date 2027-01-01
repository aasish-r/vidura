# 192 The rules are written shorter in the finished files

Holds in part: there are no nine languages of danger words in an opening any more, which was the reason; the build still shortens the files, see [226](226-one-road.md) and [214](214-english-only-for-now.md).

**Chosen:** the build writes each piece that the rules repeat once, and a sign that no rule uses in its place (`apps/web/tools/short.ts`). The sources stay as they are.

**Why:** every opening reads the rules for danger, for limits and for secrets, and none of the rules for danger may come later (the lead). With the table of what the care page is opened by, an opening was 1,555 KB of 1,480. The rules are long expressions made of the same few pieces.

| | Before | After |
| --- | --- | --- |
| The first day and a sentence | 1,555 KB | 1,472 KB |
| All that an opening fetches | 1,634 KB | 1,551 KB |

**What it does not do:** once a file has started, the rules take as much memory as before. It is fewer letters to read and one pass to put them back, and no rule less. So a limit that is kept in this way is kept once: the next table needs room of its own.

**Weighed**
- **Fetch some languages later.** Smaller, but somebody in danger would wait for a file, or not be heard without a connection.
- **Fewer words in the table.** Each one is somebody who is not heard.
- **Pack whole files.** Smaller still, and then nothing starts before all of it is unpacked, and nobody can read a finished file.

**What keeps it right:** the build puts every text back together and stops if a letter is different; `apps/web/test/short.test.ts` runs a shortened file beside the plain one; and the tests of the pages run on the finished files. `PLAIN=1` builds without it.

**What would change our mind:** a slow phone that starts later with it than without, or a browser that reads one of the signs in another way.

Held by: `apps/web/test/short.test.ts` "a shortened file holds the same texts and rules as before"
