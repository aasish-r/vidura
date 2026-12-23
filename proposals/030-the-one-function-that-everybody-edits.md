# 030 The one function that everybody edits

**When: later, in the first quiet hour after step 9, when no branch has `turn.ts` open. Size: two hours. For V4 or the keeper.**

**What is wrong.** What a sentence becomes is decided in `resolve()` in `packages/assistant/src/turn.ts`. It is one loop, and every kind of act passes through all of it: a payment, a class, a tablet, "cancel lunch". Whoever changes one of them has to understand the others.

**Proof**

| | 22 December, morning (1012ca0) | online (1e762529) | `step9` (d658722d) |
| --- | --- | --- | --- |
| `turn.ts` | 320 lines, 30 KB | 722 lines, 96 KB | 923 lines, 130 KB |
| `packages/assistant/src` | 2,735 lines | 7,811 | 8,833 |

- Since 22 December, 18:00, 53 of 216 commits to the packages and the pages changed `turn.ts`, more than any other file. 24 of the 53 changed `resolve`; the next function is `turn` with 15.
- `resolve` has 165 lines, 25 KB, and 52 places where it goes on to the next act.
- 78 lines of the file are longer than 300 characters, the longest 779. Two teams that change two things in one such line clash, though they do not disagree.
- Five branches that wait now change the file again: `issue-73-money`, `right-person`, `true-ring`, `said-true`, `care-on-step9`.

**What it costs if we leave it.** Tonight V1 and G1 each had a rule for a tablet in the same line, and the keeper wrote that joining them would be guessing. That time somebody asked. A rule about a tablet that is lost in a merge is seen only if a test happens to hold it.

**The smallest change, tried and thrown away.** Three blocks of `resolve` already end by themselves. As functions with a name:

| | Lines | What it needs from outside |
| --- | --- | --- |
| a medicine that is filed | 23 | 15 names |
| a medicine on record that is marked, moved, left out | 22 | 10 |
| anything else that is moved, done, dropped, corrected, forgotten | 28 | 12 |

`resolve` went from 165 lines to 92. No rule and no word changed. All 404 tests of the assistant and 121 of the engine's about medicines and "the right one" stayed green. My version took its arguments as `any`; a real one gives them a type, and that is most of the two hours.

**With it:** a line of code in this file does one thing. Only for lines that somebody changes anyway, and never as a sweep while branches are open.

**What I would not do.** Move everything about medicines into a file of its own: I counted 25 names that it needs from `turn.ts` and 26 the other way. That is no border. And no new layer.

**Not measured:** how many clashes it would have saved. Git joins by lines and not by functions, so for clashes the shorter lines matter more than the functions. The functions are for whoever has to understand one thing.

**Touches.** `turn.ts`, and planted faults that name one of its lines.
