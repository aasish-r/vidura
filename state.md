# The architect: state

**22 December 2026, first round.** It went to the foundations.

## Read

`build/first` e13bad9 · `build/fix-records` 12f236b (a89b0f6 came during the round, not read) · `build/fix-server` f4b104d · `build/voice4` ee621b6 · `teams` fc5f9ce · the board from 05:34 to 06:39 UTC in full, before that mostly the first line of each post. Other branches: only how far they are and whom they import. No issues with `idea`, `ready` or `taken` were open. Models looked at: 22 December.

## The eight goals

1. **One thing said takes its place in a minute: at risk.** By the board, not by me: a sentence said while the app opens is answered after 3.4 to 8.5 s, 3 s allowed. C4 has it.
2. **Three records carry everything: holds.** No fourth kind in `schema.ts`. Questions, cards and yeses are things. The files' bytes, and what is remembered about sync, lie beside the records.
3. **Their life stays theirs: not judged this round.** I did not hold the privacy page against the code. C2, C3 and V3 have tests there.
4. **Nothing that can hurt: at risk.** V1 to V3 mend the known findings. New: an older phone rings half of a dose it does not understand (002).
5. **Calm: not judged this round.** I looked at no picture. One untrue alarm is in 004.
6. **The right model for each job: at risk.** The model is one row, but each better prompt shuts out older apps (003). No rule that exists because a model is weak is marked as such: a search in `assistant` found none, while `limits.ts` and `told.ts` hold over 200 dense lines on `build/voice4`.
7. **Cloudflare from end to end: holds by its shape.** Vault, relay and front only. I did not measure the budget. Decision 041 says 2 dollars a day pays for 10 to 31 people.
8. **Version 0 that can grow: broken in one place, good in most.** Nothing proves that today's records open tomorrow (001).

## Proposals

| | When | State |
| --- | --- | --- |
| [001](proposals/001-a-saved-life-that-never-changes.md) A life saved by the first release, opened by every later one | now | new |
| [002](proposals/002-a-record-says-who-can-read-it.md) A record can say that an older Vidura must leave it alone | now | new |
| [003](proposals/003-a-better-prompt-does-not-shut-out-older-apps.md) A better prompt does not shut out older apps | before testers | new |
| [004](proposals/004-copying-that-stops-can-start-again.md) Copying that has stopped can start again | before testers | new |
| [005](proposals/005-try-opus-5-6-on-the-two-that-speak.md) Try Opus 5.6 on the two jobs that speak | later | new |

## How many places one must touch

Tried on `build/first`, counted, thrown away.

| Change | Places | Does something say so? |
| --- | --- | --- |
| Another model for a job, one we use already | 1 row in `jobs.ts` | a test, for the worst cost |
| A model that is new to us | `jobs.ts`, `relay.ts` (price), a test, `TRIALS` in the evaluations | the compiler and tests, but not for `TRIALS`: its prices are a second copy |
| A page | 6 files: `api.ts`, a view, its answer, `routes.ts`, `copy.ts`, `app.tsx`, and the new screen | the compiler names every one |
| A kind of evidence | `schema.ts`, `proof.ts`, and the reader that brings it | **nothing.** The compiler is silent when `proof.ts` is forgotten, and it then outranks a statement (002) |
| A source on the phone | `phone/index.ts`, `readers.ts`, `Sources.kt`, `engine/phone.ts`, `inbox.ts`, `apps/web/src/phone.ts` | not by the compiler |
| A language for Vidura's own sentences | 218 lines in `assistant/lines.ts` (134 have Hindi), and about 36 places in four files that ask "is it Hindi?" | only for the lines |
| A language for the whole app | also about 246 lines in `engine/lines.ts`, 58 in `copy.ts` and 8 on Android, in English only | nothing. Nobody has asked for it |

## Looked at and found good

- **Borders.** Every import in `packages`, `apps` and `workers` fits the table in `docs/architecture.md`. The example life and the tests reach further, on purpose. `build/fix-records` writes the exact table and tests it.
- **Unknown fields and kinds** survive the disk, a change beside them, a snapshot and an export, and that is tested. About 2,200 commands on marked records lost none outside a field that is written whole.
- **The database** has numbered steps and refuses a file from a later version, untouched. A newer box says "update" and is kept shut.
- **The crypto** has fixed examples, and every label carries a version.

## Next time

1. Rules that exist because of today's model: list them, and see what each is worth with Sonnet reading.
2. The privacy page, line by line against the code.
3. A tester's first bad day: what we could see, and what they could send us.
4. `WORDS` in `schema.ts`: a later version that adds a field of a person's own words gets another checksum than an older one after two devices meet (seen in a small program). With 004 as it is, folding would then stop in silence.
