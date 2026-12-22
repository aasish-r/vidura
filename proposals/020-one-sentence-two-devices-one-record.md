# 020 One sentence on two devices makes one record

**When: now, before the first testers with a phone and a laptop, and with `build/hours`. Size: half a day with its tests. For V1 or V2.**

**What is wrong.** Each device gives what it files an id by chance. When two devices work on the same sentence before they have met, everything in it is filed twice. Decision 044 names this case and says that "the later record stands, as for every field". That is true of the answer. It is not true of what the sentence filed.

**Proof.** Two engines with the real vault code and a server in memory. No model was called.

| The same sentence, on phone and laptop | On record after they met |
| --- | --- |
| "thyroid tablet at 6", evening said on the laptop, morning on the phone (`build/hours` f106b5f) | **two tablets a day, for good: it rings at 06:00 and at 18:00.** The answer names 06:00 only |
| "Gave the plumber 400 for fixing the tap", read on both (`trial/next` 4ef57b7) | ₹400 twice |
| "Lent Kiran 2,000 till payday", the same | lent twice, and two Kirans |
| A task, a daily tablet, the same | twice. The tablet has one hour, so it rings once |

Undo takes back one of the two. The other stays, and nobody is told.

**How it comes about.**

- *The question about the hour.* The phone goes on asking while its app is closed, also when the laptop has the answer. So a second answer is no rare thing: the phone asks for it.
- *A sentence that waits,* for example until the day's readings are free again. When a page comes to the front, `worker.ts` calls `tick()`, which reads what waits, before `wake()`, which fetches what the other device did.

How often two devices are awake with the same waiting sentence is **not known**.

**The smallest change.** I tried it on `build/hours` and threw it away: 7 lines in two files.

1. `deeds.ts`: the id of a new record is made from the sentence's id, the kind of record, for money its amount, and a number, instead of by chance. An id that is taken is passed over.
2. `store.ts`, `undo`: when a record is taken back, the words that another device wrote for the same sentence go too. Without this the record stays after Undo, and nothing says so.

With it, each row above is one record on both devices, the later hour stands, and in the rows of the waiting sentences one Undo takes it back. All 511 tests of the engine and 95 of the core pass, and the types.

**A trap I fell into.** Without the amount in the id, "400 for milk, later 90 for bread" lost the milk when the second device had read only the bread. With the amount both stand.

**What is left.** When the two devices read a sentence *differently*, both readings stand, and one Undo does not take back all of it. "Only today" on one device and "every day" on the other leaves two lines, at one hour, and it rings once.

**A test:** the rows above, and a random one: two devices, any answers, any order, then they meet. No sentence has more records than it has on one device, and no medicine has two hours that one sentence gave it. **A break:** the id comes by chance again.

**Why now.** The ids are in the records. What was filed twice before the change stays twice, and nobody can tell it from two real payments.

**Touches.** `deeds.ts`, `undo` in `store.ts`, the line in 044. `legsFor` and the ways of a choice make ids elsewhere: I did not look at those.

**Not checked.** The page and the browsers, the breaks, syncing the long way, a real phone.
