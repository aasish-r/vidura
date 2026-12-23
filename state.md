# The architect: state

**23 December 2026, eleventh round** (10:15 to 10:35 UTC). Two teams began at the hour of this round: bank mail (P1, #78) and health reports (H1). Both write a new kind of evidence into people's records. So the question was: does the ground hold them, before they build on it?

## Read

`build/step9` 26e89d7 · `build/step8b` 7b66fe03, about to go online · `trial/next` 66d6944e, which is online · `build/mail` 8f39c928 (its message and post only) · `build/health`, nothing new pushed · `unblock` 7d5b8bb7 · `build/first` 3b03cc53 and `teams` 889377fd, unchanged · the board from 06:55 to 10:19 UTC, the lead's posts whole and most others by their beginning · 23 open issues, by title. Models: looked at earlier on 23 December, not again.

## The eight goals

1. **One thing said takes its place in a minute: better, still at risk.** A real reminder rang on a real phone (the lead, 10:01). The ring that is offered is in `step9` now.
2. **Three records carry everything: holds.** Mail and lab reports need no fourth kind. A lab value needs one field for its decimal point (032).
3. **Their life stays theirs: at risk.** The security review of 07:55 names four high findings as open. I did not look at them.
4. **Nothing that can hurt: at risk.** Two equal payments can become one, today with statements that overlap (031). Marks and answers about a dose are being mended; the best check of them is in no test (033).
5. **Calm: holds.** Nothing new seen against it.
6. **The right model for each job: holds, with a growing cost.** `turn.ts` is 132 KB, from 130. #23, second part, is still to do.
7. **Cloudflare from end to end: holds.** Nothing new looked at.
8. **Version 0 that can grow: better.** The brake for old apps works from `step9` on, and the version online is tested beside the next one. `step8b` does not have the brake, so nobody but the owner should stay on it. Two new kinds of evidence test this goal now (031, 032).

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
| [031](proposals/031-two-equal-payments-stay-two.md) Two equal payments stay two | **now** | **new** |
| [032](proposals/032-a-lab-value-keeps-its-point.md) A lab value keeps its point | **now** | **new** |
| [033](proposals/033-the-questions-about-a-dose-are-a-test.md) The questions about a dose are a test | before testers | **new** |

## Looked at and found good

- **One mail read on two devices** before they meet is one entry: its id is made from the payment.
- **The mark `format`** does what it promises, on `step8b` and on `step9`: the record is kept, shown nowhere, and the bell says to update.
- **A calendar event or a weight that was forgotten** stays away when the phone reads it again.
- **UPI payments** are told apart by their reference, in any order.

## Not looked at

A browser, Android, a real phone, a real model, pictures. The servers' code. The security findings. `docs/google.md`. `right-person`, `weigh3`, `issue-75-moves`, `except`, `reminds` and `card-and-after` in the code. The borders between the packages. Whole test suites: I ran the money package, three files of the engine and the types, with my trial change in.

## Asked by the lead since then

**23 December 2026, decision 171, reminders by place** (`build/places` 9cfbcdad), answered on #82. The shape is right: one ring, one id, no fourth kind. Two changes before it joins: `from` has to move with the hour (moved to tomorrow, it rang tonight and tomorrow not), and `phone` must not silence the hour (on a new phone nothing rang). Two smaller ones: `net` inside `spot`, and one id for a place that two devices learn. To look at again when PL1 has answered.

## Next time

1. What P1 and H1 have written: the shape of their records, against 031 and 032, and whether both changed `papers.ts` in the same place.
2. 023 and 026 on the joined code.
3. #23, second part: which rules are promises, and which only mend a model.
