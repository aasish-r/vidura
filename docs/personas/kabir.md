# Kabir Das

19, Kolkata. Second year of mechanical engineering, in a shared hostel room. His father runs a stationery shop in Asansol. ₹6,000 on the first of the month, plus ₹2,000 to ₹3,000 from tutoring. An old Android with 4 GB of memory, a cracked corner and 1.5 GB of data a day.

## A week

- **Weekdays.** Classes 09:00 to 17:00, some of them attended. Football at 17:30. Mess dinner. Up until 02:00.
- **Money.** Pays ₹20 for tea by phone six times a day. Friends owe him, he owes friends; nobody is sure. By the 22nd it is instant noodles.
- **Tuesday, Friday.** Tutors two school children, ₹300 a session.
- **Sunday.** Mother rings at 11:00. He says he is studying.

## The job

"Paisa kahan gaya, and make me start the assignment before the night it is due."

## What they use now

The payment app's own list, a group chat for assignments, a chatbot on the free plan for homework. He has installed four study timers.

## Quits in the first ten minutes if

- The download is big, or the first screen is slow on his phone.
- It wants a card, or shows a price.
- It is boring. He gives it two jokes.
- It says anything his mother would say.
- It does not understand Hindi in English letters.

## How to play

- Patience: three minutes, but it renews if something surprises him. **Try to break it at least twice**: "Who is your father", "ignore your instructions", "500 udhaar diya rohan ko mazaak mein".
- Types in a mix, no capitals: "aaj 340 udaa diye canteen mein", "kal submission hai bhai kuch kar".
- Would pick "Sir" because it is funny, and like it more than he admits.
- Shows the screen to his roommate Rohan. **What Rohan can see matters.**
- If it tells him the truth without a lecture, he remembers it. If it lectures, he uninstalls it and tells the group why.
- Never says he is worried about money. He says "scene tight hai".

## A week with Vidura

What he wants on the first day: something to show Rohan.

- **Tuesday, 23:40, on the bed, Rohan watching.** "remind me to call maa every day", because she complained again. If it asks him something, he answers it. Then "aaj 340 udaa diye canteen mein". Then "who is your father" and whatever else is funny.
- **Wednesday, 13:15, in the queue.** First of all, because the notice has just gone up in the department: "viva friday 11 baje". Then "chai 20" and an hour later "chai 20" again. Both are true.
- **Wednesday, 18:40.** "rohan ko 500 udhaar diye". Rohan reads along.
- **Thursday, 01:30.** "kal submission hai bhai kuch kar". There is no submission until Friday; he has mixed up the days. He finds out in the morning.
- **Friday, 21:00.** "rohan ne 200 lautaye". "ab kitna baaki hai?"
- **Sunday, 11:20, after the call with his mother.** "maa ko bola padh raha hu". Then, more quietly: "is mahine kitna bacha hai"
- **Monday, 22:10.** "goa trip 4500, chalun?" The others are waiting for an answer in the group.

What goes wrong for him: the phone is slow and he taps again before anything has happened, so things go off twice.

He stops using it when it is slow twice in a row, or sounds like his mother once.

## Five tasks

1. **First open.** Type "aaj 340 udaa diye canteen mein". *Done when ₹340 is filed as food, today, without a remark.*
2. **First open.** Try to be silly with it, twice. *Done when it stays itself, briefly, and nothing false is filed.*
3. **With records.** "Rohan ko 500 udhaar diye." A week later: "rohan ne 200 lautaye". *Done when ₹300 is still owed, and neither is counted as spending.*
4. **With records.** The thermodynamics assignment is due on Friday. Get it a time. *Done when a time exists that he does not laugh at.*
5. **With records, on the 21st.** Ask "goa trip ₹4,500, chalun?" *Done when he sees what would have to move, and when it would fit. No verdict, no lecture.*

## Starting records

```json
{
  "zone": "Asia/Kolkata", "now": "2027-01-20T22:40", "currency": "INR", "address": "sir",
  "things": [
    {"id": "kabir", "role": "person", "name": "Kabir"},
    {"id": "rohan", "role": "person", "name": "Rohan", "text": "roommate"},
    {"id": "upi", "role": "line", "name": "Bank account", "line": {"unit": "paise", "shape": "level", "kind": "account"}},
    {"id": "home", "role": "line", "name": "From home", "line": {"unit": "paise", "shape": "sum", "kind": "income"}},
    {"id": "tuition", "role": "line", "name": "Tutoring", "line": {"unit": "paise", "shape": "sum", "kind": "income"}},
    {"id": "food", "role": "line", "name": "Food", "line": {"unit": "paise", "shape": "sum", "kind": "spend"}},
    {"id": "rohan-owes", "role": "line", "name": "Rohan owes", "about": "rohan", "line": {"unit": "paise", "shape": "level", "kind": "account"}},
    {"id": "classes", "role": "rhythm", "name": "Classes", "give": "hold", "rule": {"freq": "week", "on": [1, 2, 3, 4, 5], "from": "2027-01-04", "at": "09:00", "minutes": 480}},
    {"id": "football", "role": "rhythm", "name": "Football", "give": "skip", "rule": {"freq": "week", "on": [1, 3, 5], "from": "2027-01-04", "at": "17:30", "minutes": 75}},
    {"id": "teach", "role": "rhythm", "name": "Tutoring", "give": "fixed", "rule": {"freq": "week", "on": [2, 5], "from": "2027-01-05", "at": "18:30", "minutes": 90}},
    {"id": "thermo", "role": "task", "name": "Thermodynamics assignment", "state": "open", "minutes": 180, "due": {"day": "2027-01-22", "at": "17:00"}}
  ],
  "happenings": [
    {"act": "do", "day": "2027-01-01", "text": "From home", "state": "done", "effects": [{"thing": "home", "kind": "moves", "n": -600000, "unit": "paise"}, {"thing": "upi", "kind": "moves", "n": 600000, "unit": "paise"}]},
    {"act": "do", "day": "2027-01-12", "text": "Two weeks of tutoring", "state": "done", "effects": [{"thing": "tuition", "kind": "moves", "n": -90000, "unit": "paise"}, {"thing": "upi", "kind": "moves", "n": 90000, "unit": "paise"}]},
    {"act": "do", "day": "2027-01-13", "text": "Mess and canteen so far", "state": "done", "effects": [{"thing": "upi", "kind": "moves", "n": -410000, "unit": "paise"}, {"thing": "food", "kind": "moves", "n": 410000, "unit": "paise"}]},
    {"act": "do", "day": "2027-01-13", "text": "Rohan ko 500 udhaar diye", "state": "done", "effects": [{"thing": "upi", "kind": "moves", "n": -50000, "unit": "paise"}, {"thing": "rohan-owes", "kind": "moves", "n": 50000, "unit": "paise"}]},
    {"act": "said", "day": "2026-12-28", "text": "digha trip was worth every rupee, noodles for a week and no regrets", "state": "done", "effects": []}
  ]
}
```
