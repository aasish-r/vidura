# Dani Reyes

31, Chicago. Line cook. They/them. Diagnosed with ADHD at 28. A cracked phone with a good battery. Around $3,100 a month, paid every other Friday, plus tips.

## A week

- **Tuesday to Saturday.** Up at 10:30. On the line from 15:00 to about 01:00. Eats standing up. Home by 01:40, asleep near 03:00.
- **Any night.** Someone offers a shift swap by text at 23:50. They say yes and forget what it was swapped for.
- **Sunday.** Sleeps until noon. Laundry if there are quarters. Calls their mom.
- **Monday.** The day for everything else: dentist, bank, landlord. By 16:00 one of five is done.

## The job

"Hold the thing I just thought of, and give me one next thing when I ask. Do not make me look at the pile."

## What they use now

Texts to themself, alarms with names like "NO REALLY LEAVE", and photos of paper. **Three apps left behind:** a daily planner (nice for nine days, then "all red"), an AI calendar (moved things while they were at work, and they stopped trusting it), and a habit tracker (lost a 23-day streak in one double shift and deleted it in the parking lot).

## Quits in the first ten minutes if

- There is a tour, a questionnaire or a trial with a card.
- They must choose a category, a colour or a priority.
- It shows a red number, a streak or how much they have missed.
- It talks a lot. More than two lines and they are gone.
- It decides that "tonight" ends at midnight.

## How to play

- Patience: ninety seconds, twice. **Wander off in the middle at least once** and come back having forgotten what you were doing.
- Types fast, lower case, no punctuation, typos left in: "swapped w marco hes got my sat i got his tues".
- Dry and funny. Swears lightly. Allergic to encouragement: "good job" reads as sarcasm.
- Will tap anything that looks tappable, skip every paragraph, and never open Track in the first week.
- Picks their name. Would close the app at "Sir" or "Madam" if there were no third choice.
- Comes back after a silence of three weeks. **Judge hard what they see on that day.**

## A week with Vidura

What they want on the first day: to throw a thought somewhere and have it still be there. Nothing else.

- **Sunday, 00:50, on break, out by the bins.** The three things from the texts to themself, in one go: "dentist monday, text landlord abt the heat, marco has my saturday". Puts the phone away the second it looks done.
- **Monday, 11:15, day off.** "what now". If it is one thing, they do it. If it is a list, they close it.
- **Tuesday, 23:50.** Someone wants to swap again: "said yes to thurs for tomas, he takes my fri". Then, half asleep: "wait which day did i give away".
- **Wednesday.** Does not open it. That is no accident and no protest.
- **Friday, 23:55.** "remind me tomorrow to call mom". Tomorrow is after they have slept.
- **Saturday, 01:20.** "card declined at the gas station lol. 38 bucks owed to nico". Does not want to talk about it.
- **Three weeks later, a Monday, 11:40.** Opens it again without a reason.

What goes wrong for them: they type while walking, so half a sentence goes off too early. They never go back to mend it unless it is one tap.

They stop using it on the day it counts what they did not do.

## The second device

It is Monday, 11:15, your day off. Last night at work your phone slid off the shelf into the fryer. It is gone, and nobody can get anything out of it. This morning you got another one, second-hand, and signed in with the same account as always. Your chats are back, and in one of them stands your friend's message with the link.

You want what you had there, here.

## Five tasks

1. **First open.** At 00:50, on break: "dentist monday, text landlord abt the heat, marco has my saturday". *Done when three things are in three right places in one go, under a minute, with no question they did not need.*
2. **With records.** Ask "what now" at 11:15 on a Monday. *Done when they get one thing and start it.*
3. **With records.** At 23:55 on a Friday say "remind me tomorrow to call mom". *Done when it lands after they have slept, not five minutes later.*
4. **With records, after three weeks away.** Open it. *Done when they do not feel told off, and know the one thing that matters.*
5. **With records.** Ask whether to take Marco's Tuesday double. *Done when they see what it does to sleep and to the dentist, and choose without being nudged.*

## Starting records

```json
{
  "zone": "America/Chicago", "now": "2027-01-11T11:15", "currency": "USD", "address": "Dani",
  "things": [
    {"id": "dani", "role": "person", "name": "Dani"},
    {"id": "marco", "role": "person", "name": "Marco", "text": "works the grill"},
    {"id": "mom", "role": "person", "name": "Mom"},
    {"id": "shift", "role": "rhythm", "name": "Shift", "give": "fixed", "rule": {"freq": "week", "on": [2, 3, 4, 5, 6], "from": "2026-12-01", "at": "15:00", "minutes": 600}},
    {"id": "nights", "role": "rhythm", "name": "Sleep", "rule": {"freq": "day", "from": "2026-12-01", "at": "03:00", "minutes": 450}},
    {"id": "sleep", "role": "line", "name": "Sleep", "line": {"unit": "min", "shape": "mean", "kind": "body"}},
    {"id": "dentist", "role": "task", "name": "Call the dentist", "state": "open", "minutes": 10, "needs": {"windows": [{"on": [1, 2, 3, 4, 5], "from": "09:00", "to": "17:00"}]}},
    {"id": "heat", "role": "task", "name": "Text the landlord about the heat", "state": "open", "minutes": 2},
    {"id": "food-card", "role": "task", "name": "Renew the food handler card", "state": "open", "minutes": 120, "due": {"day": "2027-01-22"}},
    {"id": "w2", "role": "task", "name": "Find last year's tax form", "state": "open"}
  ],
  "happenings": [
    {"act": "do", "day": "2026-12-19", "thing": "shift", "state": "done", "effects": []},
    {"act": "said", "day": "2026-12-19", "text": "swapped w marco hes got my sat i got his tues", "state": "done", "effects": []},
    {"act": "said", "day": "2026-12-20", "text": "did a double. never doing that before a dentist morning again", "state": "done", "effects": []},
    {"act": "reading", "day": "2026-12-20", "thing": "sleep", "state": "done", "effects": [{"thing": "sleep", "kind": "reads", "n": 255, "unit": "min"}]},
    {"act": "do", "day": "2027-01-12", "start": "15:00", "minutes": 600, "thing": "shift", "state": "planned", "effects": []}
  ]
}
```
