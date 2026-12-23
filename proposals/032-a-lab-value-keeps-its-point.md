# 032 A lab value keeps its decimal point, also on an older app

**When: now, before the first lab value is written (`build/health`). Afterwards it is in people's records. Size: an hour to decide, half a day to build. For H1, with a word from V3.**

**What is missing.** An amount in a record is a whole number, and its unit says of what: grams, paise. TSH 4.25, HbA1c 5.8 and creatinine 0.9 have no such unit. Whoever builds the reader has to write 425 and put the point somewhere. Nothing in `schema.ts` says where, and the wrong place shows a value a hundred times too high on a phone that is not updated.

**Proof.** A line "TSH" and two readings, 390 and 425 with the unit `mIU/L`, given to two versions that do not know of any point: `step9` 26e89d7 and `step8b` 7b66fe0. Both the same.

| | Track | "What is my TSH?" |
| --- | --- | --- |
| Written as they are | **"425 mIU/Ls"** | **"425 mIU/Ls. TSH, read yesterday."** |
| The same, marked `format: 2` | not shown | "I found nothing about TSH ..." and in the bell: "Three records cannot be shown. A newer Vidura wrote them. Update this one, and they are shown." |

In both cases the records are kept whole.

The Android app carries its own copy of the page, so an old version beside a new one will be common there.

**A second thing, in the same place.** "Track my TSH, it is 4.25" (reading by hand) makes a line that **counts and adds up**. The answer is "I will count the TSH as you mention them", and the 4.25 is in no record but the sentence. If a report lands on that line, it shows "425" without a unit, and a month would be the sum of its readings.

**The smallest change**
1. **`format: 2` on the line and on each reading of a lab**, and the core's `FORMAT` goes to 2. The field was made for this: "only where an older version would do harm by not understanding".
2. **The point goes into a field of its own beside `line`,** for example `decimals: 2`. Not inside `line`: an older version writes that object whole and would lose it. `Format.amount` is the one place that shows it.
3. **What is no number stays words:** "< 0.01", "negative", "trace". The happening has the words as printed (`from[].words`) and no effect. It is never 0. The lab's own range is words too, so nothing invites us to compare with it.
4. **A report never lands on a line with another unit or one that adds up.** It gets its own. And "Track my TSH" makes a line of single readings, for the names on H1's list.

**Weighed**
- *The smallest unit, as with grams and paise.* Then "4250 µIU/L" would be true on every version, and in no words that stand on the paper. HbA1c in per cent has none.
- *The point in the name of the unit,* "mIU/L /100". An older app says "425 mIU/L /100s". True and unreadable.
- *A fraction as the number.* `wrong()` refuses it, and sums of money rely on that.

**A test:** the version that is online beside this one (`beside-online.test.ts`) with a lab reading: the older one shows no figure at all. **A break:** `format` is left out.

**What it costs.** An older device shows nothing of a report until it is updated. That is right for a health value, and the bell says why. The search words are made again once after the update (decision 089).

**Not tried:** the raised `FORMAT` itself, points 2 to 4 in code, and two devices that sync such a record. H1 may have settled some of this already; nothing was pushed when I looked at 10:19.
