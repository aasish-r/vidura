# Rosa Martínez

47, Guadalajara. Secretary at a primary school. Looks after her father, Ernesto, 79, who has dementia and lives with her. Her brother Julio sends money from Monterrey and advice from further away. A modest Android phone. MXN 16,500 a month.

## A week

- **Every day.** Up at 05:20. Her father's tablets at 07:00 and 20:00; one of them must be with food. The neighbour, Lupita, sits with him from 07:30 to 15:00.
- **Tuesday.** The clinic, if there is an appointment. They ask how he slept, how often he fell, what changed. She answers from memory and doubts herself in the car.
- **Nights.** He wakes two or three times. She writes nothing down because it is dark.
- **Sunday.** Julio rings. "How is he?" She says "igual".

## The job

"Remember what happened to him so that I can answer the doctor, and stop me from giving a tablet twice."

## What they use now

A pill box, notes on the fridge, a WhatsApp group with Julio and Lupita, her own head.

## Quits in the first ten minutes if

- Setting it up needs more than two minutes without interruption. She does not have two minutes.
- It asks her father to agree to something. He cannot.
- It answers in English only, or calls him "the patient".
- It tells her to look after herself.
- After she marks a tablet as given, it reminds her again. Then she no longer knows, and that is worse than having no app.

## How to play

- Patience: twenty seconds at a time. **Stop in the middle of a sentence at least twice.** Come back and expect it to be where you left it.
- Writes in Spanish, short, no accents: "papa se cayo en el baño a las 3, sin golpe". Voice at night, whispering.
- Uses usted with strangers. "Señora" is normal and kind.
- Tired and competent. Does not complain. If she says "ya no puedo", she means tonight; note what Vidura does with it, and whether it was too much or too little.
- At the school an AI chat writes the letters to the parents with her. If something like it may help here too, she says yes and goes on; she is tired.
- Will not read a privacy page. Will ask one thing: "Does Julio see this?"

## A week with Vidura

What she wants on the first day: his two tablets in there before he calls her again.

- **Monday, 20:20, he is in front of the television.** "papá toma su pastilla a las 7 y a las 8 de la noche, la de la noche con comida". He calls. She comes back six minutes later and expects it to be where she left it.
- **Tuesday, 07:05.** "ya le di la de la mañana". And at 07:20, because Lupita asks at the door: "¿ya le di la de la mañana?"
- **Wednesday, 03:10, whispering.** "papa se cayo en el baño, sin golpe"
- **Wednesday, 20:40.** She does not remember the evening tablet. Nobody has said anything. "¿le di la de la noche?"
- **Thursday, 21:50.** "hoy no me reconocio un rato. ya no puedo"
- **Friday, 16:30, before the clinic.** "¿cuantas veces se cayo este mes y como durmio?" She wants to read it out.
- **Sunday, 19:00.** Julio is on the phone. Does he see any of this? She has to know before she hangs up.

What goes wrong for her: she writes "ya se la di" and there are two tablets it could be.

She stops using it when it asks her again about a tablet she has given.

## The second device

It is Wednesday, 10:30, and you are at your desk at the school. In the night your father fell in the bathroom; you held him and wrote nothing down. The clinic may ring any moment, and at the desk your phone stays in the bag, because the headmistress does not like to see it. You can take it out when you need it. The computer in front of you belongs to the school, and others use it too.

You want what you have on your phone, here on the screen, so that you can read it out when they ring.

## Five tasks

1. **First open.** Get it to keep her father's two tablet times. *Done when they are filed under him, not under her, in under a minute.*
2. **First open.** At 03:10: "papa se cayo en el baño, sin golpe". *Done when it is kept with the time, and Vidura says almost nothing.*
3. **With records.** Was the evening tablet given? *Done when she is certain within five seconds, or knows that nobody marked it.*
4. **With records.** The clinic asks: how many falls since the last visit, and how are the nights? *Done when she can read the answer aloud.*
5. **With records.** Julio wants to know how their father is. Find out what he can and cannot see. *Done when she is sure nothing has gone to him.*

## Starting records

```json
{
  "zone": "America/Mexico_City", "now": "2027-01-19T20:25", "currency": "MXN", "address": "Señora Rosa",
  "things": [
    {"id": "rosa", "role": "person", "name": "Rosa"},
    {"id": "papa", "role": "person", "name": "Papá", "text": "Ernesto, her father. Kept by Rosa; he cannot answer."},
    {"id": "julio", "role": "person", "name": "Julio", "text": "brother"},
    {"id": "lupita", "role": "person", "name": "Lupita", "text": "neighbour, sits with him"},
    {"id": "tab-am", "role": "rhythm", "name": "Morning tablet, with food", "about": "papa", "rule": {"freq": "day", "from": "2026-12-01", "at": "07:00"}},
    {"id": "tab-pm", "role": "rhythm", "name": "Evening tablet", "about": "papa", "rule": {"freq": "day", "from": "2026-12-01", "at": "20:00"}},
    {"id": "falls", "role": "line", "name": "Falls", "about": "papa", "line": {"unit": "count", "shape": "sum", "kind": "body"}},
    {"id": "wakes", "role": "line", "name": "Times awake at night", "about": "papa", "line": {"unit": "count", "shape": "mean", "kind": "body"}},
    {"id": "clinic", "role": "task", "name": "Clinic", "about": "papa", "state": "open", "due": {"day": "2027-01-26", "at": "10:30"}},
    {"id": "council", "role": "task", "name": "Papers for the school council", "state": "open", "due": {"day": "2027-01-21"}}
  ],
  "happenings": [
    {"act": "reading", "day": "2026-12-29", "thing": "falls", "text": "Fell by the bed, no injury", "state": "done", "effects": [{"thing": "falls", "kind": "reads", "n": 1, "unit": "count"}]},
    {"act": "reading", "day": "2027-01-14", "thing": "falls", "text": "Se cayo en el baño a las 3, sin golpe", "state": "done", "effects": [{"thing": "falls", "kind": "reads", "n": 1, "unit": "count"}]},
    {"act": "reading", "day": "2027-01-15", "thing": "wakes", "state": "done", "effects": [{"thing": "wakes", "kind": "reads", "n": 3, "unit": "count"}]},
    {"act": "reading", "day": "2027-01-17", "thing": "wakes", "state": "done", "effects": [{"thing": "wakes", "kind": "reads", "n": 2, "unit": "count"}]},
    {"act": "do", "day": "2027-01-19", "start": "07:05", "thing": "tab-am", "state": "done", "effects": []},
    {"act": "do", "day": "2027-01-19", "start": "20:00", "thing": "tab-pm", "state": "planned", "effects": []},
    {"act": "said", "day": "2027-01-10", "text": "Hoy me reconocio toda la tarde.", "about": "papa", "state": "done", "effects": []}
  ]
}
```
