# 004 Copying that has stopped can start again, and a difference is told

**When: before the first testers. Size: half a day. For V3 or C3, whoever has the file open.**

**What is wrong.** Three things in `packages/sync/src/sync.ts` are built and joined to nothing.

1. **A fault is kept for ever.** `withheld`, `rolled-back`, `ring` and `refused` are written to disk, and each later round stops at once. The way out is `retry()`: "the person asked to try again, or an update is supposed to have fixed it". Nobody calls it, neither in the engine nor in the app, on `build/first` or on seven team branches I searched. `build/fix-server` f4b104d clears `broken` at each start, and only that one.
2. **`differs` is never read.** When two devices hold different records after the same boxes, the device notices and stops folding, silently. Folding is what takes forgotten words off the server. Decision 010 wants to look at another engine if "devices disagree in real use", and today we would never hear of it.
3. **A newer ring looks like a false one.** `rules.ts` answers a later version, or a new kind of change, with `RingError`. A newer box says "A newer Vidura is needed". A newer ring says "The server's copy does not fit what is here", which is untrue and frightening, and by point 1 it stays after the update.

**Proof.** On `build/first` e13bad9 and `build/fix-server` f4b104d: a ring change with `v: 2`, and one with an unknown `kind`, both give `RingError`. I let one device meet that error, opened it again as an updated app would be, with a good ring: still stopped. After `retry()` it went on and had everything.

**What it costs to leave.** One mistake of ours, mended the same evening, leaves the tester without a copy until they start afresh. The first release has to carry point 3, because it is the older device that must say it.

**The smallest change.**
- After a start with a new version of the app, look once more at any fault. A real one is found again in the next round.
- "Try again" beside the line that says copying has stopped. The line is there already.
- An unknown version or kind in a ring throws `TooNew`, so the loop says `update`.
- `differs` shows in the state of copying as one calm line, so that a tester can tell us.

**Not checked.** Whether V3 has some of this unpushed.
