# 086 Two lines of code stand behind "//" and never run

**When: the two lines now, the check with them. Size: an hour.** The first line for C4, the check for L1.

**What is wrong.** Our lines are long, and a remark at the end of one is easily followed by more code when two lines become one. That code is then part of the remark. No test is red, no type is wrong. I looked through all sources and tests for it and found two.

| Where | What never runs | Since |
| --- | --- | --- |
| `packages/assistant/src/own-days.ts:53` | the rule for "the rest of the week" | 8bf00007, 25 December (#153) |
| `packages/engine/test/said-taken.test.ts:31` | **a check about tablets:** after 42 sentences that only sound like "taken", the same tablets still ring | a89cb819, 23 December |

**What a person notices of the first.** "What do I have this week?" is answered. These five are a note, "I did not understand it", on `main` 83e67c28 and on `build/resting`:

- "What do I have the rest of the week?", "What do I have for the rest of the week?"
- "What does the rest of my week look like?", "What's happening the rest of this week?"
- "Am I free the rest of the week?"

With the line set free all five are answered: "Tomorrow: 12:30, Lunch with Dan. Thursday: 16:30, Dentist. Nothing is fixed on the other days."

**The second** is green when it is set free, so nothing was hidden behind it. For three days nobody would have known.

**The change**
1. [`086/swallowed.patch`](086/swallowed.patch): a line break in each. It fits on `main` and on `build/resting`. The five sentences become a test, and the rule taken out a planted fault.
2. **A check in `npm run lines`:** a remark at the end of a line of code that itself holds `=>`, or `const x =`, or ends in `],` or `);`, is red. Over all sources, tests and tools it finds ten today: these two, seven in the list of planted faults and one in `tools/safe/test/called.test.ts`, all eight inside a text in quotes. So it needs to know a text from a remark, or to leave out those two files.

**What it costs to leave it.** A protection can be switched off by a missing line break, and everything stays green. It happened to a check about tablets.

**Checked:** types, and all tests of `assistant` and `engine` with 084 and 085 in: 2,549 tests green, none red, one skipped. Not run: sizes, planted faults, pages.

**The four questions:** nothing new is read, kept or sent.
