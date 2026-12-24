# 043 Two devices each change a part, and both parts hold

**When: now, before the first testers. Size: half a day with its tests and a reader. For whoever holds medicines, read by whoever holds syncing.** Online as well: the rows about days were played on b28c0db2.

**What is wrong.** The days of a medicine, its last day and its hour are one field, `rule`. The sum of a payment, its kind and who owes it are one field, `effects`. Such a field is written whole, and the later device wins ([060](https://github.com/aasish-r/vidura/blob/main/docs/decisions/060-one-change-one-undo.md)). So when two devices have not met yet and each changes another part, one part is gone. Both had said that it was done.

**Proof.** `build/issue-86f` db1e2978, two engines with the test server between them, cut off, used, and joined again. Metformin, every day at 20:00:

| On one device | Then on the other | On record afterwards |
| --- | --- | --- |
| "Take Metformin only on Mondays and Thursdays at 8 pm", Yes | "Move Metformin to 9 pm" | **every day,** 21:00 |
| "Stop Metformin after Saturday", Yes | "Move Metformin to 9 pm every day" | 21:00, **and no last day** |
| "Move Metformin to 9 pm" | "Stop Metformin after Saturday", Yes | ends on Saturday, still at **20:00** |
| "Lent Kiran 500": "No, it was Arjun" | "No, 600" | "Lent to **Arjun**", and **Kiran** owes 600 |
| "Dinner 900": put under Travel by hand | "No, 950" | 950, under Food again |

The first row is the one that can hurt: some tablets are taken once or twice a week, and every day is too much. These sentences about a medicine are read without a connection (online, the one with the last day waits for it), and no connection is just when two devices are apart. Nobody is told.

By dice, 600 lives, one to three changes of the rule on each side: **382 lost a part,** the days in 154 of them and the last day in 143. The dice are made to provoke it, and say nothing about how often it happens to people.

**The smallest change.** The device whose change was lost puts its own part back on top, as one ordinary change. It sees this by itself: both changes say what stood there before (`was`), and it is the same. Of a rule there are four parts: which days, the last day, the hour, how long. Of a payment two: the sum, and the lines it moves on. Where both changed the same part, the later one holds, as now.

I tried it and threw it away: one file of 36 lines, called in `met` in `host.ts`, where one sentence on two devices is made one answer.
- All rows above come out with both parts. The dice, 900 lives: **none lost,** and both devices the same each time.
- No new field and no new `format`. An older app reads the result like any other change.
- It must read `history.fresh()` and not `values()`: my first version fetched the old half of the history at every start, and three tests said so.
- All 1,123 tests of the engine are green with it.

**What it costs.** Undo of the later sentence worked before. Now it says "I put it back, except Metformin, changed since then", as it already did for the earlier one. Better would be that the part put back counts as the sentence it came from; I did not try it.

**What it does not do.** Where the device that lost is an older app, nothing is put back. That is why it should be in the first version that is handed out. A goal's sum and its date (`target`) are one field too: read, not tried. Three devices: not tried. What was lost before stays lost.

**To decide.** Whether a medicine that was put together says so. I would say nothing: each part is what the person said last about it. Whoever holds medicines may see it otherwise.

**To bring along.** The rows and the dice as tests, one planted fault for the days and one for the sum, a line in 060, and a reader who had no part in it.
