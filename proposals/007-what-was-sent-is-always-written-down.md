# 007 What was sent is always written down

**When: now, before the first testers. A promise on the privacy page is not true. Size: an hour or two.**

**What is wrong.** The privacy page says: "Under each answer that used a model, 'What I used' shows word for word what was sent." A sentence that is said without a connection is sent later, by itself. When that second reading changes nothing, or takes too long, what was sent is not written down.

**Proof.** Same result on `build/first` 2e7522f and `build/fix-server` 5ac4b49. "Lunch 400", with a yes to the model:

| | Went out | "What I used" | In the list under "What leaves" |
| --- | --- | --- | --- |
| Read at once | yes | the exact words | yes |
| Offline, read later, the same result | yes | **"Nothing left this device for this answer."** | **no** |
| Offline, read later, too slow | yes | **the same** | **no** |

"Forget everything" follows from it. Read at once, it says that the model's provider may still hold what it read. Read later, it leaves that sentence out.

**The cause.** `again()` in `turn.ts` answers `null` for "nothing new", and the list of what went is lost with it. Each caller has to remember to pass it on. `readAgain()` in `turns.ts` cannot.

**The smallest change.** Write it down where it leaves and not where the answer is put together: `send` in `handsFor` (`turns.ts`) is the one place all jobs go through. I tried it there: 8 lines changed in one file, and all three rows and "Forget everything" are right. Thrown away. I did not run the whole test suite on it.

The same place would close two holes that I have only read and not tried: a fault of ours after the answer came (`catch` in `answer()` writes a reply without the list), and an app that is closed while it waits. For the second the note has to be written before the words go, which costs one more write to the disk for a sentence. Measure that first.

A test: whatever the model does (answers, is late, answers nonsense, or our own code fails), a sentence that went out is in the list. And a break for it.

**Good on the same page.** See `state.md`: I held most of its lines against the code, and this is the only one that I found untrue.

**Touches.** `packages/engine/src/turns.ts`. Whoever has it open, V4 or C4.
