# What to build next, in order

For whoever goes on building without having been there. Every task is small enough for one person. The state of each piece, with files and what one must know, stands in [issue 194](https://github.com/aasish-r/vidura/issues/194): read the comment of the team that is named, and only that one.

## How to work

1. Read `AGENTS.md` first. It holds, except where this page says otherwise.
2. Take the first task below that nobody has taken. Work on a branch of its own, `build/<short name>`. Two or three tasks at a time are fine if they touch different files.
3. **Only the AI reads what people say.** Never mend a misread sentence with a pattern, a word list or a special case, but with the instructions (`packages/assistant/src/prompts/act.ts`), what the model is given, the form of its answer, or the model.
4. Tests before a join: it builds, types, lint, and the tests beside what was touched. In full only for medicines, keys, lost records and what leaves the device. Then `tools/team/join`, and go on with the next task without waiting for long runs.
5. After a join: take the task out here, write one line in the ticket on the board, and close its issue if it is done.
6. A choice that changes what people see: draw it, ask the owner, and take the next task meanwhile. The drawings in `docs/design` are the plan.
7. If something goes wrong three times, write down in issue 194 what you saw and take the next task.

**Never:** put anything online, touch Cloudflare, delete the branch `kept/for-later` (old work, packed, with an index), delete the testers' accounts, bring back a file that reads sentences by patterns, write a secret or anything about real people, prices or plans for selling into this public repository. English only for now. No new work on danger sentences, legal texts or security rounds: that comes back before strangers are let in.

## The tasks

What is done is not listed here any more. The open ones were left by the switch to the AI ([#192](https://github.com/aasish-r/vidura/issues/192)).

- [ ] F4. One recorded answer of the AI is stale (nr15 in `evals/assistant`). The set leaves it out and judges the others. To be recorded with the next paid run.
- [ ] F7. `inCash` in `deeds.ts` still reads "in cash" from the sentence by a pattern, and is used. The AI should say it in a field of its own: a new version of `act`, to be recorded together with F4.
- [ ] F13. On the page of a plan the AI hears of it for half an hour, as the description says. After that "it takes 20 hours" is asked "What takes 20 hours?".
- [ ] F14. **Paid, so only after the owner was asked:** the rest of the large set about danger with today's wording (`node evals/road/run.mjs live --part danger --stale`, 470 of 642 sentences). The short part, 172 sentences, was asked on 2 January 2027 and is a check now ([282](decisions/282-what-the-ai-refuses.md)). The rest is stale and judges nothing ([255](decisions/255-a-medicine-is-a-repeating-task.md#switched-on-without-the-large-set-about-danger)). With it: the 85 lines of `weigh` in `evals/assistant/spoken.mjs` that are stale since the memories went on.
- [ ] F17. **Waits for the owner's word, and is paid:** the comparison of fewer calls with today's way (`evals/fewer`), and after it `FEW_CALLS` ([283](decisions/283-one-call-two-at-most.md)). Whoever turns it on asks the sets about danger again first (F14): the reader's instructions are longer then.
- [ ] F16. **Waits for a small paid trial and the owner's word:** `REFUSED_ASKS`, the question after a refusal, so that the help page opens when somebody may be in danger and not else. The runner and the sentences of that trial are still to be made. Whoever turns it on also takes the three names out of `--known` in `.github/workflows/evals.yml` ([282](decisions/282-what-the-ai-refuses.md)).

**Waits for the owner:** everything on a real phone.

**Left over, the owner decides:** somebody asked by name in a group hears of it in Chrome only while Vidura is open there. To wake a closed Chrome our server would learn who asks whom ([218](decisions/218-a-closed-phone-looks-at-its-groups.md)).

**Left over:** reminders by place are built and off, because the AI gives no place with a reminder yet ([171](decisions/171-a-place-only-brings-the-hour-forward.md)).

## The board

The owner follows the work on the [build room](https://claude.ai/artifact/JBPxBRyQqA8UMhGP1FPQdi) (slug `8b1ef06f-f1dd-4602-9868-10c48fbdd7dd`), and reads it as somebody who does not know the code.

- **A ticket** is a document in the collection `tickets`: `title`, `what`, `why`, `who`, `area`, `col` (`planned`, `doing`, `testing`, `done`), `order`, `at` (time in UTC), `steps` (a list of `{done, t}`). Change it with a merge, with the version that you have just read.
- **News** is a new document in `updates`: `{at, ticket, who, text}`. One or two plain sentences: what is better now for somebody who uses Vidura. No commit numbers, no names of files.
- The ticket of the tasks above: `ai-only`.
- **If you cannot write to the board,** write the same sentences in issue 194, beginning with "BOARD:".
