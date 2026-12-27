# What to build next, in order

For whoever goes on building without having been there. Every task is small enough for one person. The state of each piece, with files and what one must know, stands in [issue 194](https://github.com/aasish-r/vidura/issues/194): read the comment of the team that is named, and only that one.

## How to work

1. Read `AGENTS.md` first. It holds, except where this page says otherwise.
2. Take the first task below that is not ticked. Work on a branch of its own, `build/<short name>`. Two or three tasks at a time are fine if they touch different files.
3. **Only the AI reads what people say.** Never mend a misread sentence with a pattern, a word list or a special case, but with the instructions (`packages/assistant/src/prompts/act.ts`), what the model is given, the form of its answer, or the model.
4. Tests before a join: it builds, types, lint, and the tests beside what was touched. In full only for medicines, keys, lost records and what leaves the device. Then `tools/team/join`, and go on with the next task without waiting for long runs.
5. After a join: tick the task here, write one line in the ticket on the board, and close its issue if it is done.
6. A choice that changes what people see: draw it, ask the owner, and take the next task meanwhile. The drawings in `docs/design` are the plan.
7. If something goes wrong three times, write down in issue 194 what you saw and take the next task.

**Never:** put anything online, touch Cloudflare, delete a branch that begins with `kept/`, delete the testers' accounts, bring back a file that reads sentences by patterns, write a secret or anything about real people, prices or plans for selling into this public repository. English only for now. No new work on danger sentences, legal texts or security rounds: that comes back before strangers are let in.

## The tasks

**A. Only the AI reads (#192)**
- [ ] A1. The switch: join `build/voice-one-road`, if `oneRoad` still stands in `packages/engine/src/host.ts` on `main`. The page tests that say "Buy milk" without a yes to the AI may be red, and are brought over afterwards. (M1)
- [ ] A2. `build/road-mends`: names stay in titles, money that has not left the account stays in it. (M1, C4)
- [ ] A3. `build/card-dice`: four mistakes of the medicine card. **Before anything of A goes online.** (H1, 1 and 2)
- [ ] A4. A debt that is paid back is settled; a shared bill is one payment, also without the mark; a question about one part does not hold up the rest. (C4, 1 to 3)
- [ ] A5. "Stop from the 4th" does not ring on the 4th. (H1, 3)
- [ ] A6. Tests that only begin with a sentence come over to the new road. (Keeper, 1 and 2; H1, 5)
- [ ] A7. The old reading leaves the engine, then all that nothing reaches is deleted in one commit. (W1, 1 to 5; H1, 4; V1, 3)
- [ ] A8. One small file for secrets. (W1, 6)
- [ ] A9. The small ones of C4's table. (C4, 6)

**B. Focus (#191)**
- [x] B1. Join `build/focus-care`. (V3, 1)
- [ ] B2. "What pulled you here?" in Chrome. (V4)
- [x] B3. Focus said in words. The real model has not been asked yet: `evals/road/more.jsonl`, f1 to f12, before it goes online. (PL1, 1)

**C. Medicines on two devices**
- [ ] C1. #190, a tablet that falls silent. (V2; H1, 6)
- [ ] C2. The same dose said on two devices apart stands there once. (I1, 3)

**D. Groups (#169)**
- [ ] D1. The Android app opens the link to a group: `build/group-link`. (U2)
- [ ] D2. A phone notices what others changed: only who is asked by name gets a notice, and a locked screen says only "Something new in Flat 402".
- [ ] D3. Something said to a group ("Add milk to our list", "What did Parents say about the geyser?") is an act of the AI, with its group, and asked where two could be meant. The old reading did it, and nothing does now. (`packages/assistant/src/shelf-said.ts` as it was, its page test in `groups.spec.ts` before 27 December)

**E. Smaller ones**
- [ ] E1. "About 7 h left" on a project (#144). (PL1, 3)
- [ ] E2. "Take out" for a bank statement (#186). (V1, 5)
- [ ] E3. The mail of banks brings in the past for Money (#186). (V1, 4)
- [ ] E4. The limits of size go back down after A7. (PL1, 4)
- [ ] E5. Old branches whose work is in `main` are deleted.

**Waits for the owner:** everything on a real phone, going online, files in the cloud, places.

## The board

The owner follows the work on the [build room](https://claude.ai/artifact/JBPxBRyQqA8UMhGP1FPQdi) (slug `8b1ef06f-f1dd-4602-9868-10c48fbdd7dd`), and reads it as somebody who does not know the code.

- **A ticket** is a document in the collection `tickets`: `title`, `what`, `why`, `who`, `area`, `col` (`planned`, `doing`, `testing`, `done`), `order`, `at` (time in UTC), `steps` (a list of `{done, t}`). Change it with a merge, with the version that you have just read.
- **News** is a new document in `updates`: `{at, ticket, who, text}`. One or two plain sentences: what is better now for somebody who uses Vidura. No commit numbers, no names of files.
- Tickets of the tasks above: A `ai-only`, B `focus`, C `whose-dose`, D `family` and `family-news`, E `bring-past`.
- **If you cannot write to the board,** write the same sentences in issue 194, beginning with "BOARD:".
