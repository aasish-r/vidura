# 070 The line that says what is online is out of date, and nothing notices

**When: now, before the next version goes online. Size: five minutes for the line, an hour for the look.** For the lead (the line) and whoever holds `workers/online.ts` (the look).

**What is wrong.** Two tests let the app that is online and ours share one life: `beside-online.test.ts` and `saved-by-online.test.ts`. Which commit that is, they read from one line in `docs/going-online.md`. Since 09:26 UTC on 25 December 28761d12 is online. **The line still names b28c0db2, of 23 December,** 322 commits earlier. Whoever puts a version online has to remember the line, and this time it was forgotten.

**Proof**

- Both addresses answer with `x-vidura-version: 28761d1`. The line on `main` 9b0ed48b says b28c0db2.
- **It hides a fault.** I planted one in ours: a mark that something was done (`did`) no longer holds against a plan from another device. One line in `core/src/schema.ts`, thrown away. The test "in any order", which rolls random lives:

| The line names | Lives played | Noticed |
| --- | --- | --- |
| b28c0db2, as today | 520, in four runs | **never** |
| 28761d12, as is true | up to 520, in four runs | three runs of four, after 5 and 34 lives in the two long ones |

The reason: b28c0db2 does not know `did` and `lasts`, so the test lets such records off, on purpose. That exception should have ended this morning.

- **With the right line `main` cb64013b is green** in both files. So nothing is broken today. The exception ends by itself: "what is known not to hold" is left out, because the version online knows these fields.

**What it costs to leave it.** Ten teams join `main` today, without a second reader. These two tests are what stands between a change of a record and a phone that has yesterday's app, and they look at an app that nobody has.

**The smallest change**

1. The line: `28761d1214c26af1363ca67323476be61eeee35e` (25 December).
2. So that nobody has to remember it: `online.ts --day` already runs once a day, and a red run is a mail. One look more: does the commit in the line begin with what the vault answers? Tried against the real address, eight lines, no key needed. With today's line: "28761d1 answers, and docs/going-online.md names b28c0db." With the right one: it fits.
3. The same look at the start of a deployment, so that no second version goes out over a line that is still wrong.

**Left open.** The line holds one commit, and a phone app carries its own files: `going-online.md` says itself that it can be older for days. With testers, the line should be able to name two, what the page is and the oldest app that a tester still has, and the tests play against both. Not before there is such an app.

**To bring along:** a case for the look in `online.unit.test.ts`. **Not tried:** the look inside the workflow.

**The four questions:** nothing new is read, kept or sent. The address already tells everybody which version it runs.
