# 073 · How speed is measured, and what it is held to

Holds in part: the limits of size are others now (`apps/web/tools/size.ts` holds them), and no join waits for a measured speed, see [testing.md](../testing.md).

22 December 2026 · C4 · `apps/web/e2e/speed/run.mjs`, the job "speed" of the workflow "Web app"

## The choice

A made-up life of 50,000 records, in Chromium whose processes are stopped three milliseconds of every four. Each figure is the slowest of five.

| What | At most |
| --- | --- |
| Opening to the first day | 1,000 ms |
| A tick drawn | 100 ms |
| The first sentence drawn, also in WebKit at its own speed | 250 ms |
| A sentence answered once everything is read | 1,000 ms |
| A sentence said as the day appears, answered | 3,000 ms, the middle of five; the slowest 4,500 |
| The engine's memory | 250 MB |
| The first day after years away | 1,000 ms |
| Opening with 300 records | 1,000 ms |
| The first sentence painted in WebKit on a machine that never drew with it | 600 ms |

A sentence is never answered from a part of the records, so the one said as the day appears waits for the rest. A measure that finds nothing is red.

**A slow machine can prove that we are fast enough, and never that we are too slow.** GitHub's machines differ by half: the same code opened 300 records in 711 ms on one and 1,139 on another. So before a figure is called too slow, a fixed piece of work is timed in the same slowed browser: a sum, and SQLite as delivered over a table that never changes. On a fair machine it takes 720 ms, the middle one of three. **Where it takes longer, a time may be over its limit by just as much, up to a quarter** (the lead's ruling, 22 December, 15:35). Slower than that the machine judges nothing: over a limit is "not measured", which is not green, and on GitHub a second machine measures at once (`speed-again`). Every run prints what was measured and what it would be on the fair machine, and the second is what is compared from week to week. The limits themselves stay: what a person waits is what counts. Before `main` one run on a fair machine is green with the plain limits, and so are ten openings on a real phone. `apps/web/e2e/speed/judge.ts` holds the rule and `apps/web/test/judge.test.ts` tries it. Until 09:15 on 22 December such a run was red as well: 2712e53 was, by 6 ms, with the first day at 667 of 1,000 ms.

## What changed on 22 December, with the old and the new number

**After years away: was hidden, is measured.** Old values leave the history after thirty days. For a life that was never tidied that was 49,477 rows in one write, before the engine could answer; a stop in the middle threw it away, and the next opening began again. The warm-up of the measure did this unseen. Now it goes in pieces of 250, and that opening is measured by itself. On one and the same machine a sentence said at once was answered after 7,082 ms before and 4,281 ms after; in Actions it is 2,300 to 2,440 ms, and the engine holds 65 MB where it held 133. The other openings start from a life that was tidied every day, as a life is.

**After years away, once more: the measure waits for its own writing.** Between 667 and 1,751 ms in fifteen runs. In the slow ones the time was lost before any record was read: starting the thread, fetching the database's program, opening the file. The measure had just written tens of megabytes and they were still on their way to the disk. It now waits for them (`sync`). The limit stays at 1,000 ms.

**WebKit's first sentence: one number became three.** Before, five visits in a new WebKit had one limit of 250 ms, and the first of them broke it often: 459, 304, 323 ms on `build/first`. Now:

- The words stand on the page and are laid out: 250 ms, on all ten visits. Measured: 3 to 7 ms.
- Painted, on the five visits of a machine that never drew with WebKit: **600 ms**. The slowest in the 39 runs of the job on that day until then, over all branches, was 514 ms (50995445626), then 509 (50997784872), 459 (50989408308), 441 (50986314304), 439 (50983135755).
- Painted, on five more visits in a new browser on the same machine: 250 ms. Measured: 3 to 15 ms, once 100.

The reason we believe: these machines have no graphics card, and the drawing library makes a small program the first time it draws a new kind of picture and keeps it on the disk. With its cache emptied the first visits took 141 to 245 ms, with the cache filled 7 to 25, twice in turn. **That explains the machine. It is not a proof for a phone.** It stays open until somebody has measured the first sentence on a real iPhone.

**The opening had become half as slow again, and the rule about slow machines hid it.** On one machine, four versions in turn, there and back: the first day after 2,147 and 2,363 ms on 856237b in the morning, and after 3,430 and 3,356 on 5f2c406 two hours later (that machine is slow; the ratio counts). The time went before the first record was read: loading the rules that read a sentence took 22 ms then and 130 now, at full speed. They made tables of words and long expressions in some hundred languages as the app opened. Now each is made in the call that first needs it, and the rest in the quiet after the first day (`packages/assistant/src/later.ts`). A sentence said before that meets every rule all the same: `packages/engine/test/early.test.ts`. The yardstick for a slow machine was our own opening with 300 records, so a slower opening made every machine look slow. Two things follow.

