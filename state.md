# The unblocker's page

24 December, 01:05 UTC. Round 26, 00:05 to 01:05. The session of round 25 was still at work until 00:15; I took what it left and joined nothing.

## Measures

| | Round 25 | Round 26 |
| --- | --- | --- |
| Runs waiting when I looked | none | **none,** two going |
| Pieces in `step9-ready` that nobody had read | 3, since 20:51 | **0** |
| Teams that pushed or posted since 17:08 | none | **none** |

**The LEAD's three beliefs:** (1) The queue: not true any more. (2) True, but what waits is one word of the LEAD, and not many small answers. (3) Was true for reading; a fresh reader took seven minutes for what had waited four hours.

## Done

- **`statements-first`, `choose-day` and `first-start` have a reading** by an agent that had no part in them (board, 00:32). One fault, in `choose-day`.
- **`build/day-once` 55954a16,** on `step9-ready` 266d38ec: that fault is mended, and so is a test that was red in 5 of 12 runs without one. Check 51473797798 and web 51473801052 are green; the speed part only at the second try (one opening of three with 300 records took 1.18 s). Engine, Android and syncing have not run on it: three lines of the page changed.
- **`build/issue-86` 97fdb5ca:** #86, rows 4, 5, 7 and the "not" of row 6. Engine with the Mac 51475514482 is green, so every planted fault of the engine is noticed. Evaluation sets 51472292868 are green on the commit before. Check 51475511482 is red by one size limit and by #87, which is older.
- **New: #87,** a payment that is there again after an Undo, on two devices. The dice found it; it replays on `step9-ready`.
- **New: #88,** the architect's 038, made ready.

## Learned

- **A mend that acts is attacked before it is named, one that asks is much safer.** My first version gave hours to other names, passed all of my tests, and moved the wrong medicine in 31 of 53 cases. It is gone.
- "He" in Spanish is "I have" ("he tomado"), and the older test for that noticed it.
- `playwright test` shows the app that was built last: build it again after a change.

## The critical path to the first testers

1. One word of the LEAD: `step9-ready` with `day-once` becomes `build/step9`.
2. The security reviewer looks at it. No invite while a critical, high or medium finding is open.
3. #88 (038), then `issue-86`, after the LEAD's word on the size of `who-meant`; then rows 10 to 12 and the hours of row 6, and #84.
4. `wish`, after M1's recording.
5. `reminds` with `rings`, `right-person-9b`, `weigh3` after set thirteen; `later-lines` last.
6. The earlier finds played again, hunt 2, the saved life (#9).

## Chokes

| Choke | Since | With |
| --- | --- | --- |
| All team sessions stopped | 17:08 | the lead, the owner |
| `step9-ready`: read, and waits for one word | 20:51 | the lead |
| `who-meant`: 11,436 bytes of 10,000 | 00:24 | the lead |
| Set thirteen is read and not named | 22:12 | the lead |
| `wish`: recorded answers | 21:52 | M1, a paid run |
| `right-person-9b` | 17:05 | C4 |
| `reminds` with `rings` | 15:30 | I1, three rows |

**What this machine may not do:** `gh issue comment` is refused here (GraphQL); `gh api repos/.../issues/1/comments` works. Starting, repeating and cancelling runs and writing issues work. Not tried: a phone, a real model.
