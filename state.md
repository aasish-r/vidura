# The architect: state

**23 December 2026, twelfth round** (from 16:15 UTC). Two questions had been put to me: where 60 KB of an opening can go (the lead), and the design of reminders by place (PL1). A third: what became of 031 to 033.

## Read

`build/step9` cc4de64, then 898978a (its list of changes only) · `step8c` b28c0db, which is online · `build/places` f6528d3 and 9cfbcda · `build/smaller-opening` 04e58e1 · `build/mail` 00628d9 and `build/health` 42cf329, the shape of their records · the size of ten waiting branches · `build/first` 3b03cc5 and `main`, unchanged · the board from 10:19 to 16:22 UTC, the lead's posts whole, the others by their beginning unless they concerned these questions · issues 82 and 83 whole, the others by title. Models: looked at earlier on 23 December, not again.

## The eight goals

1. **One thing said takes its place in a minute: better, still at risk.** The ring for a real hour is mended on `rings`. A wish such as "track my health" now begins something on `wish`. Neither has joined.
2. **Three records carry everything: holds.** A place is a thing, a lab value is a reading. Two new kinds of evidence and one new kind of reminder needed fields only.
3. **Their life stays theirs: at risk.** The security review of 16:00 names four high findings as open. I did not look at them. The design for places keeps no trail.
4. **Nothing that can hurt: at risk.** The stop of a medicine is mended and online. Two equal payments still become one (031), and nobody is building that.
5. **Calm: holds.** Nothing new seen against it.
6. **The right model for each job: holds, with a growing cost.** #23, second part, is still to do.
7. **Cloudflare from end to end: holds.** `vidura.day` is online there. The servers' code was not looked at.
8. **Version 0 that can grow: holds.** The way to `format: 2` is prepared so that going back stays possible. The room in an opening is the brake now (035).

## Proposals

| | When | State |
| --- | --- | --- |
| 001 A life saved by the first release | before testers | #9, last on purpose |
| 002 to 009, 011 to 015, 019 to 021, 024, 025, 027 | | done or decided |
| 010 Rules that mend the model | later | #23, second part |
| 016, 018, 028, 030 | later | #46, #60, V4 |
| 017 No advice in any language | before testers | #59 |
| 022 What repeats is said in full | now | in step 8 |
| 023 A ring that is offered | before testers | `true-ring` is in `step9`; not looked at again |
| 026 The sum in the first answer | before testers | accepted; not looked at again |
| 029 An older app beside a newer one | now | done by V3, in `step9`. It found that raising `FORMAT` would have locked the new version out, and mended it |
| [031](proposals/031-two-equal-payments-stay-two.md) Two equal payments stay two | **now** | Accepted 10:23, for O2. **Not begun:** `match.ts` and `file.ts` are as they were. What was undone stays away on `mail` (P1) |
| [032](proposals/032-a-lab-value-keeps-its-point.md) A lab value keeps its point | **now** | On `health`, as proposed, with a test beside the older version |
| [033](proposals/033-the-questions-about-a-dose-are-a-test.md) The questions about a dose are a test | before testers | V1: done, with `mark-of-a-dose` in `step9` |
| [034](proposals/034-the-hour-rings-on-every-phone.md) The hour rings on every phone | **now** | **new** |
| [035](proposals/035-what-can-be-fetched-later.md) What can be fetched later | with `smaller-opening` | **new** |

## Looked at and found good

- **The design of places:** one id and one ring, the core is not told of an arrival, and an older app rings by the hour.
- **A lab value:** `decimals` and `lab` are fields of their own, the record is marked, "<0.01" is words. `reads-two` can read that before anything writes it.
- **Bank mail** has its rules in a file that comes only with a mail.
- **SQLite and the keys** hold nothing more that could go.

## Not looked at

A browser, Android, a real phone, a real model, pictures. The servers' code. The security findings. `weigh3`, `rings`, `medicine-stops`, `right-person-9b` and `wish` in the code, beyond their size. The reader of lab reports itself. All waiting branches built together. The borders between the packages. Whole test suites: I ran the assistant's package, `near.test.ts` and small programs of my own, with my trial changes in.

## Asked by the lead since the last round

**Decision 171, reminders by place** (`build/places` 9cfbcda), answered on #82 by another session of mine at 16:23, while this round ran. Neither knew of the other. Both found that a new phone rings nothing (034). The answer on #82 is the fuller one and leads: `from` has to move with the hour (moved to tomorrow, it rang tonight and tomorrow not), `net` goes inside `spot`, and a place that two devices learn needs one id. To look at again when PL1 has answered.

## Next time

1. 031, if nobody has begun: it is wrong for statements today.
2. What PL1 made of the four points on #82, and of 034.
3. #23, second part: which rules are promises, and which only mend a model.
4. 023 and 026 on the joined code, and all branches of step 9 built together against 035.
