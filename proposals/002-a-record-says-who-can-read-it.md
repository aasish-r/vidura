# 002 A record can say that an older Vidura must leave it alone

**When: now. The first release has to know this; it cannot be taught later. Size: some hours, after `build/fix-records` is joined.**

**What is wrong.** A web page is new after one load. A phone app waits for its owner. So a laptop will write records that the phone does not know, and the phone is what rings. Unknown fields are kept, which is good, but nothing tells the phone that it has not understood.

**Proof.** The same result on `build/first` e13bad9 and `build/fix-records` 12f236b, unless said otherwise.

1. **A dose.** A tablet every day at 08:00, to which a later version adds an evening dose as a new field in `rule`. The older phone rings at 08:00 only. No word in the bell.
2. **A yearly rule.** On `build/first` it is shown nowhere and nothing is said. On `build/fix-records` the bell says: "It is in no page and no sum. If it matters, forget it and say it once more", with "Forget it". I pressed it: the record was gone on the newer device as well, for good. Decision 064 keeps such a record *because* a newer version may read it, and its only button destroys it.
3. **A new kind of witness.** `trust()` in `proof.ts` gives an unknown kind 9 and a bank statement 8 (`indexOf` answers -1). A payment first seen as "photo" with 600 stays 600 when the statement says 612.40. With "said" it becomes 612.40.
4. **Moving and ticking** write `when` whole, so an unknown part inside it is lost (33 of the example's records on a move, 16 on a tick). Outside such a field nothing was lost in about 2,200 commands.

**The smallest change.** One optional field on every record, `format`. Absent means 1. A version sets it only where an older one would do harm by not understanding. `sound()` refuses a higher number than its own, and decision 064 does the rest. The bell then says "A newer Vidura wrote it. Update this one, and it is shown", with no button. Unknown witnesses get the lowest trust.

I tried the field: 9 lines added and 5 changed, in 4 files. The bell says so, "Forget" is refused, and the full test run fails only on the two tests that fail on 12f236b without it. Thrown away.

With it, one rule for `schema.ts`: *a new meaning is either harmless when ignored, or it is marked.* A medicine that is set aside does not ring on the older phone, so a second dose is better written as a second routine that every version can read.

**Touches.** `schema.ts`, `proof.ts`, `bell.ts`, `lines.ts`, `host.ts`. V2's area.
