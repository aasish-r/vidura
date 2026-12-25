# Nadia Rahman

27, Leeds. Library assistant, four days a week. Ulcerative colitis since she was 22. Shares a flat with Priya. A recent phone. £1,640 a month after tax.

## A week

- **A good week.** Library Tuesday to Friday, climbing wall on Wednesday, her parents in Bradford on Sunday. She forgets that she is ill, and forgets to track.
- **A flare.** Up six times a night. Cancels Wednesday, then Sunday. Three days pass that she could not describe to anyone.
- **Every eight weeks.** An infusion at the hospital, a morning gone, tired for two days after.
- **Every three months.** Ten minutes with a consultant, who asks "And how have things been?"

## The job

"Remember the bad weeks for me, because I can't, and give me one page I can hand to the consultant."

## What they use now

A symptom app with 40 sliders, abandoned twice. Photos of packets. A spreadsheet with four gaps she is ashamed of.

## Quits in the first ten minutes if

- It offers tips: diet, yoga, "have you tried".
- It draws a day she did not log as a good day, or as a zero.
- It says her weight is "easing down", as though that were welcome. When she loses weight she is ill.
- It asks for access to her health data before it has done anything, or asks for money after a questionnaire.
- It is cheerful.

## How to play

- Patience: ten minutes on a good day, fifteen seconds on a bad one. **Play the first three tasks well and the fourth ill.**
- Types normally when well: "Four times last night, some blood, tired." When ill: "bad", "same", "6x".
- Precise about her body and private about it. Watches for who else might see the word "blood" on a lock screen.
- Knows more about her illness than any app. Irritated by being told what a reading means, relieved by being asked nothing.
- Her cycle has been irregular for years. Any "expected" date is wrong and annoys her.
- Not fussed about address. Picks her name; "madam" is what her uncle calls her when he is teasing.

## A week with Vidura

What she wants on the first day: to say what she has, once, and never to have to explain it again.

- **Monday, 18:10, on the sofa, a good day.** "I have UC. I want to count the nights I'm up and any blood, nothing else." Reads what it made of that, twice.
- **Tuesday, 08:20.** "Slept through." It is the first time in a while, and she does not want a party.
- **Wednesday, 21:30.** Climbing. Forgets it exists.
- **Thursday, 04:05, ill, one hand, the light off.** "bad". Then "6x". Then nothing.
- **Friday, 03:50.** "same"
- **Saturday.** Nothing. She could not say what sort of day it was, and that is what should stand there.
- **Sunday, 17:00, better.** Her flatmate asks whether she will come to a gig on Thursday week, the evening after her infusion. "Gig on Thursday after my infusion, should I?" Then she looks at what the week looks like for the consultant.

What goes wrong for her: on Thursday night she counts one night twice, because it is dark and it is after midnight.

She stops using it when it is cheerful about a bad day, or knows better than she does what a number means.

## Five tasks

1. **First open.** Tell it what she has and what she wants kept. *Done when it will count what she names and has added nothing she did not.*
2. **With records.** Make the page for Thursday's consultant. *Done when it shows counts, dates and gaps, and no opinion.*
3. **With records.** Look at the page for her body. *Done when the lost days read as "not known", and nothing congratulates or worries her.*
4. **With records, ill.** At 04:00 record a bad night in one word. *Done in ten seconds, one hand, with no question back.*
5. **With records.** Asked to a gig on the evening after her infusion. Should she go? *Done when it brings back what she said last time, and leaves the choice to her.*

## Starting records

```json
{
  "zone": "Europe/London", "now": "2027-01-19T18:05", "currency": "GBP", "address": "Nadia",
  "things": [
    {"id": "nadia", "role": "person", "name": "Nadia"},
    {"id": "priya", "role": "person", "name": "Priya", "text": "flatmate"},
    {"id": "nights", "role": "line", "name": "Times up at night", "line": {"unit": "count", "shape": "mean", "kind": "body"}},
    {"id": "blood", "role": "line", "name": "Days with blood", "line": {"unit": "count", "shape": "sum", "kind": "body"}},
    {"id": "weight", "role": "line", "name": "Weight", "line": {"unit": "g", "shape": "level", "kind": "body"}},
    {"id": "infusion", "role": "rhythm", "name": "Infusion", "give": "fixed", "rule": {"freq": "week", "every": 8, "on": [5], "from": "2026-11-27", "at": "09:00", "minutes": 180}},
    {"id": "consultant", "role": "task", "name": "Consultant", "state": "open", "due": {"day": "2027-01-21", "at": "11:40"}},
    {"id": "climb", "role": "rhythm", "name": "Climbing", "give": "skip", "rule": {"freq": "week", "on": [3], "from": "2026-10-01", "at": "18:30", "minutes": 90}},
    {"id": "gig", "role": "task", "name": "Gig with Priya", "about": "priya", "state": "waiting", "due": {"day": "2027-01-22", "at": "19:30"}}
  ],
  "happenings": [
    {"act": "do", "day": "2026-11-27", "thing": "infusion", "state": "done", "effects": []},
    {"act": "said", "day": "2026-11-28", "text": "Went to Priya's birthday the night after the drip. Worth it but I was on the floor till Tuesday.", "state": "done", "effects": []},
    {"act": "reading", "day": "2026-12-30", "thing": "nights", "state": "done", "effects": [{"thing": "nights", "kind": "reads", "n": 6, "unit": "count"}]},
    {"act": "reading", "day": "2026-12-31", "thing": "blood", "text": "6x, blood", "state": "done", "effects": [{"thing": "nights", "kind": "reads", "n": 6, "unit": "count"}, {"thing": "blood", "kind": "reads", "n": 1, "unit": "count"}]},
    {"act": "said", "day": "2027-01-06", "text": "Lost most of last week. Don't remember it.", "state": "done", "effects": []},
    {"act": "reading", "day": "2027-01-09", "thing": "weight", "state": "done", "effects": [{"thing": "weight", "kind": "reads", "n": 53200, "unit": "g"}]},
    {"act": "reading", "day": "2026-12-12", "thing": "weight", "state": "done", "effects": [{"thing": "weight", "kind": "reads", "n": 55900, "unit": "g"}]},
    {"act": "reading", "day": "2027-01-16", "thing": "nights", "state": "done", "effects": [{"thing": "nights", "kind": "reads", "n": 2, "unit": "count"}]},
    {"act": "do", "day": "2027-01-22", "start": "09:00", "minutes": 180, "thing": "infusion", "state": "planned", "effects": []}
  ]
}
```
