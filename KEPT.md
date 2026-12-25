# What this branch keeps

**Vidura as it was on 25 December 2026, with everything connected.** On that day the owner decided that Vidura keeps to one thing: a person's plan, and how it changes. These parts were taken out of `main` and are kept here, working and with their tests:

| Part | Where to begin reading |
|---|---|
| Money: entries, categories, totals, have and owe, bank statements | `packages/money`, `packages/engine/src/answers/first.ts`, `apps/web/src/screens/track/records.tsx` |
| Reading bank mail | `packages/money`, `docs/google.md` where it exists, and the branch `kept/unfinished-bank-mail` |
| Health: the Body page, the record, lab reports, health wishes | `packages/engine/src/answers/lab.ts`, `line.ts`, `track.ts`, and the branch `kept/unfinished-health-reports` |
| Reading what stands in a file | `packages/engine/src/papers.ts`, `paper-rules.ts`, `bank-papers.ts` |
| Help when somebody is in danger | `packages/assistant/src/harm.ts`, `care.ts`, `signs.ts`, `body.ts`, and the branch `kept/unfinished-emergency-help` |
| The page of the 168 hours of a week | `weekTime` in `packages/engine/src/answers/track.ts` |

**What did not leave `main`:** reminders for medicines with everything that keeps somebody from a wrong dose, the help page for somebody who speaks of ending their life, the refusals against misuse, the hiding of numbers and secrets, an amount or hours that belong to a project, simple lines in one's own words, and saving files without reading them. The form of the records is unchanged, so whatever was saved can be read by both.

**To bring a part back:** issue 142 says what was cut and why. Take the files of that part from here onto a new branch from `main`, connect them again, and run its tests. Do not merge this branch as a whole: `main` has gone on since.

**Known gaps on that day:** the help in danger missed 4 of 60 sentences it had not seen, when no model was connected (`kept/emergency-test-sentences`). Nobody with a medical training has read it.

Nothing is built on this branch, and it is not deployed.
