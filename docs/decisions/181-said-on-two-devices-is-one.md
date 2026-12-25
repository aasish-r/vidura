# 181. What was said on two devices is one

**Choice.** When something comes in from another device, two medicines, salaries or bills become one if they were first written on different devices and have the same name, person, days, hour and, for money, sum (`both-said.ts`, called by `met` in `host.ts`).
- **The one with the lower id stays,** on every device. So two devices that do it at once never each take off the other's.
- **The marks of a day are worked out and not carried over:** all that was done to that day on either record and not taken back is played again in its order, as if it had been done to one. Taken stays taken until somebody who saw it says otherwise. So an Undo, one that is itself taken back, and a mark that comes late need no rule of their own. The earlier first day stays, or today's dose would be silent.
- **It is said once, in the bell,** with "They are two" beside it. That answer is kept, and nothing makes them one again.
- **In doubt there are two again:** when the one that stayed is taken back, or when somebody who had not heard of it changed the one that went, or stopped the one that stayed before the other was told. Clocks differ, so an hour is left for that.
- Forgetting the one takes the other along. It has the same name.

**Why.** Somebody who uses the browser first and the phone later said their medicine twice. It was marked as taken, and the phone rang for it again.

**Weighed.**
- *Copy each mark over once.* This was built first. An Undo then missed the copy, and the mend for that took away a later "taken", so the tablet rang again. Two readings found it. A history for each record, and then the better of the two, was next, and an untick did not hold.
- *Fold them only where they are shown.* Nothing would be written, but every page, sum and ring would have to do it, and one that forgot would ring.
- *Ask first.* Until somebody answers, the tablet rings twice, and that is the harm.
- *End the second one, as if it had been stopped.* "Stopped" is something the person says, and a stopped medicine can be begun again.

**Not covered.** What is only nearly the same, another hour or another sum. People who are on both devices. Something else that repeats, such as a guitar lesson.

**What would change our mind.** Somebody who truly takes the same medicine twice at one minute and tells one device each.

Held by: `packages/engine/test/both-said.test.ts` "it is as if the medicine had been told once"; `packages/engine/test/both-said.test.ts` "a third device that knew only one of them"; `packages/engine/test/both-said.test.ts` "said once in the bell"
