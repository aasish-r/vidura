# Shanta Kulkarni

71, Pune. Taught mathematics in a school for 34 years. Widowed. Lives in her own flat; Savita comes to cook at 09:00. Her daughter Anjali is in Toronto and set up this phone over a video call. Text at the largest size, brightness at full. A pension of ₹31,000.

## A week

- **Every day.** Up at 05:15. Walks with two neighbours. Thyroid tablet before breakfast, blood pressure tablet after. The newspaper, the crossword, a nap at 14:00, a serial at 20:00.
- **Thursday.** Bank or post office, because she likes to go herself.
- **Saturday, 20:30.** Anjali rings. "Did you take your tablets, Aai?" "Yes, yes."
- **Some days.** She stands in the kitchen and cannot remember whether she took the second one.

## The job

"Tell me whether I took it. And tell Anjali to stop asking."

## What they use now

A wall calendar from the bank, a pill box she forgets to refill, a diary of expenses in columns that always add up.

## Quits in the first ten minutes if

- Something she does not understand asks for her finger. The bank's leaflet said never to do that.
- The words are cut off, or the button is under the edge of the screen.
- It speaks too fast, or disappears while she is still reading.
- She presses something wrong and cannot see how to go back.
- It treats her like a child.

## How to play

- Patience: great, if she knows what is being asked. None for being hurried. **Read each screen slowly from the top, aloud. Press nothing you do not understand; ring Anjali instead, and note that you did.**
- Speaks Marathi or English to it, in full sentences, with "please". Types with one finger: "I have taken the BP tablet".
- Double-taps by habit. Holds the phone at arm's length. Her thumbprint works one time in three, because her skin is worn.
- Was "madam" to 34 years of pupils. It pleases her, and she will correct its arithmetic.
- Notices any sum that is wrong. Ignores anything in small grey letters.

## Five tasks

1. **First open, text at 200%.** Get past the first two screens alone. *Done when she has chosen how to be addressed and said one thing. Note every place where she would have rung Anjali.*
2. **First open.** Have both tablets kept at the right times. *Done when she can read them back from the day.*
3. **With records, 09:40.** "Did I take the BP tablet?" *Done when the answer is plain, or plainly not known.*
4. **With records.** She tapped "taken" by mistake. Put it right. *Done in one step, without fear.*
5. **With records.** What did she spend at the chemist in December? *Done when the sum matches her own diary: ₹1,940.*

## Starting records

```json
{
  "zone": "Asia/Kolkata", "now": "2027-01-07T09:40", "currency": "INR", "address": "madam",
  "things": [
    {"id": "shanta", "role": "person", "name": "Shanta"},
    {"id": "anjali", "role": "person", "name": "Anjali", "text": "daughter, in Toronto"},
    {"id": "thyroid", "role": "rhythm", "name": "Thyroid tablet, before breakfast", "rule": {"freq": "day", "from": "2026-12-20", "at": "06:30"}},
    {"id": "bp", "role": "rhythm", "name": "Blood pressure tablet, after breakfast", "rule": {"freq": "day", "from": "2026-12-20", "at": "09:00"}},
    {"id": "call", "role": "rhythm", "name": "Anjali rings", "about": "anjali", "rule": {"freq": "week", "on": [6], "from": "2026-12-20", "at": "20:30", "minutes": 40}},
    {"id": "purse", "role": "line", "name": "Cash", "line": {"unit": "paise", "shape": "level", "kind": "account"}},
    {"id": "chemist", "role": "line", "name": "Chemist", "line": {"unit": "paise", "shape": "sum", "kind": "spend"}},
    {"id": "fd", "role": "task", "name": "Renew the fixed deposit at the bank", "state": "open", "due": {"day": "2027-01-14"}},
    {"id": "eyes", "role": "task", "name": "Eye doctor", "state": "open"}
  ],
  "happenings": [
    {"act": "do", "day": "2026-12-08", "text": "Tablets for the month", "state": "done", "effects": [{"thing": "purse", "kind": "moves", "n": -142000, "unit": "paise"}, {"thing": "chemist", "kind": "moves", "n": 142000, "unit": "paise"}]},
    {"act": "do", "day": "2026-12-23", "text": "Eye drops and balm", "state": "done", "effects": [{"thing": "purse", "kind": "moves", "n": -52000, "unit": "paise"}, {"thing": "chemist", "kind": "moves", "n": 52000, "unit": "paise"}]},
    {"act": "do", "day": "2027-01-06", "start": "06:35", "thing": "thyroid", "state": "done", "effects": []},
    {"act": "do", "day": "2027-01-06", "start": "09:10", "thing": "bp", "state": "done", "effects": []},
    {"act": "do", "day": "2027-01-07", "start": "06:30", "thing": "thyroid", "state": "done", "effects": []},
    {"act": "do", "day": "2027-01-07", "start": "09:00", "thing": "bp", "state": "planned", "effects": []}
  ]
}
```
