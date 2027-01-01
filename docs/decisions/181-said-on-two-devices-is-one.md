# 181. What was said on two devices is one

**Choice.** When something comes in from another device, two medicines, salaries or bills become one if they were first written on different devices and have the same name, person, days, hour and, for money, sum (`both-said.ts`, called by `met` in `host.ts`).
- **The one with the lower id stays,** on every device. So two devices that do it at once never each take off the other's.
- **The marks of a day are worked out and not carried over:** all that was done to that day on either record and not taken back is played again in its order, as if it had been done to one. Taken stays taken until somebody who saw it says otherwise. So an Undo, one that is itself taken back, and a mark that comes late need no rule of their own. The earlier first day stays, or today's dose would be silent.
- **It is said once, in the bell,** with "They are two" beside it. That answer is kept, and nothing makes them one again.
- **In doubt there are two again:** when the one that stayed is taken back, or when somebody who had not heard of it changed the one that went, or stopped the one that stayed before the other was told. Clocks differ, so an hour is left for that.
- Forgetting the one takes the other along. It has the same name.

**One dose, too** (27 December, `one-dose.ts`). A dose that is no turn of a rule, on the day the medicine is begun or of one for when it is needed, was a record of each device, so one tablet stood there twice. A tick of a rule was one already.
- **The same minute is one tablet,** or no hour at all, where the medicine has a single hour a day. A tick stands before a record beside it, one with an hour before one without, and then the lower id. It is not said in the bell, as with a tick.
- **In doubt there are two:** another minute, a medicine with several hours a day and no hour said, two that one device told, and one more that was told after the first was heard of. That one gets the minute it was told, so it can be known from one that had heard of nothing. Two that were one warn for nothing, but one that was two could lead to a third.
- **An Undo takes back its own word.** The dose stands as long as the other device's word does, and the answer says so.
- **What was taken back stays taken back, whoever puts it up again** (2 January 2027). While two devices were apart, one took its dose back; the other, which had not heard of it, had told the same one, taken the first off for it and then taken its own back, so it put the first up again. That was written later and won over the Undo: one tablet more than was taken, and two where it was told once more. Such a dose is taken off again as part of that very Undo, so an Undo of the Undo still brings it back. The same holds for one that was deleted by hand.

**Why.** Somebody who uses the browser first and the phone later said their medicine twice. It was marked as taken, and the phone rang for it again.

**Weighed.**
- *Copy each mark over once.* This was built first. An Undo then missed the copy, and the mend for that took away a later "taken", so the tablet rang again. Two readings found it. A history for each record, and then the better of the two, was next, and an untick did not hold.
- *Fold them only where they are shown.* Nothing would be written, but every page, sum and ring would have to do it, and one that forgot would ring.
- *Ask first.* Until somebody answers, the tablet rings twice, and that is the harm.
- *End the second one, as if it had been stopped.* "Stopped" is something the person says, and a stopped medicine can be begun again.

**Not covered.** What is only nearly the same, another hour or another sum. The same dose told twice on one device: it stands there twice. A medicine that was itself told on both while apart, on one before its hour and on the other after it, and only the second was told that it was taken: the mark is there once, and today's turn of the first stays open on the day. It does not ring any more where the medicine has one hour a day (`taken-apart.ts`, 28 December); with several, nobody knows which was meant, and it rings. People who are on both devices. Something else that repeats, such as a guitar lesson.

**What would change our mind.** Somebody who truly takes the same medicine twice at one minute and tells one device each.

Held by: `packages/engine/test/both-said.test.ts` "it is as if the medicine had been told once"; `packages/engine/test/both-said.test.ts` "a third device that knew only one of them"; `packages/engine/test/both-said.test.ts` "said once in the bell"; `packages/engine/test/one-dose.test.ts` "the same dose told on two devices apart"; `packages/engine/test/one-dose.test.ts` "in any doubt there are two"; `packages/engine/test/one-dose.test.ts` "it still stands"; `packages/engine/test/one-dose.test.ts` "taken back where it was told"; `packages/engine/test/one-dose.test.ts` "deleted by hand where it was told"
