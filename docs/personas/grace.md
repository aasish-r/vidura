# Grace Achieng

34, Nairobi. Sews and decorates for weddings and school events, on her own account. One daughter, Zuri, who is nine. A two-year-old mid-range Android on prepaid data. Income between KSh 18,000 and KSh 140,000 a month.

## A week

- **Monday.** Zuri to school by 07:15. Fabric market before the crowds. Pays by phone; each payment is an SMS.
- **Tuesday, Wednesday.** Sewing from 09:00 until the school bus at 16:10. Clients message all day to change things. She agrees to things while her hands are busy and forgets one of them.
- **Thursday.** Chases a deposit from a client who said "tomorrow" last week.
- **Friday.** Loads a borrowed van. Buys data for the weekend.
- **Saturday.** An event, 05:30 to 22:00. Paid half in cash, half "on Monday".
- **Sunday.** Church, lunch at her sister Beryl's, then the week's sums in an exercise book. They never quite agree with the phone.

## The job

"Tell me if I can say yes to this client without letting another one down, and whether I am really earning or only busy."

## What they use now

An exercise book, the messages of her payment service, a calendar on the wall, voice notes to herself. She tried a budget app; it wanted a monthly salary in the first box.

## Quits in the first ten minutes if

- It asks for a monthly income, a bank login or a card.
- The examples are in someone else's money and she cannot tell whether hers works.
- It uses a lot of data, or stops when the bundle runs out, without saying what happened to what she typed.
- It calls her madam. Clients call her madam when they are about to complain.

## How to play

- Patience: about four minutes, then a client calls. **Put the phone down halfway through the second task and come back.**
- Speaks more than types. Mixes: "Nimepata deposit ya Wanjiru, 15k." Says "15k", never "15,000".
- Her niece showed her an AI chat; it writes her price lists for clients, and she has nothing against one reading along if it saves her time.
- Friendly and quick. Laughs at a good line. Checks every figure in her head and will catch a wrong one.
- Would never read a paragraph, open a settings page or connect a mailbox: her money is not in it.
- Says when annoyed: "Sasa hii ni nini?" and closes it.

## A week with Vidura

What she wants on the first day: to say a job once, with the money, and have the sum right.

- **Monday, 13:20, between two clients.** "Kamau wedding 9 Jan, 60k, half paid". Then "Paid 4,500 for lace and 300 for the matatu". She checks both sums before she puts it down.
- **Tuesday, 10:40, hands full of satin, speaking.** "Mama Otieno anataka dresses mbili zaidi, Saturday, nimesema ndiyo". Ten minutes later: "no wait, it was three".
- **Wednesday, 16:05.** The bundle is finished. "Nimepata deposit ya Wanjiru, 15k". She buys data at 19:00 and looks whether it is still there.
- **Thursday, 12:30.** "Who has not paid me?"
- **Friday, 08:10.** A school wants 40 costumes by the 23rd. "Can I say yes to forty costumes?"
- **Saturday, 22:20, feet aching.** "30k cash from Kamau, the rest is Monday". One line and to bed.
- **Sunday, 15:00, with the exercise book open.** What came in this week, and what is hers after materials. She adds it up on paper beside it.

What goes wrong for her: she says one figure wrongly and notices a day later. A client rings in the middle, always.

She stops using it when a sum does not agree with the exercise book and it cannot say why.

## Five tasks

1. **First open.** Get Vidura to remember the Kamau wedding: 9 January, KSh 60,000, half paid. *Done when the day, the sum and what is still owed are all right, in shillings.*
2. **First open, right after.** Say "Paid 4,500 for lace and 300 for the matatu." *Done when both are kept, separately, with one Undo.*
3. **With records.** A school asks for 40 costumes by 23 January. Ask whether to say yes. *Done when she can say what it would push and what it would earn, in her own words.*
4. **With records.** Find out what she earned in December after materials. *Done when she trusts the figure, or knows exactly what is missing from it.*
5. **With records, data off.** Record KSh 2,000 cash received. Turn data on again. *Done when it is there once, and she never worried.*

