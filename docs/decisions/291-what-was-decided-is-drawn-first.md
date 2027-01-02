# 291: What somebody has decided is drawn before it is saved

**The owner, 2 January 2027:** "People won't ask an AI what to do. They need the AI to show them what happens when they choose something and replan around that."

Held by: `packages/engine/test/stated.test.ts` "saves nothing before the tap", "it is spent only once it is ticked", "what moves nothing is written down at once", "never moves: it is named"; `apps/web/e2e/stated-choice.spec.ts` "one tap keeps it, and Undo brings the evening back"; `packages/engine/test/trip.test.ts` "the whole sentence opens one view", "the money is counted once", "it is written down at once"; `apps/web/e2e/wedding.spec.ts` "the sentence opens one view"

## The choice

- **The AI says what it is, and the device whether anything gives way.** "Film with Asha tonight, 600 rupees" is an event with a sum, as before. "I'm buying the new phone, 40,000" is a task with the kind `buy`. No act, field, call or version is new, so an older app files both as it always did.
- **It is drawn only where something moves, clashes, or is taken from a goal.** The plan with it stands first, the day as it is now beside it. One tap keeps it, in one change with one Undo. Everything else is written down at once. So is an event beside other things in one sentence, on a hard day and on Notes.
- **Not answered, it waits in the bell,** "not in your plan yet", until its day is over.
- **Something to buy is a task and no payment.** Kept, the next deposits of the goal are smaller, and it counts as spent once it is ticked.
- **Hours of work are no clash:** a meeting stands in them.
- **An evening out without an hour is drawn for about 19:30, and the line says that nobody gave one.** How long it takes is written nowhere (234).
- **Days away and what they go for are one choice.** The AI gives the days as one event with the kind `go`, and the wedding as another event on its day. No field and no version is new. The view has one line for each thing that moves (`look-lines.ts`): work, home, money, their own things. Keep writes all of it in one change, with the money once.
- **Both dates of a goal are arithmetic** on the deposits that are planned (`look-money.ts`). Where nobody has said how much is in it, no day is named.

## Weighed

- **The AI decides what is a choice and what an appointment.** One more thing to read wrongly, and the day already knows whether anything is in the way.
- **Write it down and offer the new plan afterwards.** Then the plan is changed before anybody has seen what it costs.

## What would change our mind

People who leave appointments unkept because they took the page for an answer.
