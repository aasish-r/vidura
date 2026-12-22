# 008 A later field for a person's own words merges on the first release too

**When: now. Only the first release can learn it. Size: an hour.**

**What is wrong.** Two devices that write the same field while apart: for a person's own words both versions are kept, and for everything else the newest wins. Which fields hold words is a fixed list, `WORDS` in `schema.ts`: name, text, told. A later version that adds a fourth one merges it one way, and the first release merges it the other way.

**Proof.** A copy of `core` with one more name in the list, `why`, beside the core of today. The same on `build/fix-records` 2fb2f44 and `build/fix-server` 5ac4b49.

| While apart | Later version | First release | Checksums |
| --- | --- | --- | --- |
| Both write `why` | keeps both | keeps the newest | differ |
| One writes `why`, the other deletes the record | **the record is there** | **the record is gone** | differ |
| Both rows again, with two later versions | the same on both | | the same |

**What it costs to leave.** The person sees a task on the laptop that is gone on the phone. Since issue 12 they also read "Two of your devices do not hold quite the same", and tidying the locked copy stops, which is what takes forgotten words off the server. All of it for a field that was added properly. Phone apps wait for their owner, so mixed versions will be normal.

Issue 10 does not cover it. A record marked as too new is put aside whole, which is far too much for one more note on a task.

**The smallest change.** Words are known by the name of their field. Beside the list stands one rule: *a field whose name ends in `Words` holds a person's own words.*

```ts
export const isWords = (f: string): boolean => WORDS.has(f) || f.endsWith('Words');
```

`store.ts` asks `isWords(f)` where it asked `WORDS.has(f)`. I tried it on 2fb2f44: one line added and six changed. All rows of the table then agree. 89 tests of core, 72 of sync and 353 of the engine pass, and the types are clean. Thrown away.

With it, one sentence for `schema.ts` and `docs/architecture.md`, beside the rule from issue 10, and one test like the table above.

**Weighed.** A mark on each write also works and makes every box larger. Reading it from `over` does not work, because the first version of a text has none.

**Touches.** `schema.ts`, `store.ts`. V2's area, best before `build/fix-records` is joined and before the saved life of issue 9 is made.
