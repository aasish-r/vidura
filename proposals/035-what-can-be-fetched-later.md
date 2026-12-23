# 035 What can be fetched later: 60 KB, by name

**When: with `smaller-opening`, before the next four branches join. Size: an hour for the first two rows, half a day for the third. For G1 and the keeper. Asked for by the lead (23 December, 11:06).**

**Why it is needed.** Each branch was built here, and the commit it came from. `step9` cc4de64 with `smaller-opening` 04e58e1 needs **1,389 KB** of 1,480 for the first day and a sentence.

| Adds | KB | | Adds | KB |
| --- | --- | --- | --- | --- |
| `right-person-9b` 1081e6b | 40 | | `two-fit` abd2f09, joined since | 10 |
| `mail` 00628d9 | 25 | | `browser-rings` d1c6417 | 9 |
| `rings` with `reminds` 6f61013 | 23 | | `wish` d8b991f | 8 |
| `weigh3` 2cdbb85 | 15 | | `plain-words` c34a78b | 6 |
| `medicine-stops` 6ccf114 | 11 | | `choose-day` 544e048 | 0 |

Together 147, so **1,536 KB: 56 too many.** With the two files that come in the quiet it is 1,599, against the new limit of 1,560.

**Where 62 KB are**

| KB | What | Why it can go | Proof |
| --- | --- | --- | --- |
| **18** | The rules for a bank mail | They **are** fetched only with a mail. The check counts every file that it does not know by name | named in `size.ts` on `mail`: with the next row 1,476 became 1,452 |
| **6** | `keys.ts` | The same: fetched when a page about keys asks | the same build |
| **19**, and 9 more that wait in three branches | The lines about medicines and rings in Spanish, Portuguese, French, German and Italian (`abroad.ts`) | Everybody reads them **before the first day**, and only who writes one of the five needs them. `five.ts` is there for that, and is fetched at opening for whoever used one in the last 30 days | moved over: 1,461 became 1,442, before the first day 632 became 613 |
| **10** | The sentences of the later pages | G1 has it: `later-lines` | G1's figure |

That leaves about **1,474 KB: it fits, with 6 to spare.** It is a sum and no build of all of them together. Nothing in it is a trick with the limit: the first two rows never were in an opening, and the third really goes for nearly everybody.

**The one condition, in the third row.** Today those lines are in every opening so that nothing about a medicine is ever in English for want of a file. `readyFor` waits four seconds and then answers in English. So:
1. For these lines there is no English way out. If the file does not come, the sentence is **not read yet**, as when the gate for a medicine does not come. It is said, and read again.
2. **What is about danger or a secret stays in every opening,** as the lead ruled today for the words about danger. I left 19 rows there.
3. The test "danger, medicines, what rings and secrets are said in their language without any file" becomes two: danger and secrets without any file, and medicines and rings never in English. It is the only one of 415 tests in the package that was red in the trial.
4. `five.ts` was 59 KB in the trial, over its limit of 45 (50 on `weigh3`). It takes 70 with what waits. Only who speaks one of the five fetches it.

**So that this question does not come back**
- **The check names what it counts and does not know:** "counted as every opening because it has no name here: mail-rules, keys". Counting them is the safe way round and stays. But nobody saw it: `mail` stands in the queue with 25 KB, and 18 of them are not in an opening.
- **A line in five languages costs five times.** Whoever adds one puts it in `five.ts`, unless it is about danger or a secret.

**Weighed and left**
- **The keys and the locking, some 150 KB.** Whoever came by an invite has a locked copy, so nearly every tester needs them. Taking them out of the figure would make no phone faster.
- **SQLite, 159 KB.** What we never start is out already. The rest is used while it starts.
- **`guard.ts`, 87 KB.** It stands before every model. It must not be able to be missing.

**Not measured:** a phone. Whether 19 KB less before the first day can be felt, only the owner's phone tells.
