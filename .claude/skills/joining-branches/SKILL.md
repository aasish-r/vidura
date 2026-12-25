---
name: joining-branches
description: See in seconds which of many branches clash and in what order they could be merged, and look a finished merge over for what git joined wrongly without a conflict (list entries that stand twice, names of tests or lines that are gone). Use when merging or planning to merge more than one branch, when asked who has to merge what first, and after every merge of long-lived branches.
---

# Joining branches

`meet.mjs` changes no branch, no file and no index. Git keeps the trial merges as loose objects and clears them away by itself. Merging and pushing are yours, and only when you were asked to. It needs git 2.38 or newer and Node 22 or newer.

1. **Before:** `node "${CLAUDE_SKILL_DIR}/meet.mjs" plan <base> <branch> <branch> ...` tells what is in already, which branch comes inside another, which files clash for every pair, and an order. Put a mend for something serious first, whatever the order says.
2. **Merge the commits it prints, not the names.** Somebody pushes between your look and your merge, and you join what nobody has read. It happened here.
3. **After each merge:** `node "${CLAUDE_SKILL_DIR}/meet.mjs" look HEAD`. Exit code 1 means there is something to look at.
   - `TWICE`: an entry that each side had once stands there twice, because both had moved it. Keep the one whose line and test are still there.
   - `NOTHING`: a text pointed at a test's name or a line in another file, and that is gone. Types do not see it. Code that only moved to another file is reported too, and is no fault.
4. **Then the types and the tests of all branches that are in,** not only of the last. The script knows nothing about meaning: it did not see a missing import, or a test that counted the steps of a table that had got one more.
5. **Add up what has a limit.** Branches that are each inside a size or a time can be over it together.
