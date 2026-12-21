# 060 · One sentence, one change, one undo

Proposed by R6, 22 December 2026.

**Choice.** Everything is written as a change: a list of whole-field writes under one stamp. A happening's effects are one field, and so are its day, hour and length. Undo is a new change that restores only the fields the first one still owns, and names the rest. A change that touches a private log and a shared one is sent in pieces, one for each audience, under the same stamp.

**Weighed.**
- *Effects as records of their own.* Closest to the philosophy's wording, but two phones editing one payment can leave halves that do not balance.
- *Whole-record writes.* Simpler, but moving a task on one phone and renaming it on another loses one of the two.
- *Going back to an earlier copy.* Exact on one device, and wipes out what other devices did since.

**Why.** In the spike, random histories on three devices always ended the same, always balanced, and always undid exactly.

**What would change our mind.** Snapshots that cannot keep who wrote each field, or changes so large that sending them is slow.
