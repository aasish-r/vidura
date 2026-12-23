# The unblocker's page

23 December, 06:38 UTC. Round 17, the hourly session, 06:05 to 06:38. The keeper joins; I joined nothing.

## Measures

| Wait for a machine, by the time the job was made | jobs | middle | longest |
| --- | --- | --- | --- |
| round 16, 05:40 | 24 | 4.4 min | 10.3 |
| 05:50 | 14 | 0.3 | 13.8 |
| 06:00 | 50 | 1.7 | 7.8 |
| 06:10 | 5 | 0.3 | 1.0 |
| 06:20 | 25 | 0.1 | 0.3 |

Cancelled jobs are left out. At 06:34 nothing waited. **The machines are no choke now.** Room in every opening and readers are.

| Every opening, of 1,480 KB | KB |
| --- | --- |
| `step9` a37d40e | 1,450 |
| the same with `days-moved` | 1,466 |
| the same with `days-moved-light` | 1,449 |
| `issue-73-money` adds | 11 |
| `said-true` adds | 5 |
| `care-first` adds | 23 |
| `right-person` adds, by my sum and not built on `step9` | about 14 |
| `true-ring` adds | not weighed |
| `room2` takes away, by the keeper's figure | 14 |

## Done

- **`build/days-moved-light` f3d699b6:** 17 KB less in every opening. 1,260 tests of assistant and engine, the planted fault, and the page tests of `track`, `offline` and `first` in both browsers: green, but for the random test below, which this branch does not have mended.
- **`build/care-on-step9` 855674e7:** `care-first` on `step9` a37d40e. Unit tests green on the merge before, but for the line in 146; 12 planted faults of the engine noticed; 112 page tests. Not run: its 3 planted faults on the pages, world, Android, speed.
- **`build/faster` 2d6804d9:** a test that was red in 11 of 24 repeats on `step8` waits for the first answer. 40 of 40 now. No sentence was lost in any try.
- **Labels:** #67 is `taken` (V3), #60 is `later` (proposal 030).

## Learned

- A page test needs a build made after the last commit: `offline.spec.ts` compares the version. Six reds were only that.
- One `import` of a file that is fetched later puts all of it into every opening, and nothing says so but the sum. O2 and U2 both met it on one morning.

## Next round, first

1. Are `days-moved-light` and `faster` 2d6804d9 in `step9`?
2. `care-first`: has C4 begun? Has the lead said what was left, and has the reviewer read it?
3. A line in `size.ts` that names a file which should come later and lies in every opening. It would have told O2 and U2 at once.
4. Has V4 read `right-one`, `by-own-hand` and `days-moved`? If not, another reader.
5. #9, the saved life: has the lead said yes to building its tool now?

## The critical path to the first testers

23 December, 06:46 UTC, by the keeper.

1. **Online for the owner since 06:37: 66d6944** (step 8, with the bucket), the same as `trial/next`. Nothing that is online is changed in place. Before every join: `git diff --name-only 66d6944 <commit> -- workers packages/sync/src packages/crypto/src packages/core/src/schema.ts packages/engine/src/saved.ts`.
2. **`build/step9` 34ee77b** holds `two-devices`, `right-one`, `by-own-hand`, `old-notice`, `issue-73-money`, `said-true`, `days-moved-light`, `faster`, `room2`. 1,451 KB of 1,480.
3. **Still to come into it:** `right-person` (O1; C4 reads again), `true-ring` (I1), both settled by their authors. `care-first` (`build/care-on-step9`): nobody joins it before the LEAD says so. V4 reads `right-one`, `by-own-hand`, `days-moved-light`. V3: the online version beside the next one, as a test. Then the six runs, once.
4. **Shanta and Kabir live their day again on 66d6944, one device each** (U1 starts them). The other six wait for step 9 with `right-person`, and for hunt 2.
5. **`two-devices` goes online before anybody but the owner is let in** (029).
6. **030, taking `resolve` in `turn.ts` apart:** V4, when no branch has the file open. The keeper picks the hour.
7. Findings of weight high: with their teams, privately. No `build/first` before they are mended.
8. Later: `android-cuts`, `easy-in` (I1), `weigh3` (set eleven is being asked; nobody opens `build/voice-set11`), `main-rule` only with the first join to `main`.

**Before a step is pushed,** also run the evaluations (the list is in `evals.yml`) and the planted faults of the files it touches. On step 8 both were red on GitHub first.

## Chokes

| Choke | Since | State |
| --- | --- | --- |
| Every opening is full | 04:45 | `step9` fits; with `care-first`, `right-person` and `true-ring` it is tight again, and `room2` is needed |
| `care-first` | 22 December, 20:58 | on step 9; waits for people |
| V4 is the only reader of three branches | 05:35 | open |
| `turn.ts` is one file for every team | round 10 | decided: V4, when no branch has it open (030) |
| V1 reads everything about medicines | 04:55 | gone: `step8`, `two-devices` read |
| Whole runs asked for again and again | 04:49 | gone this round |

**What this machine may not do:** delete a branch, and `gh issue comment` (GraphQL). `gh api repos/aasish-r/vidura/issues/1/comments -F body=@file` works.
