# 044 A new hour for a medicine is not "every day"

**When: now, before the first testers. Size: half a day with its tests and a reader. For whoever holds medicines.** It is online as well (b28c0db2), on `step9`, `step9-ready` and `issue-86g`.

**What is wrong.** Where a person says no day, a medicine is filed as every day's. That is right for a new one. It is also done when the medicine is on record already, once a week or for five days. Then an hour that was said takes its days away. One device and one sentence are enough. Some weekly medicines are dangerous every day; #73 began with that.

**Proof.** On record: "Take Methotrexate every Sunday at 8 pm", with its Yes. Then:

| Said | What happens | On record afterwards |
| --- | --- | --- |
| "Take Methotrexate at 9 pm" | "Methotrexate rings at 20:00 already. Shall it ring at 21:00 instead, or as well?" Tap **"Instead of 20:00"** | **every day** at 21:00 |
| the same, "As well" | | Sundays at 20:00, **and every day** at 21:00 |
| "Take Methotrexate at 8 pm", the hour it has | **nothing is asked and nothing is tapped.** One button, "Only today" | **every day** at 20:00. Online the Sunday one stays beside it |

The question names no days, so whoever taps answers about the hour. "Every day" stands only in the line after it. "Crocin for 5 days" loses its last day in the same way.

Played: seven medicines (weekly in two wordings, two days a week, every two weeks, monthly, every other day, five days), ten ways of saying it, two with a made-up reader, both buttons. **In 122 of 140 rows it is every day's without an end afterwards,** online and on `issue-86g` alike. "Change it to 9 pm" is right in all 14.

**The smallest change.** Where nobody said how often, and the medicine rings on some days only or until a day, an hour changes the hour and nothing else.
- Another hour: the question names the days, and "Instead" is the move that exists already (`do: 'move'`), which keeps days and last day.
- "As well" is not offered there, because nobody has said on which days.
- The same hour: nothing is written, and it is said when it rings.

I tried it and threw it away: 11 changed lines, nearly all in `otherHour` in `other-hour.ts`, which every sentence and every button passes. On `issue-86g` f4b6ecec: **0 of 140** rows are every day's afterwards. In 136 only the hour has moved, and in 4 nothing has. All 1,141 tests of the engine are green, and the 417 of the assistant on `issue-94`. No test had noticed the fault either.

**What is not good in my version**
- The question needs a line of its own in all languages. Mine reads "rings at Sun, weekly, 20:00 already", and still says "or as well?".
- "हर रोज़" and "ప్రతి రోజు" are not known as "every day" there. The hour moves and the days stay: the safe side, but it has to be said or asked.
- The size of the opening and the planted faults were not looked at.

**Two things beside it**
1. "Take Methotrexate **every day** at 9 pm" was said, and may be done. But the question should name what it replaces: "every Sunday at 20:00".
2. **UNBLOCK's question on #94.** "Move Metformin to 9 pm every day", after Mondays and Thursdays, leaves Mondays and Thursdays. On one device it does exactly the same, so #94 is right as built. What is missing is the answer: "Metformin is now 21:00" is silent about the days, and "every day" was passed over without a word. For a medicine that is not every day's, that line should name its days.

**To bring along.** The 140 rows as a test, the row with the same hour, one planted fault for each, and a reader who had no part in it.
