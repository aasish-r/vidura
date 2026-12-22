# The architect: state

**22 December 2026, sixth round** (16:15 UTC). Three questions: a medicine whose hour is open, on two devices; how #49 is mended, and what an older device makes of it; and whether 014 and 015 hold in the code.

## Read

`trial/next` 4ef57b7 · `build/hours` f106b5f · `build/first-no` 345f4dc · `build/heal` 0f83f0a (40d64f3 came while I read: one test more) · `build/quick2` 8bd292f · `build/records-joined` def5872 · `build/first` 3b03cc5, unchanged · `teams` 7b9e4b9 · the board from 14:00 to 16:24 UTC · issues 45, 48 and 49. Models looked at: 22 December, in an earlier round, nothing newer than what we use.

## The eight goals

1. **One thing said takes its place in a minute: at risk.** The opening is back where it was this morning. But the first two simulated people would not open it again, and one asked for two tablets and got no ring. C2 has it (#50).
2. **Three records carry everything: holds.** The open hour is a part of the answer that a sentence already has, and no new kind.
3. **Their life stays theirs: holds, but for one sentence** on a page that is not joined yet (019). The security review has its own findings.
4. **Nothing that can hurt: at risk.** One tablet can become two a day, and one payment two (020). 014 holds. 017 is open.
5. **Calm: better.** U2's walk past 90 pages is written. I have not looked at the pictures.
6. **The right model for each job: holds.** Nothing new.
7. **Cloudflare from end to end: holds by its shape.** The day of going online is rehearsed, and not done.
8. **Version 0 that can grow: better.** #45 is built and #49 is mended, both not joined. #9 comes last, as agreed.

## Proposals

| | When | State |
| --- | --- | --- |
| 001 A life saved by the first release | before testers | #9, last on purpose. See the note below |
| 002 to 004, 006, 008, 011 to 013 | | in `trial/next` |
| 005 Opus 5.6 on the two that speak | | decided: Sonnet stays (#13) |
| 007, 009 What was sent, what came back | now | second part on `build/what-went`, not joined, not tried again |
| 010 Rules that mend the model | later | #23 has the sentences, the table is later |
| 014 A question about a dose never becomes a ring | | joined, #44 closed. Tried again: 42 of 42 |
| 015 What was worked out is made again | before testers | built, on `build/records-joined`. The alarm goes off when `fold` changes |
| 016 A language brings its whole list | later | #46 |
| 017 No advice in any language we answer in | **now** | no answer seen on the board yet |
| 018 Where one thing said ends | after the join | answers #48, no answer seen yet |
| 019 "Still here" says more than the page | **now**, with the join | no answer seen yet |
| [020](proposals/020-one-sentence-two-devices-one-record.md) One sentence on two devices makes one record | **now**, with `build/hours` | new |

**For whoever does #9.** The first byte of a box has to be exactly `FORMAT` (`packages/sync/src/format.ts`). I raised it to 2 as a trial: the new version then refuses every box of today with "written by a newer Vidura". An older device meeting a newer box does stop as it should. So whoever raises it has to let the lower numbers in, and the saved life has to hold a box of today that proves it. `envelope.ts` and `rules.ts` in `packages/crypto` compare in the same way. Nothing to do before that day.

## Looked at and found good

- **The open hour, on one device.** It rings, asks without the name, and an answer on a locked phone rings while the app is closed.
- **#49.** The mend says where nobody has everything, waits a day, and loses nothing that one device has. The file of its tests is green here, 30 of 30, with 60 random stories each. By reading, not tried: the new field changes what a snapshot means, and a device without the mend would take it for a whole one. That is no harm as long as the mend is in the first release, so **`build/heal` has to be in before the first tester**.
- **The borders between packages** are the table in `docs/architecture.md`, and a test reads that table.
- **No two decisions have the same number,** over the teams' branches and `trial/next`.

## Not looked at

Pictures against the drawings. A real phone. `build/what-went`, `build/measure-joined`, `build/weigh2`, `build/walk`, `build/online2`. Whose clock says that thirty days are over: V4 has that question. How often two devices wait with the same sentence. The ways of a choice, chosen on two devices.

## Next time

1. 020, if it is taken: the random test with two devices. A choice between futures, chosen on both.
2. 007 and 009 on the joined code.
3. Decisions whose reason has gone: 040 against 041, and the rules made for Haiku.
4. The rules of 010, for `weigh` and `recall`.
