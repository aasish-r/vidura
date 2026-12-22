# 084 · Going on without a box that does not open

22 December 2026 · team V3 · the code is in `packages/sync/src/sync.ts` (`goOn`) and `packages/core/src/store.ts` (`Gap`)

**Choice.** When a box does not open, copying stops on that device and the app says so. The person may say "go on without it". Then:
- It is this one device's choice. The box stays on the server.
- The device tells the others what it lacks. One that has it writes everything down afresh, and the lacking device reads that.
- A device that lacks something does not fold the box away, unless another device says it has what was in it, or every other device in the ring has met it and could not open it either.
- A box from a newer Vidura is never offered to be left out: that is "one update first". A box under a key this device has not fetched yet makes it fetch the key.

**Options weighed.**
- *Stop until someone mends it.* That is what it did. One bad box stopped every device for good.
- *Skip it without asking.* Words would be missing and nobody would know.
- *Let the server drop it.* The server cannot tell a bad box from a good one, and another device may still open it.

**What it costs.** While a device lacks something it does not compare its records with the others. A device that is in the ring and never opened again keeps a bad box on the server. Taking that device out ends the wait.

**What would change our mind.** Bad boxes in real use whose cause we cannot find.
