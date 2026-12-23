# 036 The mend for statements goes online before the first tester, without waiting for the mail

**When: now, with `step9`. Size: an hour. For P1 or O2, with the keeper.**

**What is wrong.** 031 is built on `build/mail` ee56b4bc, and it is right. But half of it mends **statements**, which people can hand in today, and it lies in the branch for bank mail. That one waits for the security reviewer, for 14 KB and for a switch that is off. If testers come in between, the version online writes sums that are too small, and **the mend does not repair them afterwards.**

**Proof.** 800 made-up lives: one to four teas of one price on three days, some of them said, a first statement and then a later one that overlaps it. Counted: how many teas are on record at the end.

| Read by | Too few teas | Too many |
| --- | --- | --- |
| the version online (`step8c` b28c0db2), both papers | **47** | 0 |
| the version online, then `mail` | 0 | 0 |
| `mail`, both papers | 0 | 0 |
| `mail`, then an older app on a second device | **34** | 0 |

The lives are made to provoke it. Real ones have it far more rarely; the share says nothing about people.

**What happens to the 47 after the update**

| The person | Still wrong |
| --- | --- |
| hands in next month's statement, which does not overlap | **47** |
| hands in the same paper again: "I have this paper already." | **47** |
| takes the paper back with Undo, and hands it in again | 0 |
| hands in another paper that covers those days | 0 |

Nobody would find the third way, because the page said "agree".

**The smallest change, tried and thrown away.** From ee56b4bc only `file.ts`, `match.ts`, `draft.ts`, `statement.ts` in `packages/money/src` and the one line in `schema.ts` (`Source.at`): 49 lines more, 16 fewer. These files are the same on `step9` b44c0318 as they were before that commit, so it goes on **without a clash**. Types are green, all 107 tests of the package, 749 of the engine's tests around papers, Undo and forgetting, and no life of the 800 is wrong. (That engine run was cut off by my own time limit. The six files it cut were run again by themselves, all green.)

With it: the rows about statements from `equal-payments.test.ts`, and a break for the numbering over the whole paper. The rows about mails stay with `mail`. When that joins, these files are already the same.

**It is not enough by itself:** `mail-file.ts`, `mail.ts` and the forgetting of a mail's number stay on `mail`. Nothing of them can happen to anybody while the switch is off.

**If a tester does have such a paper before this is online:** no code for it. "Take the paper back and hand it in again" is one line in what we tell testers.

**Not checked.** A real statement. A size: it is some lines in a part that is fetched with a paper. The page itself, in a browser.
