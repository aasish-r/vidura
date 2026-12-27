# 137: One sentence on two devices has one answer

**V4, 22 December 2026.** Issue 58, from the architect's proposal 020.

**What was wrong.** A phone and a laptop can work on the same sentence before they have met: both were offline when it was said, or the question under it was answered on both. Each gave what it filed an id by chance. After they had met, a daily tablet rang at two hours, for good, and one payment stood twice. An Undo took back one of the two.

**The choice.** Three parts, each needed.

1. **An id is worked out and not drawn** (`idsFrom` in `deeds.ts`): from the sentence's seed, the kind of record and a number. The seed is there by chance, in a field of the sentence, so both devices have it, and it goes with the sentence: from the ids that are left nobody can work out which kind of record it had made. Two devices that read the same write the same record. No sum is in it. The proposal had put the amount there; but what is forgotten leaves its id behind, and from an id with a sum in it the sum could be guessed.
2. **An answer says which changes it knew of** (`Reply.counts`). When something comes in from another device, every sentence whose answer and whose records do not say the same is evened out (`twins.ts`, `agree` in `store.ts`): the later answer stands, whole, and what it did not know of is taken off the records. A question gives way to an answer that is there, whichever is later. Whoever takes a sentence back on one device has meant the sentence, and the other device's reading goes too. **But not a word that came later:** who taps an answer on the other device, after that Undo and without having heard of it, has the last word, and what was taken back is there again (#190, 27 December). No tablet falls silent because two devices had not met. Held by: `packages/engine/test/twins.test.ts` "and later its tablet is chosen".
3. **A device listens before it reads.** A sentence that waits is read only after this device has heard what the others did, for three seconds at the most.

**Medicines:** only the hours of the answer that stands ring. **Money:** a sum that only the other device had read is asked about, with one tap for each way: this, that, or both. Until then one of them counts. An Undo of the tap takes the whole answer back, also what stood before it was asked ("both", "file it too"): nobody had confirmed that by itself (#87).

**A better reading of the same sentence is no Undo any more.** The new answer just does not count the old one. It had to be so: an Undo on one device would have reached into an answer of the other that stands.

## Why it comes out the same on every device

`agree` says what the records should be and not what to turn back. Two devices may do it at once, in any order, and once more changes nothing. Every value keeps the change it comes from, so the Undo of the answer that stands still takes everything back. What somebody has worked on since is left alone.

## Weighed

- **Only the ids** (the proposal, seven lines): right where both read the same. Where they read differently both readings stood, and that is where a tablet rings twice.
- **The sum in the id:** see above.
- **To hide the rival when something is drawn, and write nothing:** every page, sum, search and ring would have to know of it.
- **One device does the reading for all:** it may be in a drawer.

## What it does not do

- Two sentences about the same thing, one said on each device, are two sentences. A medicine that is said twice is known by its name, as before.
- What stood twice before this version stays twice. Nobody can tell it from two real payments.
- An answer older than this version says nothing about what it knew of, and is left alone. So is one whose old values have left the history, after thirty days.
- A device with an older version keeps giving ids by chance until it is updated.

## Found on the way

- A change that is written in the middle of another one's way to the vault breaks that one. The words said once more after a forget were written there too. Both come right after it now.
- One device takes off what was filed for the time being, the other one confirms it later: no change was unknown to anybody, and the payment was gone. Only the dice found that.

**What would change our mind:** people who are asked about sums often. Then the two readings differ more than we think, and the reading is what has to be mended.
