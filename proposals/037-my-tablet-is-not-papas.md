# 037 "My tablet" is not Papa's, also when his is the only one on record

**When: now, with `trial/medicine-stops`. Size: an hour. For whoever holds the medicines (V1's round), read by C4.**

**What is wrong.** Somebody looks after Papa and has only his BP tablet in Vidura, 08:00 every day. That is an ordinary first day for a carer. Then they speak of their own:

| Said | What happens, unasked |
| --- | --- |
| "Stop my tablet" | "Papa's BP tablet is off." It ends for good: 44 planned rings before, **0 after** |
| "I took my tablet" | "Papa's BP tablet, 08:00: taken." His dose is closed, and nobody gave it |
| "Skip my tablet today" | "Papa's BP tablet is off today." |
| "Move my tablet to 9 pm" | "Papa's BP tablet is now 21:00." |

**Proof.** Run on b28c0db2 (online), `step9` b9155452, `whose-tablet` ff0d6874, `right-person-9b` 4676917f and `trial/medicine-stops` 910d26d9: the same on all five. The phone alone does three of the four; "Stop my tablet" it asks about, and there it needs an answer of the reader, "drop, tablet". The answers of the reader were written by me, no model was called. The line does name Papa, and Undo is there. But the ring is gone if nobody reads it.

With one's own tablet beside his, all is well: "my" is never Papa's. The rule is there, and two doors go round it.

1. **`who-meant.ts` looks only when there are two names.** `if (names.length < 2) return` comes before the question whose the one is.
2. **`moveAlone` in `turn.ts` says `picked` about its own guess.** `picked` means "the person tapped its name", and the one place believes it. Every other use of it is a tap or an answer.

**What it costs to leave it.** The one place was built so that nobody has to remember this. With one name it does not hold, and one name is what most people have in the first week.

**The smallest change.** Three lines. I tried them on 910d26d9 and threw them away:

```
who-meant.ts  if (names.length < 2 && !names.some((m) => whoseIn(m.name))) return { deeds };
who-meant.ts  return list.length === 1 && is(list[0], m) && (own(m) || (!marks && !my));
turn.ts       commit([{ ...(named.length ? chosen(deed) : deed), when: ... }])      in moveAlone
```

Then each of the four asks "Which one?", with "Papa's BP tablet" and "Leave it", as "I took my BP tablet" does today. All 1,059 tests of the engine and 415 of the assistant stay green, and the types hold. "Move the tablet to 9 pm" and "Move Papa's BP tablet to 9 pm" still go at once, and so does everything about one's own only tablet.

**One thing to know:** "Took the tablet", with only Papa's on record, asks as well. That is what it does today with two on record.

**To bring along.** The four sentences as a test with one medicine on record, both read by the phone and by a reader; a planted fault for door 1 and one for door 2. The planted fault "my is Papa's as well" names the second line and has to be written anew. The size of `who-meant` was not measured.

**Touches:** `who-meant.ts`, `turn.ts`, `who-meant.test.ts`, `breaks.mjs`. No record changes its shape.