- **The yardstick has nothing of ours in it.** On one machine it took 1,760 ms in the middle beside three versions of the app, whose own opening took 2,080, 3,050 and 3,290. A machine that opened the version of that morning in 850 ms does the fixed work in 720, so 720 is the new number, and the opening with 300 records is a figure with a limit of its own.
- **A guard that needs no browser and no fast machine**, in `npm run check`: `npm run opening -w @vidura/web`. The engine loads at most 700 KB before the first day (699 in the morning, 1,152 six hours later) and 1,480 with what every opening fetches after it. The reader of PDFs has a figure of its own, 520, because the engine fetches it when a PDF is handed over and not before; a test in the browser counts that. One figure for both, 1,900, let the reader take room from the rules, or the rules from the reader, and nobody saw which. The file that the browser keeps for a day with no connection is another matter: the service worker fetches everything in the quiet after the first day, the reader too, so that a statement can be read in a train. And the engine starts in at most 0.3 of the time that a fixed program takes beside it (0.21 in the morning, 0.82 six hours later, twice each on one machine). **Since 1 January 2027** only three numbers are red when they are over, each with about 5% of room: the first screen's script (100 KB compressed), the engine before the first day (620 KB) and all that an opening fetches (1,110 KB). The parts that are fetched on demand are printed, and named when they have grown. The first release had stood still for 76 bytes.

**The first day after years away: five openings, and a fast machine is no proof (the lead, 22 December, evening).** It was opened once in a run and lay at its limit: 918 and 781 ms were green on fast machines and are 1,076 and 1,000 on a fair one; 1,128 was red. On one machine three versions in turn had their middle at 2,273, 2,017 and 2,144 ms over 48 openings, so nothing had become slower, and one and the same version differed by a quarter or more from one opening to the next.

- **The middle of five openings, each on a fresh copy of the same records, at most 1,000 ms. The slowest of the five at most 1,500:** a middle alone would hide the one bad opening that a person remembers.
- **Every run prints each time for a fair machine,** on a fast one too. For a join the plain limits count, as before. On `build/first` and `main` the fair figure counted, both ways, until 25 December (below).
- The aim for that opening is 800, so that it is not red by chance.
- **"Opening to the first day" of a life used every day is judged the same way since 23 December:** the middle of five at most 1,000, the slowest at most 1,500. Until then its slowest was held against 1,000, which is stricter than the ruling. One run took 700, 690, 628, 635 and 872 ms and was red for the last, in which SQLite needed half a second to start. No number changed.

**A sentence said as the day appears is judged like the opening it falls into, since 25 December** (the owner's yes to the unblocker's proposal, to be looked at again). The middle of five at most 3,000 ms, as before; the slowest of the five at most **4,500**, where it was held to 3,000. On 24 December it was red by itself 4 times in 34 on fair machines, each time by the slowest alone, and nothing in the app had changed. The times of all five are printed. What would change our mind: a middle that creeps up to the limit, or a slowest above 3,000 in more than one run of five. Then something is slower, and it is looked for.

**On `main` the plain limits count, and the strict way counts for the commit that goes online, since 25 December** (the lead's yes to the keeper). "Before `main`, both ways" was made when `main` was the last step. Now everybody joins there. One and the same app took 1,711 ms on one machine and 2,615 on the next, 2,483 and 3,289 for a fair one, so every few joins would have been red by chance. No number changed, and the figure for a fair machine is printed as before. Before going online the lead starts `web.yml` with `strict`: there each limit is taken for a fair machine, both ways. What is not green there is measured on two more machines, and the middle of the three counts. Held by: `apps/web/test/judge.test.ts` "the middle of three machines counts".

**The sentence said as the day appears became a fifth faster, 25 December.** Over ten runs of `main` its middle was 2,976 ms on a fair machine, so every third run was red. Both versions there and back on one machine, fifteen openings each: 4,311 ms before and 3,452 after; on GitHub 2,436 and 2,499 for a fair machine. The limit stays at 3,000. It is all work and hardly any waiting, so fetching the rules earlier gained nothing by itself. What helped was doing less until the answer is there:

- The sentence goes before the pages, and they are drawn once for it. They were drawn at the attaching, in the middle and at the end.
- What this sentence does not need comes a second after the answer: the rules for tablets, the other pages, the practice. The rules for a model's answer come only where a model may be asked. That second is also why the next sentence no longer runs into this work.
- The records are read and checked with less work: a record names itself, days and hours that were right once are not taken apart again, a record is asked what it has and not what it has not, and only names with several records have a set. Whether there is a vault is asked of the disk once.

Tried and thrown away: remembering what each long rule said of the same words (nothing measurable), and letting others in through the browser's own `yield` (the rules then came only after all the reading). Not tried: reading the stamps of the records later, about 6 % more, because the merging of devices hangs on them. Held by: `packages/engine/test/look-first.test.ts` "what was said goes first".

## What we weighed

1. **One limit over everything, as before.** Honest, and red at random for a reason that is not in the app. A test that is red at random hides the day it is red for a reason.
2. **Filling the cache first, and measuring after it.** Green, and nobody would see the first visit grow.
3. **Both, each with a limit, and our own part by itself.** Chosen.

## What would change our mind

A first sentence on a real iPhone that takes more than 250 ms. Then the cause is ours to mend, and the 600 goes.

Whoever changes what is measured, or a limit, says so on the board in the same push, with the old and the new number.
