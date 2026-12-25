# 074 "Take out the bins every Tuesday at 8 pm" never rings

**When: before the first invite. Size: two hours.** The same online and on `main`. Without a model: no yes given yet, no connection, or no answer in time. For whoever has `shapes.ts` next, together with the dates in #130.

**What is wrong.** A task with an hour rings, an appointment does not (`first-week.md`, `ringsAt`). The phone knows 18 beginnings of a task: call, buy, clean, water and so on. **Any other chore with a day and an hour becomes an appointment, and is silent.** The answer does not say so: "Noted. I will put taking out the bins in your day every Tuesday at 20:00."

**Proof.** [`074/chores.mts`](074/chores.mts): twenty chores, each said in several ways, all at 8 pm.

| Said | Ring | Filed and silent | Only a note |
| --- | --- | --- | --- |
| every day | 14 | 0 | 6 |
| every Tuesday; every weekday; on Mondays and Thursdays; on the 5th of every month; tomorrow (five times twenty) | 30 | **40** | 30 |
| "Every Tuesday at 8 pm take out the bins" | 0 | 0 | 20 |
| "Remind me to …" every Tuesday | 19, and one is asked | 0 | 0 |

So "Walk the dog **every day** at 8 pm" rings, and "**tomorrow** at 8 pm" does not.

**A second road to the same silence.** "Take Bruno every evening at 7" rings, and asks "Is Bruno a medicine?". After "No" it is an appointment and **stops ringing**, while "Take Bruno for a walk every evening at 7" rings.

**Why nobody saw it.** Of the 5,664 sentences that `same-sentences` plays, **none** changes with the mend below. Our sets hold no plain chore of this form.

**What it costs to leave it.** The bins stay in the house, and the person had been told "Noted". That is the first bad day of somebody busy, and they cannot see why.

**The smallest change,** tried: [`074/chores.patch`](074/chores.patch), four lines.
1. In `shapes.ts`: a word, perhaps "out" or "up", then "the", "my" or "a" and a thing, with an hour, is something to do. Where people meet stays an appointment: "Meet the accountant", "See the doctor", "Dinner at the club", "Lunch with the team", "Watch the match" were played and stay.
2. In `isIt`: "No, it is no medicine" leaves a task. Where two medicines of one sentence are asked about, `turn.ts` adds the plain one by itself (line 597): that road I did not change or play.

**With it in: 40 silent became 0,** and "No" leaves a ring. All 2,072 tests of `assistant` and `engine`: none red, one is skipped as before.

**To bring along:** the table as a test, a planted fault for each of the two, and the 160 sentences in the evaluation sets, so that `same-sentences` sees them from now on.

**Left open.** The 30 and the 20 that are only notes: nothing is lost there, and it is said ("I did not understand it"). "Pay", "send", "order" and "email" are left out on purpose, because Vidura does none of them. But "Pay the cleaner every Tuesday at 8 pm" is something to remember, as "pay the rent" is. "Change the sheets" falls out because "change" is kept for changing a record; why "Feed the fish" does, I did not look. The day in front belongs to #130. A chore without "the", such as "Practise piano on Friday at 6", stays an appointment. English only. What a model makes of these sentences I did not try.

**The four questions:** nothing new is read, kept or sent. A thing that rings and need not have has "Done" on it, and an Undo.
