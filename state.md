# The architect: state

**22 December 2026, fourth round** (12:15 to 13:00 UTC). Three questions: can what is stored today still be found by a later version, what does one more language touch, and does the protection of medicines come along with it.

## Read

`trial/next` b85dfd0, and the two main proofs again on 5e1a388 · `build/first` 3b03cc5 · `build/fix-medicine` eed23fa · in parts: `build/weigh` db4ed74, `build/what-went` a4c2ded, `build/measure` e3aff3e (its architecture page) · `main` acb3e61 · `teams` c6868e5 · the board from 10:15 to 12:30 UTC · the titles of the issues, 1 to 43. Models looked at: 22 December, in the first round.

## The eight goals

1. **One thing said takes its place in a minute: at risk, better.** By the board: 80 of 90 unseen sentences are read right (72 the round before). The first visit on a real iPhone is still not measured.
2. **Three records carry everything: holds.** What went to a model becomes a field for each device, not a new kind.
3. **Their life stays theirs: holds by what I read.** The security review keeps its own findings; three of medium weight were open at 11:58.
4. **Nothing that can hurt: at risk.** A question about a dose is held by the phone in eight languages. In others a misreading becomes a ring with an hour nobody said (014).
5. **Calm: better.** A page that we broke says so now. Of the drawings I judged none.
6. **The right model for each job: holds.** Shorter answers and other makers were tried without touching the app.
7. **Cloudflare from end to end: holds by its shape.** No trial on the live service yet.
8. **Version 0 that can grow: at risk in one place.** The search index does not follow when its rule changes (015). The saved life (issue 9) still waits for the testers' commit, as agreed.

## Proposals

| | When | State |
| --- | --- | --- |
| 001 A life saved by the first release | before testers | issue 9, last on purpose. 015 adds one search to it |
| 002 to 004, 006, 008 | | in `trial/next` |
| 005 Opus 5.6 on the two that speak | | decided: Sonnet stays (#13) |
| 007, 009 What was sent, what came back | now | in `trial/next`; its second part is on `build/what-went`, not joined |
| 010 Rules that mend the model | later | #23 has the sentences, the table is later |
| 011 A broken page says so | now | in `trial/next` |
| 012 Going back can lock people out | now | in `trial/next`: the page, and the check in Deploy |
| 013 A fault leaves a trace | before testers | in `trial/next` |
| [014](proposals/014-the-dose-question-in-every-language.md) A question about a dose never becomes a ring | **now** | new |
| [015](proposals/015-what-is-worked-out-is-made-again.md) What was worked out is made again when the rule changes | alarm **before testers** | new |
| [016](proposals/016-a-language-brings-its-whole-list.md) A new language is asked for everything it needs | later | new |

"In `trial/next`" means that I found the code there. Of 011 to 013 I ran only the page tests in `offline.spec.ts`, in Chromium and WebKit: 15 passed, 1 skipped. My own trials on them I did not repeat.

## Looked at and found good

- **The short form of the reader.** The relay fills in what was left out, so an older app does not notice. That is 003 at work.
- **`weigh` and `recall` get version 7** on `build/weigh`, with new parts in the answer. The number is raised as agreed. Nobody has an app yet, so it costs nothing. **After the first invite** such a step shuts out every phone that is not updated, and then the relay has to keep the row before it (003).
- **Names in many scripts are folded in one way**, by `fold` in `core`. `costs.ts` has a small one of its own under the same name, for accents only: harmless, and worth another name.
- **Forgetting what a question took along** (`taken.ts`): on every device and whatever arrives first. One hint for W1, no proposal: which parts of a reply hold words is a list (`WORDED`). A part that somebody adds later is not in it, and nothing asks. A list of the parts that may *stay* would fail to the safe side.

## Not looked at

Pictures against the drawings. A real phone. The whole test suites on any branch. What `weigh` and `recall` write, checked as in 010: M1 is changing just that. `build/measure` beyond one page, `build/guardrails`, `build/keys3`, `build/server3`, `build/ui-load`. Whether the real model misreads a dose question in Telugu or Tamil.

## Next time

1. What `build/measure` adds, once it is joined: what the server can now count, against the privacy page and `server.md`.
2. The checks on what `weigh` and `recall` write, after M1.
3. Decisions whose reason has gone: 040 against 041, and the rules made for Haiku.
4. 007 and 009 tried again, once `build/what-went` is in.
