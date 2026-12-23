# 022 What comes again is filed on the days that were said, and said back in full

**When: before the first testers, after `build/hours`. Size: half a day. For V1. This answers the lead's question of 18:54: where do words go that found no field, for money and for appointments?**

**Looked at again on 23 December, 02:20, `trial/next` f4b7ece9: still true** for Physio (Mondays only) and the water tax (every month). When it is the very first sentence, a payment that comes again is answered worse still, without its sum: that is 026.

**The answer in short.** For what happens **once**, leave it as it is. For what **comes again**, use the gate's reading of days, which V1 has built already.

**Why the line runs there.** What happens once is seen on its day, and the sentence stands beside it. What comes again goes on for months, and nobody looks at the sentence any more.

**Proof 1: a reader cannot say it.** An act has room for one day, and for daily, weekdays, weekly or monthly. I gave the engine the best answer that this form allows (`build/hours` c301cfa, no model called):

| Said | Filed | Said back |
| --- | --- | --- |
| Physio every Monday and Thursday at 5 pm | Mondays | "Physio, Mon 28 at 17:00, weekly" |
| Yoga every day at 7 am except Sunday | every day | "Yoga, 07:00, daily" |
| Therapy every other Wednesday | every Wednesday | "weekly" |
| Team call every Friday, but not this Friday | this Friday too | "Fri 25 at 11:00, weekly" |
| Put out the bins every Tuesday and Friday | Tuesdays | "Tue 29, weekly" |
| Water tax 1,200 every three months | **every month** | **"₹1,200, Water tax, today."** |
| Rent 22,000 every month on the 1st | rightly | "₹22,000, Rent, Fri 1 Jan." |

The last two rows are the worst for money: **a payment that comes again is never said back as one that does**. A wrong rhythm cannot be seen, and it stands among what has to be paid.

How often people say such things is **not known**: of our 770 sentences 24 repeat. None of them is filed as a payment, and the only one that names two days (h12, "sat n sun") is something to remember. So no set could have found this.

**Proof 2: why not name every word that is left over, as for a medicine.** In 64 English sentences from our sets that file money or an appointment once, 42 have a word that stands in no field. In most of them nothing was lost: "electricity *came* to 2340", "*split* the cab". In a few something was ("the rest end of month he says"). My count is rough, but a question after two of three sentences is no calm app. With a tablet that price is right. Here it is not.

**The smallest change.** I tried part 1 on `build/hours`, with 021: 8 lines in 5 files, all tests green (the figures are in 021). Then I threw it away.

1. **The days are the person's own words.** `turn.ts` asks `rhythmIn` for everything that the reader says comes again, not only for a medicine. Physio, yoga and the bins are then right, and the answer is "Physio, every Monday and Thursday, at 17:00". Only when one act in the sentence repeats, or the days would go to the wrong one. The words are a file that is fetched when needed already, so **no opening gets heavier**.
2. **Every two weeks, every three months, every year.** The record can hold them (`every`; I tried `days()` with 3 and 12 months). Only the way there is missing. `ruleText` has to learn "every 3 months": today it would say "monthly".
3. **Money that comes again is said so:** "₹22,000, Rent, day 1, monthly."
4. **What is left over about the days is named,** and only that: "except", "but not", "if", "until", "every other", when no rule used them. It is filed, and the answer adds "I did not understand 'but not this Friday'". That line exists.

I did not try 2, 3 and 4.

**Two traps I fell into:**

- `rhythmIn` starts a rule today, and a reader starts it on the first day that counts. One test holds that. So where only one plain weekday was said, leave what the reader made.
- An appointment without a day becomes a task (`case 'event'` in `turn.ts`). My first version took the day out, and Physio moved to the list of tasks and began to ring. All tests were green. It has to stay an appointment when it has days.

**A set:** twenty sentences with days, half of them money, held against the *record* and not the reading. **A break:** `rhythmIn` is asked for medicines only.

**Found on the way:**

- **"Dentist on Friday at 5 pm, remind me an hour before"**, read as an appointment, rings not at all, and nobody says so: 023.
- **For #23:** "Paid 1,200 for the tickets for Sunday", read rightly as today, is put on *last* Sunday by our `lastDay`. In all 770 saved answers that rule changes nothing any more. So it can only do harm there: either "for" before the day stops it, or it goes.

**Not checked.** What the real reader writes for these sentences. Languages other than English in the engine; `rhythmIn` alone reads "somvar aur guruvar" and "los lunes y jueves" rightly.
