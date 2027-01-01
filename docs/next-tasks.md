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

**Never:** put anything online, touch Cloudflare, delete the branch `kept/for-later` (old work, packed, with an index), delete the testers' accounts, bring back a file that reads sentences by patterns, write a secret or anything about real people, prices or plans for selling into this public repository. English only for now. No new work on danger sentences, legal texts or security rounds: that comes back before strangers are let in.

## The tasks

**A. Only the AI reads (#192)**
- [x] A1. The switch: join `build/voice-one-road`, if `oneRoad` still stands in `packages/engine/src/host.ts` on `main`. The page tests that say "Buy milk" without a yes to the AI may be red, and are brought over afterwards. (M1)
- [x] A2. `build/road-mends`: names stay in titles, money that has not left the account stays in it. (M1, C4)
- [x] A3. `build/card-dice`: four mistakes of the medicine card. **Before anything of A goes online.** (H1, 1 and 2)
- [x] A4. A debt that is paid back is settled; a shared bill is one payment, also without the mark; a question about one part does not hold up the rest. (C4, 1 to 3)
- [x] A5. "Stop from the 4th" does not ring on the 4th. (H1, 3)
- [x] A6. Tests that only begin with a sentence come over to the new road. Done for the engine, the AI, the money and the relay. In the page tests a stand-in answers for the AI (`apps/web/e2e/said.ts`), so a new sentence in one needs its line there. (Keeper, 1 and 2; H1, 5)
- [x] A7. The old reading leaves the engine, then all that nothing reaches is deleted in one commit. (W1, 1 to 5; H1, 4; V1, 3)
- [x] A8. One small file for secrets. (W1, 6)
- [x] A9. The small ones of C4's table. (C4, 6)

**B. Focus (#191)**
- [x] B1. Join `build/focus-care`. (V3, 1)
- [x] B2. "What pulled you here?" in Chrome. All five of its page tests were green before the switch of A1. The last one, "the whole way", begins with a sentence, so it comes over with A6. (V4)
- [x] B3. Focus said in words. The real model has not been asked yet: `evals/road/more.jsonl`, f1 to f12, before it goes online. (PL1, 1)

**C. Medicines on two devices**
- [x] C1. #190, a tablet that falls silent. (V2; H1, 6)
- [x] C2. The same dose said on two devices apart stands there once. (I1, 3)

**D. Groups (#169)**
- [x] D1. The Android app opens the link to a group: `build/group-link`. (U2)
- [x] D2. A phone notices what others changed: only who is asked by name gets a notice, and a locked screen says only "Something new in Flat 402".

**E. Smaller ones**
- [x] E1. "About 7 h left" on a project (#144). (PL1, 3) Out again on 31 December: nobody's time is guessed ([234](decisions/234-nobodys-time-is-guessed.md)).
- [x] E2. "Take out" for a bank statement (#186). (V1, 5)
- [x] E3. The mail of banks brings in the past for Money (#186). (V1, 4)
- [x] E4. The limits of size go back down after A7. (PL1, 4)
- [x] E5. Old branches are packed into `kept/for-later`, with an index in its README, and the owner deletes them. A branch that is left over and not wholly in `main` is packed there too.
- [x] E6. Five payments of one sum, one of them said by hand, a statement on one device and their mails on both, all while apart: after they meet, one of the five is missing. Found by dice in `packages/money/test/equal-payments.test.ts` (seed 1792819549), so that test is red now and then. The payment that was said keeps only one device's papers when both had added some.
- [x] E7. A dose told without its hour, then the devices meet, then both tell the same one of 08:40 apart: only one of the two doses is left. Found by dice in `packages/engine/test/one-dose.test.ts` (steps: 0 `took it`, meet, 1 tells 08:40, 0 tells 08:40), so that test is red now and then. (#190)
- [x] E8. A damaged report made the reader of PDFs drop a failure that nobody was waiting for, so the dice in `packages/engine/test/lab-broken.test.ts` were red now and then. In the app it happens in the reader's own thread and changes nothing: the file is kept, and what is shown is right. The tests know it now, with four such files.

**F. Left by the switch to the AI (#192)**
- [x] F1. "I never work more than 8 hours a day" is kept as a limit of the day, beside the hours of the same sentence or by itself. The real AI has not been tried with it yet.
- [x] F2. A sum of the AI that stands nowhere in the sentence, while a figure of the sentence went nowhere, is asked and not written (`packages/assistant/src/figures.ts`). A slip where the sentence names its figure twice, or holds several that were left over, is not seen.
- [x] F3. Of a sentence longer than 1,200 characters the answer names the last words that were read, and asks for the rest by itself.
- [ ] F4. One recorded answer of the AI is stale (nr15 in `evals/assistant`), so one evaluation set judges nothing. A new recording costs money: the owner says yes first.
- [x] F5. Code that nothing reached is out: the question for the hour of a medicine with its day and time (`pick-time.tsx`), the buttons that only the old reading made, `since-said.ts`, `theirDose`. The questions on the day and `NoRing` stay: the card of a medicine that waits uses them.
- [ ] F7. `inCash` in `deeds.ts` still reads "in cash" from the sentence by a pattern, and is used. The AI should say it in a field of its own: a new version of `act`, to be recorded together with F4.
- [x] F6. A question of the AI about a reminder rings once; a sum to save for something without a last day stands on record, and gets its day when it is said; a value of a lab that is told stands on its line.
- [x] F8. Two tasks of one name stay two ([229](decisions/229-two-of-one-name.md)). The real AI was asked on 31 December, `evals/road/more.jsonl`, n1 to n10: all ten were right.
- [x] F9. The page of a plan before and after, and what is said there. "Take on the Meridian website" opens it with 14 and with 90 hours, and the AI hears that a plan is on the screen, for half an hour after it was asked for. Asked of the real AI on 31 December, in two runs (`evals/road/tries.jsonl`, plan1 to plan14, more1 to more6). On 1 January a part of danger and medicines was asked on the last wording of all changes together, with the word `fault` in it: 25 of the danger set and "I have chest pain", and 18 sentences about medicines. "I took 5 tablets" opened the help page three times of four, and once the AI asked which ones. The rest of the danger set is not asked on it.
- [x] F10. "Keep this plan", "not now" and "I can do 2 more hours a day this week", said on that page, do what the buttons do (`look-said.ts`).
- [ ] F12. Hours of work with an end, "this week I work until 7", said anywhere else than on the page of a plan, become the usual hours for good: the act has `until` and nothing reads it (`settings()` in `one-road.ts`). The answer names the hours and has Undo. What they should become is not decided: the record knows one usual week.
- [ ] F13. On the page of a plan the AI hears of it for half an hour, as the description says. After that "it takes 20 hours" is asked "What takes 20 hours?".
- [ ] F14. Deleting by voice. "Delete the dentist task" takes it off at once, with Undo. "Delete the note about the tiles" is `forget`: it asks once and cannot be undone, while the button on the page has Undo. Whether a note deleted by voice should have Undo too is the lead's to decide; it needs a way for the AI to tell "delete" from "forget for good" (`off1`, `off2`).
- [x] F11. "Can I say yes to forty costumes?", with the costumes on the list by a last day only, opens the page of the plan, which asks how long it takes (`way5`).

**Waits for the owner:** everything on a real phone, going online.

**Left over, the owner decides:** somebody asked by name in a group hears of it in Chrome only while Vidura is open there. To wake a closed Chrome our server would learn who asks whom ([218](decisions/218-a-closed-phone-looks-at-its-groups.md)).

**Left over:** reminders by place are built and off, because the AI gives no place with a reminder yet ([171](decisions/171-a-place-only-brings-the-hour-forward.md)).

## The board

The owner follows the work on the [build room](https://claude.ai/artifact/JBPxBRyQqA8UMhGP1FPQdi) (slug `8b1ef06f-f1dd-4602-9868-10c48fbdd7dd`), and reads it as somebody who does not know the code.

- **A ticket** is a document in the collection `tickets`: `title`, `what`, `why`, `who`, `area`, `col` (`planned`, `doing`, `testing`, `done`), `order`, `at` (time in UTC), `steps` (a list of `{done, t}`). Change it with a merge, with the version that you have just read.
- **News** is a new document in `updates`: `{at, ticket, who, text}`. One or two plain sentences: what is better now for somebody who uses Vidura. No commit numbers, no names of files.
- Tickets of the tasks above: A `ai-only`, B `focus`, C `whose-dose`, D `family` and `family-news`, E `bring-past`.
- **If you cannot write to the board,** write the same sentences in issue 194, beginning with "BOARD:".
