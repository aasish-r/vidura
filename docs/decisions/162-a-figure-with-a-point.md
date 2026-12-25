# 162: A figure with a point in it, and an older version

**H1, 23 December 2026.** From the architect's proposal 032, which the lead accepted.

**Choice.** Amounts in the records are whole numbers. A value of a lab is written in whole millionths, and **how many digits stand behind the point is a field of its own** (`decimals`), on the line and on each value. Both carry `format: 2`, and the core's `FORMAT` goes to 2. "<0.01", "Trace" and "Non-reactive" stay words and have no effect: they are no point on a line, and never 0.

**Why.** TSH 4.25 written as 425 is shown as "425 mIU/Ls" by a version that knows no point. With the mark that version shows no figure at all, keeps the record, and the bell says that a newer Vidura wrote it.

**The way back.** Raising `FORMAT` would mean that the version before is no way back. So the step before the reports can already **read and show** format 2 and writes none (`build/reads-two`, 9 KB in every opening). Whoever goes back by one step then sees every value. That step itself carries the higher number, so `tools/safe/back.ts` calls its own predecessor no way back; nothing marked exists before the reports are online, so by hand it still is one.

**Weighed**
- *The point in the name of the unit.* No page could forget it. But it is no unit, and an older version would print it. Not taken.
- *The smallest unit, as with paise.* True on every version, and in words that stand on no paper. Not taken.

**Off for now (25 December 2026).** Reading and showing are in; **writing is switched off** (`labs` in the engine's `Options`). While it is off a report is kept as a file like any other, a value that is told goes its usual way, and no record gets the mark. A page on `localhost` may ask for it with `?labs`: that is for the page tests. To switch it on: every version in use has to read format 2 first, then `labs` is set in `apps/web/src/start.ts`, and "Hand over a statement or a picture" says that a lab report may be handed over too.

Held by: `packages/engine/test/lab-older.test.ts` "an older version shows no figure of a report"
Held by: `packages/engine/test/lab.test.ts` "no page shows a figure without its point"

**The four questions.** 1. New to read: nothing. 2. and 3. Nobody gains anything by it. 4. When a page forgets to hand `decimals` over, a figure is a million times too large. That cannot be overlooked, and the test above looks at every page for it.

**What would change our mind.** A value that needs more than six places. Then the field says more, and nothing else changes.
Held by: `packages/engine/test/reads-two.test.ts` "what a later version wrote about a report"
Held by: `packages/engine/test/lab.test.ts` "switched off, a report is kept like any other file"
