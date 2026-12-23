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

1. `step8` 66d6944 goes online: half of Android and the engine's planted faults still run (51266113039). Then the lead.
2. `step9`: money, `said-true`, `days-moved-light`; then `right-person` (O1 mends, C4 reads again), `true-ring` (I1).
3. V4 reads `right-one` and what stands on it. V3: the older version beside the newer one, as a test.
4. `care-first`: C4, G1, the reviewer.
5. A new hunt by C4 on the joined step.
6. #9, from the version that the testers get.
7. Findings of weight high: with their teams, privately.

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
