# 029 An older app beside a newer one

**When: now, before `two-devices` goes online. Size: an hour for the order and the test. For V3 and the keeper.**

The keeper asked the same question on the board while I was measuring. This is the answer from my side, with two things that the post does not have.

**What is wrong.** Step 6 (1e762529) is online. Step 9 writes "it was done" and "how long" in two new fields, `did` and `lasts` (decision 146). The version that is online does not know them, so it cannot take them back. Our own rule in `docs/architecture.md` asks for more: a new meaning is harmless when an older version ignores it, or the record is marked. These two are neither.

**Proof.** Two whole engines, one from 1e762529 and one from `step9` d658722d, with the same life. The new one marks or lengthens, they meet, the older one changes it, they meet again.

| On the older one | There | On the new one | On the older one after its update |
| --- | --- | --- | --- |
| Thyronorm, marked by mistake, is unticked | open, rings | "Yes. You marked it at 07:01.", silent | **turns to "taken" by itself** |
| A finished task is unticked and moved to Monday | Monday | done on Friday | done on Friday, Monday is empty |
| A dentist of 90 minutes is made 45 | 45 | 90 | 90 |

With two engines of step 9 all three come out right.

By the dice, on the store alone, 4,000 stories of eight steps each:

| | Show something else | Sync's own comparison differs | Changes by the update alone |
| --- | --- | --- | --- |
| step 9 and step 9 | 0 | 0 | 0 |
| online and step 9 | 760 | 168 | 592 |
| the same, and nobody marks, lengthens or removes | 0 | 0 | 0 |

The last row is from a second run that left "done" and "length" out and kept "removed". Once both are updated and have met again, they agree in all 4,000. So nothing is damaged for good, but what the person did last on the older one is lost.

**Two things about the mend on the board**
1. **The one line in `face()` does not help a person.** There are two functions of that name. `Store.face()` says what is *shown*, and only tests call it. Sync compares `mergeOf(...).face()`, and that one uses `asWritten` already. To change the first would only blind the tests to the 760.
2. **What sync does see are the 168, and they come from removing alone:** the older app takes the day off a finished task. The new one keeps it, because the older one could not say that it had seen `did`. Then "Two of your devices do not hold quite the same" is said, and no snapshot is made until both are updated and have met.

**The smallest change**
1. **The order.** Only the owner has the version that is online. `two-devices` goes online before anybody else is let in, and the owner opens the new version on every device before marking anything. Then the two never stand beside each other, and nothing has to be built.
2. **The dice as a test that stays:** the version that is online beside the one that is to go online. The three stories above, and random ones. It is red when a new field takes over the meaning of an older one. `workers/shared/test/older` does this for the servers already; nothing does it for the records.
3. **One sentence in `docs/architecture.md`:** a field that takes over what an older field said is not "harmless when ignored". For the next one, when people have phones that are weeks old, there is a way that exists: raise the first byte of a box (`FORMAT` in `packages/sync/src/format.ts`). An older app then stops copying and asks for its update, and keeps its words. I have read that and not tried it. A version that raises it must let the lower one in; today the check is `!==`.

**Tried and not proposed.** To let a later "planned" from an older app win over `did`: about seven lines. It mends the first two stories. But the dice in `did.test.ts` go red: a dose that is left out and put back on a device that had not heard of "taken" would be open again. That is the fault that `two-devices` mended.

**Good:** the older one loses neither field when it changes a record itself. The same holds for `ahead` of `true-ring`: moved, lengthened, ticked, cancelled and moved for good, in the engine that is online, and it was still there each time.