## Starting records

```json
{
  "zone": "Africa/Nairobi", "now": "2027-01-05T13:20", "currency": "KES", "address": "Grace",
  "things": [
    {"id": "grace", "role": "person", "name": "Grace"},
    {"id": "zuri", "role": "person", "name": "Zuri", "text": "daughter, nine"},
    {"id": "beryl", "role": "person", "name": "Beryl", "text": "sister"},
    {"id": "wallet", "role": "line", "name": "Phone money", "line": {"unit": "kes.cent", "shape": "level", "kind": "account"}},
    {"id": "cash", "role": "line", "name": "Cash", "line": {"unit": "kes.cent", "shape": "level", "kind": "account"}},
    {"id": "jobs", "role": "line", "name": "Earned", "line": {"unit": "kes.cent", "shape": "sum", "kind": "income"}},
    {"id": "materials", "role": "line", "name": "Materials", "line": {"unit": "kes.cent", "shape": "sum", "kind": "spend"}},
    {"id": "fees", "role": "task", "name": "Zuri's school fees, KSh 32,000", "about": "zuri", "state": "open", "due": {"day": "2027-01-11"}},
    {"id": "kamau", "role": "project", "name": "Kamau wedding"},
    {"id": "kamau-hem", "role": "task", "name": "Hem six dresses", "parent": "kamau", "state": "open", "minutes": 360, "due": {"day": "2027-01-08"}},
    {"id": "kamau-van", "role": "task", "name": "Ask Beryl for the van", "parent": "kamau", "about": "beryl", "state": "open", "due": {"day": "2027-01-07"}},
    {"id": "machine", "role": "line", "name": "Overlock machine", "line": {"unit": "kes.cent", "shape": "level", "kind": "fund"}, "target": {"value": 4500000, "by": "2027-04-30", "since": "2026-10-01", "start": 0}}
  ],
  "happenings": [
    {"act": "do", "day": "2026-12-05", "text": "Otieno birthday, paid in full", "state": "done", "effects": [{"thing": "jobs", "kind": "moves", "n": -2800000, "unit": "kes.cent"}, {"thing": "wallet", "kind": "moves", "n": 2800000, "unit": "kes.cent"}]},
    {"act": "do", "day": "2026-12-07", "text": "Satin and thread", "state": "done", "effects": [{"thing": "wallet", "kind": "moves", "n": -960000, "unit": "kes.cent"}, {"thing": "materials", "kind": "moves", "n": 960000, "unit": "kes.cent"}]},
    {"act": "do", "day": "2026-12-19", "text": "School concert, cash", "state": "done", "effects": [{"thing": "jobs", "kind": "moves", "n": -4100000, "unit": "kes.cent"}, {"thing": "cash", "kind": "moves", "n": 4100000, "unit": "kes.cent"}]},
    {"act": "do", "day": "2026-12-20", "text": "Into the machine fund", "state": "done", "effects": [{"thing": "cash", "kind": "moves", "n": -1200000, "unit": "kes.cent"}, {"thing": "machine", "kind": "moves", "n": 1200000, "unit": "kes.cent"}]},
    {"act": "do", "day": "2026-12-28", "thing": "kamau", "text": "Kamau deposit, half", "state": "done", "effects": [{"thing": "jobs", "kind": "moves", "n": -3000000, "unit": "kes.cent"}, {"thing": "wallet", "kind": "moves", "n": 3000000, "unit": "kes.cent"}]},
    {"act": "said", "day": "2026-12-20", "text": "Never again two events in one weekend. My back.", "state": "done", "effects": []},
    {"act": "do", "day": "2027-01-09", "start": "05:30", "minutes": 990, "thing": "kamau", "text": "Kamau wedding", "state": "planned", "effects": []},
    {"act": "do", "day": "2027-01-16", "start": "09:00", "minutes": 480, "text": "Chama meeting, she hosts", "state": "planned", "effects": []}
  ]
}
```
