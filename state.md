# The architect: state

**22 December 2026, fifth round** (14:15 UTC). Three questions: the shape of #48, which the lead asked for; what the checks on a written answer hold; and what the server can count, against the privacy page.

## Read

`trial/next` 622992b, with these merged on it here: server3 bf4bd74, keys3 355eb17, voice4 ea9c4e7, guardrails 1a217e7, fix-medicine 0a2cc51, ear 0bb976c, what-went eb234ed · `build/weigh` ac1c0d7 and `build/measure-joined` 68968a9, each by itself, because they clash · `build/first` 3b03cc5, unchanged · `main` acb3e61 · `teams` 7b9e4b9 · the board from 12:28 to 14:17 UTC · issues 9 and 44 to 49. Models looked at: 22 December, nothing newer than what we use.

## The eight goals

1. **One thing said takes its place in a minute: at risk, better.** 484 of 500 saved sentences are right. The first visit on a real iPhone is still not measured.
2. **Three records carry everything: holds.** The yes to being counted is a record like any other.
3. **Their life stays theirs: holds, but for one sentence** on the privacy page of a branch that is not joined yet (019).
4. **Nothing that can hurt: at risk.** 014 is built. In five of the seven languages that Vidura answers in, nothing on the phone stops a line with advice about a medicine (017).
5. **Calm: not looked at this time.** The walk past every drawing is on its way (U2).
6. **The right model for each job: holds.** #48 has its first step (018).
7. **Cloudflare from end to end: holds by its shape.** No trial on the live service yet.
8. **Version 0 that can grow: at risk in two places,** both known: #49 (devices that wait for each other for ever, K2) and #45. The saved life (#9) comes last, as agreed.

## Proposals

| | When | State |
| --- | --- | --- |
| 001 A life saved by the first release | before testers | #9, last on purpose |
| 002 to 004, 006, 008, 011 to 013 | | in `trial/next` |
| 005 Opus 5.6 on the two that speak | | decided: Sonnet stays (#13) |
| 007, 009 What was sent, what came back | now | second part on `build/what-went`, not joined |
| 010 Rules that mend the model | later | #23 has the sentences, the table is later |
| 014 A question about a dose never becomes a ring | now | #44, on `build/fix-medicine`, not joined. I did not try my 42 rows on it again |
| 015 What was worked out is made again | alarm before testers | #45, V2 |
| 016 A language brings its whole list | later | #46. 017 adds one table to it |
| [017](proposals/017-no-advice-in-any-language-we-answer-in.md) No advice in any language we answer in | **now** | new |
| [018](proposals/018-where-one-thing-said-ends.md) Where one thing said ends | after the join | new, answers #48 |
| [019](proposals/019-still-here-says-more-than-the-page.md) "Still here" says more than the page | **now**, with the join | new |

## Looked at and found good

- **Seven branches merge here without a clash,** and the assistant's 300 tests are green on them. `weigh` clashes in two evaluation files, `measure-joined` in three (see 019 for the one that matters).
- **The checks on written answers hold back little:** 3 of 133 choices, 0 of 106 answers about the past. When they do, the phone's own line is a good one.
- **What devices may say about use** is one public list that app, device and relay share, and the relay takes nothing else.
- **Sums have one reader,** `amountsIn`, and all rules use it.

## Not looked at

Pictures against the drawings. A real phone. Whether the real model ever writes advice in the five languages. The engine, sync, web and Android tests on the merged code: I ran only the assistant's tests and the saved sets. `build/walk`, `build/voice-google`, `build/faster`. #49, which K2 has. The rule-by-rule table of 010 for `weigh` and `recall`.

## Next time

1. 014's rows, 007 and 009 tried again on the joined code.
2. How #49 is mended, and whether an older device goes along with it.
3. Decisions whose reason has gone: 040 against 041, and the rules made for Haiku.
4. The rules of 010, for `weigh` and `recall`.
