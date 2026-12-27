# What was taken out and kept

On 25 December 2026 the owner decided that Vidura keeps to one thing: a person's plan and how it changes ([#142](https://github.com/aasish-r/vidura/issues/142)). What is not needed for that is not in `main` any more. Nothing of it is lost: the code, the words, the tests and the test sentences are kept as `main` had them on that day (c4bebbb5), and what was not finished beside it. On 27 December 2026 all old branches were packed into one, `kept/for-later`, so the names below are rows in [its index](https://github.com/aasish-r/vidura/blob/kept/for-later/README.md), each with its last commit: `git switch -c <name> <commit>` brings one back. Nobody builds on `kept/for-later`, joins it or deletes it.

Everything somebody has saved can still be opened, synced, forgotten and handed on. No form of a record was changed.

| What | What it did | Out of `main` since | Kept on | How to bring it back |
| --- | --- | --- | --- | --- |
| **Help in danger**, for a body or from somebody else | Pain in the chest, somebody who does not wake up, a snake, a poison, somebody who hits: a page with the emergency number first, the question "Is it there now, or has it passed?", and a quiet line with the number | 25 December 2026 | `kept/money-mail-health-emergency-help`; the newest kinds and the second blind reading on `kept/unfinished-emergency-help` | Take back `harm.ts`, `danger.ts` and the body's half of `kinds.ts` and `signs.ts` (all in `packages/assistant/src`), their tests `hears.test.ts` and `body.test.ts`, and the sentences in `evals/care`. `others.ts` goes then: it is only there because the question to the model still says "care" for these too. [What to know first, with what the last reading missed](https://github.com/aasish-r/vidura/issues/142#issuecomment-8071504701) |

**What stays, and is not part of this:** the help page for somebody who speaks of ending their life or hurting themselves, with its tests at every change; every question and every no that keeps somebody from a wrong dose; every refusal against misuse; and the hiding of secrets.
