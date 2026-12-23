# 023 Who is offered a ring gets one

**When: before the first testers. Size: an hour, once the lead has chosen. For whoever has the offers (I1) or the agenda.**

**Looked at again on 23 December, 02:20, `trial/next` f4b7ece9 and `build/true-ring` d57c873c: still true, and now one line.** The lead said at 01:42 that appointments do not ring, as designed, and that the testers' weeks will show what people expect. Until that is decided the offer must not promise it, which is way 2 below. `true-ring` has the function for it already: `toRing` in `ringing.ts` asks the agenda's own rule. In `underAnswer` (`first.ts`), `made.filter((r) => toRing(c, r))` before the hours are looked at. Tried and thrown away: the dentist is no longer offered a ring and gets the next offer, the calendar; the plants at seven still get theirs. Two tests in `first.test.ts` go red, the two that hold the false promise. For I1, with `true-ring`.

**What is wrong.** Two places decide by themselves what rings, and they do not agree.

- `underAnswer` in `first.ts` offers to ring for **everything that has an hour**.
- `agendaOf` in `agenda.ts` rings for medicines and tasks. "An appointment has its row in the day", it says, and that is on purpose.

**Proof.** The engine at `trial/next` 19702fae, and the agenda also on `build/hours` c301cfa. The readings are invented, no model was called.

| Said | Offered | Rings |
| --- | --- | --- |
| Dentist on Friday at four | "To ring you at 16:00, I need your phone's leave." | **never** |
| Gym every Monday at 7am | the same offer, by the same rule | **never** |
| Dentist on Friday at 5 pm, **remind me an hour before** | the same | **never** |
| Call the bank on Friday at five | the same | 17:00 |

After "Allow" the page says "Good. I will ring you." `first.test.ts` holds the offer for exactly this sentence, the dentist. `phone.test.ts` holds that such a thing stays silent. Both are green, and nobody holds the two together.

It also depends on chance: "Yoga every day at 7 am" rings, because a reader gives no day there and it becomes a task. "Gym every Monday at 7am" does not.

**What it costs to leave.** Somebody allows notifications for the dentist, reads "I will ring you", relies on it, and misses the dentist. It is likely to be one of the first sentences that a tester says, and nobody trusts the tablet's ring after that.

**Two ways, for the lead:**

1. **An appointment with an hour rings too, when somebody said it here.** What comes from a calendar stays silent, because the calendar rings. I would choose this one: it makes the promise true, and it is what people expect of "I will ring you". What is open is *when*: at the hour itself is too late for a dentist. "An hour before", when it was said, is easy; otherwise an hour before, and the answer says so.
2. **Only the promise is mended:** the offer comes only when the agenda has an entry for what was just said, and "remind me" with an appointment gets "This does not ring yet. When shall I remind you?", which exists.

In both ways the offer asks **the agenda** and not its own rule. Then it cannot promise what does not ring, whatever is added later.

**The same fault once more, by reading only:** the question about ringing above the say bar (`mayRing` in `apps/web/src/phone.ts`) does not look at whether the offer was already refused. `first-week.md` promises that a no "is not asked again".

**A test:** for each sentence in a list, what the offer names has an entry in the agenda. **A break:** the offer looks at the hour alone.

**Not checked.** A real phone, and the browser.
