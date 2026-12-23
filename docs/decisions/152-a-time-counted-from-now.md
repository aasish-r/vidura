# 152 · A time counted from now is read on the phone, or offered first

23 December 2026 · team I1, on the owner's first try on a real phone. The core for English and Hindi is G1's (`from-now.ts`)

**The rule.** Nobody is asked back what they said. "Drink water in 3 minutes", in any order, in English, Hindi and Telugu, is set for that minute, and the answer says it: "I will remind you to drink water at 15:29." The name never holds the time.

| Weighed | For | Against |
| --- | --- | --- |
| **Set it when every word about the time was understood, else offer it first** *(chosen)* | A wrong minute is never set, and a right one is one tap | A duration may be offered as a time: "remind me to meditate 10 minutes" |
| Set the first number that stands beside "minutes" | Reads more | "Walk for 30 minutes" rings in half an hour |
| Let a model read it | Nothing to build | Not there without one, and three minutes are over while it reads |

- **Sure** (`soon.ts`): one length, understood whole; a word that says it is counted from now, or the word "reminder" right before it; somebody asked to be reminded; and no other time in the sentence.
- **Not sure:** it stands on the list, and the first button is what was heard: "In 10 minutes, 15:36". Two numbers side by side, a figure left over, "or", "about": not sure. Counted from something else ("khane ke 1 ghante baad"): never offered. The question rings at that hour if nobody has answered.
- **Nothing was said:** in 10 minutes, in 1 hour, this evening, tomorrow morning. The first two count from the tap, so a locked phone does not show them.
- **"Another time"** takes the day and the hour in one step, with today chosen. An hour that is over is said there.
- **It rings.** What somebody wants in a few minutes is something to do, also without the word "remind". "Dentist in two hours" stays an appointment.
- **A tablet** goes its own way: one dose, "this once", or said back and asked.

**Security.** Nothing new can be read, and less goes to a model: a sure sentence is never sent. If it fails, something rings at a wrong minute; the answer names the minute, with Undo.

Held by: `packages/engine/test/reminds.test.ts` "sixty everyday sentences"; `packages/engine/test/reminds.test.ts` "is the first choice, with its hour"; `packages/engine/test/reminds.test.ts` "never offered as one"; `packages/engine/test/reminds.test.ts` "in one step"

**What would change our mind.** People who tap another button than the first when their own time stands there.

**Not checked.** A real phone, and native speakers for every sentence that is not English.
