# The architect: state

**22 December 2026, third round** (10:15 to 10:28 UTC). The two questions the lead gave: the joined pages, and a bad day from end to end.

## Read

`trial/next` d3f6d25 (everything that is finished, on one branch) · `trial/keys` 649a008 · `build/first` 3b03cc5 · `build/what-went` dd6bf37 · `build/ui-frame` 98712e0 · `main` 65d038a · `teams` 7c67690 · the board from 08:22 to 10:22 UTC · the titles of the open issues, 9 to 38. Models looked at: 22 December, in the first round.

## The eight goals

1. **One thing said takes its place in a minute: at risk, better.** Payments that were said are filed now. By the board: 72 of 90 sentences that nobody had tuned on were read right (80 in 100), against 98 in 100 of known ones. The first visit on a real iPhone is still not measured.
2. **Three records carry everything: holds.** No new kind in what I read.
3. **Their life stays theirs: better.** What was sent is written down before it goes (007 is built). The security review keeps its own findings.
4. **Nothing that can hurt: at risk.** Wrong sums said in Hindi words are with V4. New: after a release that changes the tables, going back to the version before locks everybody out (012).
5. **Calm: at risk.** A page that we broke is empty and says nothing (011). Of the drawings I judged none.
6. **The right model for each job: holds, better.** A prompt or a model changes in the relay alone (003 is built). Each answer names the model that wrote it. The rules that mend the model are still not marked (010, later).
7. **Cloudflare from end to end: holds by its shape.** I saw no trial on the live service.
8. **Version 0 that can grow: better, one thing at risk.** 002, 004 and 008 are in `trial/next`. The saved life (issue 9) waits for the commit of the first testers, as agreed. At risk: a mended version does not reach a person who only reloads (011).

## Proposals

| | When | State |
| --- | --- | --- |
| 001 A life saved by the first release | before testers | issue 9, last on purpose |
| 002 A record says who can read it | now | in `trial/next` |
| 003 A better prompt does not shut out older apps | before testers | in `trial/next` |
| 004 Copying that stopped can start again | before testers | in `trial/next` |
| 005 Try Opus 5.6 on the two that speak | later | issue 13, two rounds done, the readers' marks are in |
| 006 A payment that was said is filed | now | in `trial/next` |
| 007 What was sent is always written down | now | in `trial/next` |
| 008 A later field of a person's own words | now | in `trial/next` |
| 009 What came back is kept | before testers | in `trial/next` |
| 010 Rules that mend the model | later | issue 23 has the sentences, the table is later |
| [011](proposals/011-a-broken-page-says-so.md) A page we broke says so, and "Try again" brings the mended one | **now** | new |
| [012](proposals/012-going-back-can-lock-people-out.md) Going back can lock people out | **now**, one page | new |
| [013](proposals/013-a-fault-of-ours-leaves-a-trace.md) A fault of ours leaves a trace, and the app says its version | before testers | new |

"In `trial/next`" means that I found the code there. I did not repeat my own trials on it.

## Looked at and found good

- **Adding a page.** I added a place to the contract and let the compiler speak: it names three files (`routes.ts`, `copy.ts`, `app.tsx`), and the build stops at a page that only says it is not built. Two things it does not ask for: which of the four words the page belongs to (`wordOf`) and where Back leads (`parentOf`). Left out, no word is marked and Back leads to today, in silence. The page has to be put into the lists of pictures by hand.
- **The borders.** `trial/next` has a test that reads the table in `docs/architecture.md` and holds every import against it. It need not be done by hand any more.
- **A ring with a later field.** An older app refuses it as false, and decision 086 says so: a new field comes with a new `v`, and then the app asks to be updated.
- **A page for bad days** exists before the first bad day (S1).

**One hint and no proposal, for U2:** an open form or an Undo cannot pass to the next record on a page whose address has an `id` (`Screen` in `app.tsx`). A page with a day, an answer or a subject in its address does not get that by itself. #31 was one of these and was mended in the week alone. I found no second case that does harm today.

## Not looked at

Pictures against the drawings. A real phone, and the Android app on a bad day. What `weigh` and `recall` write, checked as in 010. `build/measure`, `build/ear`, `build/voice-models` and `build/relay-warm` beyond the board. The whole test suites on any branch. Going back with the other three numbers of 012.

## Next time

1. `trial/next` or `build/first` once it is joined: 007 and 009 tried again on it, and the 51 sentences of 010.
2. The checks on what `weigh` and `recall` write.
3. Languages: after `build/ear`, how many places one touches to add one, and whether names and number words are folded in one way or in several.
4. Decisions whose reason has gone: 040 against 041, and the rules made for Haiku.
