# The architect: state

**22 December 2026, second round** (08:15 to 08:30 UTC). The four questions left from the first, in the order the lead gave.

## Read

`build/first` 2e7522f · `build/voice4` 7620eba and 64131a1 · `build/guardrails` e00e89c · `build/fix-records` 2fb2f44 · `build/fix-server` 5ac4b49 · `teams` 3328537 · on `build/measure` and `build/measure-why` the pages, on `build/security` one page · the board from 06:47 to 08:23 UTC · issues 9 to 18. Models looked at: 22 December, in the first round.

## The eight goals

1. **One thing said takes its place in a minute: at risk, better.** By the board, not by me: speed on `build/first` holds in Chromium, and the first visit in WebKit has still to be measured on a real iPhone. New: "Paid the balance 3000 to the carpenter" does not take its place at all (006).
2. **Three records carry everything: holds.** No new kind in what I read. What was asked of a model stands on the sentence it answered.
3. **Their life stays theirs: at risk.** One promise of the privacy page is untrue: what is sent when a sentence is read later is not always written down (007). The security review keeps its own findings.
4. **Nothing that can hurt: at risk.** V1 and K1 are at work. New: a payment is lost without a word (006), and a record can be there on one device and gone on the other once a later version adds a field of words (008).
5. **Calm: not judged.** I looked at no picture in two rounds.
6. **The right model for each job: at risk.** Issue 11 is built on `build/voice4`. Sixteen rules correct the reader after it has answered. Nine of them are worth nothing with Sonnet on 500 sentences, and none is marked (010).
7. **Cloudflare from end to end: holds by its shape.** Cost will be counted by O1. I measured nothing.
8. **Version 0 that can grow: at risk.** Issues 10 and 12 are built and wait to be joined. The saved life (issue 9) waits for them. What a model answered is thrown away, and that cannot be made up later (009).

## Proposals

| | When | State |
| --- | --- | --- |
| 001 A life saved by the first release | before testers | accepted, issue 9, ready |
| 002 A record says who can read it | now | accepted, issue 10, on `build/fix-records` |
| 003 A better prompt does not shut out older apps | before testers | accepted, issue 11, on `build/voice4` |
| 004 Copying that stopped can start again | before testers | accepted, issue 12, on `build/fix-server` |
| 005 Try Opus 5.6 on the two that speak | later | accepted, issue 13: compared once, Sonnet stays for now |
| [006](proposals/006-a-payment-that-was-said-is-filed.md) A payment that was said is filed | **now** | new |
| [007](proposals/007-what-was-sent-is-always-written-down.md) What was sent is always written down | **now** | new |
| [008](proposals/008-a-later-field-of-own-words.md) A later field for a person's own words merges on the first release too | **now** | new |
| [009](proposals/009-what-came-back-is-kept.md) What came back from the model is kept from the first day | before testers | new |
| [010](proposals/010-rules-that-mend-the-model-can-be-switched-off.md) Rules that mend today's model can be switched off and measured | later | new |

008 is best done before the saved life of issue 9 is made.

## Looked at and found good

**The privacy page against the code of `build/fix-server`.** These lines are true:
- It has no script and sets no cookie.
- What the server can see: each table of the vault is in the list, except files and reminders. The app sends neither yet. When it does, the page needs two lines more.
- The log has five fields and no words, ids or addresses, and one function writes it.
- Speech is asked for on the device only, in the browser and on Android.
- Nothing asks a model in the background: the jobs for papers, for filing and for guesses exist, and the engine calls none.
- The sum of a statement's entry does not go to the model, and a test holds that.
- An ordinary sentence takes along the day, the working hours, the currency and Vidura's own last line, masked. "Lunch 400" named nobody, and nobody from the list of people went with it.

**When `build/voice4` is joined,** the page has to change: "Everyday amounts … are not swapped" is no longer so for a bare number (042). It promises less than is done, so nobody is misled. When `build/measure` is joined, the list of what the server sees grows.

**A line that is not known to an older app does no harm:** one more field in the relay's answer is ignored.

**The rules after the reader spoil no saved sentence.** They do spoil ones that nobody had written down (010).

## Not looked at

Pictures and calm. The lines on the page about backups, retention, the browser's key and the two files of "Give me everything". The checks on the lines of `weigh` and `recall`. A real bad day from end to end, from a tester's phone to a mended version. `build/k1`, `build/you`, `build/ui-*`, `trial/ui`, `build/android` and `build/fix-medicine`. The whole test suites on any branch.

## Next time

1. The joined pages (`build/ui`): how much one must understand to change one of them, and whether a later page gets the protections of `guard.ts` by itself.
2. The checks on what `weigh` and `recall` write, in the same way as 010.
3. Two branches, one thing: what `guard.ts` and `limits.ts` both decide, and in which order.
4. A bad day from end to end, once 009 is settled.
5. Decisions whose reason has gone: 040 and 041 speak of rules made for Haiku.
