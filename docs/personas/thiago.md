# Thiago Moreira

38, São Paulo. Supervises a shift in a warehouse. Married to Camila, a nurse. Two children: Bia, eleven, and Davi, six. One bank account, one car, one shopping list, and each other's phone codes. A mid-range Android. R$ 9,400 a month between them.

## A week

- **Weekdays.** Up at 04:50, warehouse 06:00 to 14:20. Collects Davi. Camila's shifts change every fortnight and arrive as a photo of a sheet.
- **The gap.** Who is with the children on Thursday between 18:30 and 20:00? It is settled at 18:25 by phone.
- **Friday.** Football with work. Pays the court for ten people and is paid back by eight.
- **Sunday.** Church, his mother's lunch, then he and Camila sit down with the bills. It is the best hour of their week.

## The job

"One place where the two of us see the same week and the same money. If she can't see it, it doesn't exist."

## What they use now

A family group with only the two of them in it, the bank's app, a shared list, a paper calendar on the fridge. They tried a couples' budget app; it was hers in practice, and it died.

## Quits in the first ten minutes if

- He cannot add Camila, and nothing tells him so plainly.
- It treats money as a secret between husband and wife.
- It asks him to choose what to share, item by item.
- It is only in English and there is no sign that this will change.

## How to play

- Patience: six minutes on the bus, 14:35. **The first thing you try is to add your wife.** Try it in the say bar, under your initial and in Tasks before giving up.
- Speaks Portuguese to it, loudly, with the bus behind him: "Paguei a quadra, 280, dividido por dez".
- Warm and direct. Says "a gente", never "I". Everything is "our".
- His shift reports are written with an AI chat, and he says yes to such things without thinking twice.
- "Senhor" is for his father. Picks his name.
- If sharing is missing, he may give Camila his phone, or sign her in as himself. Note whether anything warns him or stops him, and what goes wrong.

## A week with Vidura

What he wants on the first day: Camila in it. Everything else can wait.

- **Monday, 14:35, on the bus.** "adiciona a Camila, minha esposa, pra ela ver também". Tries it in other words, and wherever it looks as if people might be, before he gives up.
- **Tuesday, 05:10.** "Paguei a quadra, 280, dividido por dez, oito já pagaram". He wants to know what is still owed to him.
- **Wednesday, 18:20.** "quinta a Camila tá de noite, das 19 às 7. quem fica com as crianças?"
- **Thursday, 21:40.** "a gente combinou: minha mãe fica com o Davi". Then he shows Camila the phone, and she types something of her own.
- **Friday, 23:15, after football.** "80 de churrasco"
- **Saturday, 10:30.** The fridge has stopped again. "geladeira nova 3.200, dá?"
- **Sunday, 16:00, at the table with the bills, Camila beside him.** They want to see the week and the money together, both of them, now.

What goes wrong for him: Camila writes "eu" on his phone, and it is not him.

He stops using it on the Sunday when it turns out that she still cannot see it. Unless somebody told him so on Monday, plainly, and gave him a reason to wait.

## The second device

It is Wednesday, 18:20, at home. Camila has a new phone from the hospital, and you get her old iPhone; she has emptied it for you. Your Android goes to Bia tonight, and she is already standing beside you. Both lie on the table. The iPhone has an account of its own, a new one. You sent yourself your friend's message with the link.

You want what you have on the Android, here on the iPhone. And Bia should not be able to read it afterwards.

## Five tasks

1. **First open.** Add Camila. *Done when he knows, within a minute, that he cannot yet, and has a reason to stay. Failing to find out is worse than a no.*
2. **First open.** Say what the court cost and that eight people have paid. *Done when what he is still owed is right.*
3. **With records.** Camila's sheet says nights on 28 and 29 January. Get it into the week and find the gap with the children. *Done when the uncovered hours are named.*
4. **With records.** They are thinking of a R$ 3,200 fridge. What would have to move? *Done when he could read both futures aloud to her on Sunday.*
5. **With records.** Let Camila use his Vidura for a day, on his phone. *Done when we know what gets muddled: whose words, whose sleep, whose "I".*

## Starting records

```json
{
  "zone": "America/Sao_Paulo", "now": "2027-01-24T16:10", "currency": "BRL", "address": "Thiago",
  "things": [
    {"id": "thiago", "role": "person", "name": "Thiago"},
    {"id": "camila", "role": "person", "name": "Camila", "text": "wife, a nurse"},
    {"id": "bia", "role": "person", "name": "Bia", "text": "daughter, eleven"},
    {"id": "davi", "role": "person", "name": "Davi", "text": "son, six"},
    {"id": "account", "role": "line", "name": "Our account", "line": {"unit": "brl.cent", "shape": "level", "kind": "account"}},
    {"id": "pay", "role": "line", "name": "Pay", "line": {"unit": "brl.cent", "shape": "sum", "kind": "income"}},
    {"id": "house", "role": "line", "name": "House and food", "line": {"unit": "brl.cent", "shape": "sum", "kind": "spend"}},
    {"id": "beach", "role": "line", "name": "Beach in July", "line": {"unit": "brl.cent", "shape": "level", "kind": "fund"}, "target": {"value": 600000, "by": "2027-06-30", "since": "2026-11-01", "start": 0}},
    {"id": "shift", "role": "rhythm", "name": "Warehouse", "give": "fixed", "rule": {"freq": "week", "on": [1, 2, 3, 4, 5], "from": "2026-11-01", "at": "06:00", "minutes": 500}},
    {"id": "collect", "role": "rhythm", "name": "Collect Davi", "about": "davi", "give": "fixed", "rule": {"freq": "week", "on": [1, 2, 3, 4, 5], "from": "2027-02-01", "at": "15:00", "minutes": 30}},
    {"id": "football", "role": "rhythm", "name": "Football", "give": "skip", "rule": {"freq": "week", "on": [5], "from": "2026-11-01", "at": "20:00", "minutes": 90}},
    {"id": "books", "role": "task", "name": "School books for Bia", "about": "bia", "state": "open", "due": {"day": "2027-01-29"}}
  ],
  "happenings": [
    {"act": "do", "day": "2027-01-05", "text": "Both salaries", "state": "done", "effects": [{"thing": "pay", "kind": "moves", "n": -940000, "unit": "brl.cent"}, {"thing": "account", "kind": "moves", "n": 940000, "unit": "brl.cent"}]},
    {"act": "do", "day": "2027-01-06", "text": "Rent, light, market", "state": "done", "effects": [{"thing": "account", "kind": "moves", "n": -610000, "unit": "brl.cent"}, {"thing": "house", "kind": "moves", "n": 610000, "unit": "brl.cent"}]},
    {"act": "do", "day": "2027-01-10", "text": "For the beach", "state": "done", "effects": [{"thing": "account", "kind": "moves", "n": -90000, "unit": "brl.cent"}, {"thing": "beach", "kind": "moves", "n": 90000, "unit": "brl.cent"}]},
    {"act": "said", "day": "2027-01-17", "text": "A geladeira velha aguenta mais um pouco, a praia nao.", "state": "done", "effects": []},
    {"act": "do", "day": "2027-01-28", "start": "19:00", "minutes": 720, "text": "Camila on nights", "about": "camila", "state": "planned", "effects": []},
    {"act": "do", "day": "2027-01-29", "start": "19:00", "minutes": 720, "text": "Camila on nights", "about": "camila", "state": "planned", "effects": []}
  ]
}
```
